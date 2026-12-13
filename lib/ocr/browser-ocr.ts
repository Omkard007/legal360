"use client";

export interface OcrProgressUpdate {
  stage: "LOADING" | "RENDERING" | "RECOGNIZING" | "DONE";
  currentPage: number;
  totalPages: number;
  percent: number;
  message: string;
}

const MAX_OCR_PAGES = 15;

/**
 * Runs bounded browser-side OCR using PDF.js (for scanned PDFs) and Tesseract.js.
 * Preserves [Page N] boundaries and limits page count to prevent browser memory exhaustion.
 */
export async function extractTextWithBrowserOcr(params: {
  fileUrl: string;
  mimeType: string;
  onProgress?: (update: OcrProgressUpdate) => void;
}): Promise<{ text: string; pageCount: number }> {
  const { fileUrl, mimeType, onProgress } = params;

  onProgress?.({
    stage: "LOADING",
    currentPage: 0,
    totalPages: 1,
    percent: 5,
    message: "Loading OCR engine...",
  });

  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("eng", 1, {
    logger: (m) => {
      if (m.status === "recognizing text" && typeof m.progress === "number") {
        onProgress?.({
          stage: "RECOGNIZING",
          currentPage: 1,
          totalPages: 1,
          percent: Math.min(95, Math.round(15 + m.progress * 80)),
          message: `Recognizing text (${Math.round(m.progress * 100)}%)...`,
        });
      }
    },
  });

  try {
    if (mimeType.startsWith("image/")) {
      const result = await worker.recognize(fileUrl);
      const cleaned = result.data.text?.trim() ?? "";
      if (cleaned.length < 15) {
        throw new Error(
          "OCR produced insufficient readable text from this image."
        );
      }
      onProgress?.({
        stage: "DONE",
        currentPage: 1,
        totalPages: 1,
        percent: 100,
        message: "OCR completed.",
      });
      return {
        text: `[Page 1]\n${cleaned}`,
        pageCount: 1,
      };
    }

    // Scanned PDF: render pages into offscreen canvases with PDF.js
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

    const response = await fetch(fileUrl);
    if (!response.ok) {
      throw new Error("Could not fetch document for OCR.");
    }
    const arrayBuffer = await response.arrayBuffer();
    const pdfDoc = await pdfjs.getDocument({ data: arrayBuffer }).promise;

    const totalPages = Math.min(pdfDoc.numPages, MAX_OCR_PAGES);
    const pageOutputs: string[] = [];

    for (let pageNum = 1; pageNum <= totalPages; pageNum += 1) {
      onProgress?.({
        stage: "RENDERING",
        currentPage: pageNum,
        totalPages,
        percent: Math.round(((pageNum - 1) / totalPages) * 90) + 5,
        message: `Rendering & scanning page ${pageNum} of ${totalPages}...`,
      });

      const page = await pdfDoc.getPage(pageNum);
      const viewport = page.getViewport({ scale: 1.6 });
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas 2D context unavailable.");

      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;

      const ocrResult = await worker.recognize(canvas);
      const pageText = ocrResult.data.text?.trim() ?? "";
      pageOutputs.push(`[Page ${pageNum}]\n${pageText}`);

      canvas.width = 0;
      canvas.height = 0;
    }

    const combined = pageOutputs.join("\n\n").trim();
    if (combined.replace(/\[Page \d+\]/g, "").trim().length < 20) {
      throw new Error(
        "OCR could not extract sufficient readable text from this scanned PDF."
      );
    }

    onProgress?.({
      stage: "DONE",
      currentPage: totalPages,
      totalPages,
      percent: 100,
      message:
        pdfDoc.numPages > MAX_OCR_PAGES
          ? `OCR completed for first ${MAX_OCR_PAGES} pages (page limit).`
          : "OCR completed.",
    });

    return {
      text: combined,
      pageCount: totalPages,
    };
  } finally {
    await worker.terminate();
  }
}
