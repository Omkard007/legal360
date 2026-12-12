import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | Legal360",
  description:
    "How Legal360 handles identity records, private document storage, AES-256-GCM encryption, and external AI document processing.",
};

export default function PrivacyPolicyPage() {
  return (
    <article className="py-16 sm:py-20 bg-paper">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-8">
        <header className="space-y-2 border-b border-line pb-6">
          <p className="text-xs font-mono font-bold uppercase tracking-[0.14em] text-coral-ink">
            Governance
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-ink tracking-tight">
            Privacy Policy
          </h1>
          <p className="text-sm text-ink-muted font-mono">
            Effective Date: December 2026
          </p>
        </header>

        <section className="space-y-3 text-sm sm:text-base text-ink-soft leading-relaxed">
          <h2 className="text-xl font-bold text-ink">1. Information Collected</h2>
          <p>
            Legal360 collects account identity attributes managed through Clerk
            (name, email address, and session metadata) along with role-specific
            profile details provided during onboarding, such as Bar Council
            registration numbers for advocates and contact details for clients.
          </p>
        </section>

        <section className="space-y-3 text-sm sm:text-base text-ink-soft leading-relaxed">
          <h2 className="text-xl font-bold text-ink">
            2. Case Records, Storage &amp; Application Encryption
          </h2>
          <p>
            Case metadata is stored in MySQL. Uploaded legal files (PDF, PNG,
            JPEG) are stored in a private Supabase Storage bucket and delivered
            only via short-lived signed URLs following server-side authorization
            checks. Private advocate case notes, hearing notes, and raw
            extracted document text are encrypted at the application layer using
            AES-256-GCM before database storage.
          </p>
        </section>

        <section className="space-y-3 text-sm sm:text-base text-ink-soft leading-relaxed">
          <h2 className="text-xl font-bold text-ink">
            3. External AI Document Processing Disclosure
          </h2>
          <p>
            When an advocate initiates AI document analysis, extracted text is
            transmitted securely over TLS to the configured Google Gemini API
            service. Full legal document text is not written to application
            logs. Organizations deploying Legal360 for sensitive client matters
            must ensure their configured Gemini API billing and data-processing
            terms align with applicable professional confidentiality rules.
          </p>
        </section>

        <section className="space-y-3 text-sm sm:text-base text-ink-soft leading-relaxed">
          <h2 className="text-xl font-bold text-ink">
            4. Role Isolation &amp; Administrative Boundaries
          </h2>
          <p>
            Clients may only view cases explicitly assigned to them and
            documents or approved summaries explicitly shared by their advocate.
            Administrators manage account approvals and non-confidential audit
            logs and are restricted from accessing confidential case records or
            uploaded legal documents.
          </p>
        </section>
      </div>
    </article>
  );
}
