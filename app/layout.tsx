import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "sonner";
import { ClerkProviderWrapper } from "@/components/auth/clerk-provider-wrapper";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Legal360 — AI-Powered Legal Case Management & Document Intelligence",
    template: "%s | Legal360",
  },
  description:
    "Centralized legal case management, AI-assisted document intelligence, OCR, hearing tracking, and role-based collaboration.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const publishableKey =
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim() || undefined;

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-paper text-ink">
        <ClerkProviderWrapper publishableKey={publishableKey}>
          {children}
          <Toaster position="top-right" richColors closeButton />
        </ClerkProviderWrapper>
      </body>
    </html>
  );
}
