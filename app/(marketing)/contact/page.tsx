import type { Metadata } from "next";
import { Clock, Mail, ShieldCheck } from "lucide-react";
import { ContactForm } from "@/components/marketing/contact-form";
import { WobbleUnderline } from "@/components/shared/hand-drawn";

export const metadata: Metadata = {
  title: "Contact | Legal360",
  description:
    "Contact Legal360 regarding advocate onboarding, platform deployment, or security governance.",
};

export default function ContactPage() {
  return (
    <section className="py-16 sm:py-24 bg-paper paper-grain">
      <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-6">
            <p className="text-xs font-mono font-bold uppercase tracking-[0.14em] text-coral-ink">
              Contact
            </p>
            <h1 className="text-4xl sm:text-5xl font-extrabold text-ink tracking-tight leading-[1.08]">
              Get in touch with{" "}
              <WobbleUnderline coralText>Legal360.</WobbleUnderline>
            </h1>
            <p className="text-base text-ink-soft leading-relaxed">
              Have questions about advocate account verification, private
              storage configuration, or deployment architecture? Send an inquiry
              and avoid submitting confidential client case details in this form.
            </p>

            <div className="space-y-4 pt-2">
              <div className="flex items-start gap-3 p-4 rounded-[14px] border border-line bg-card">
                <ShieldCheck className="w-5 h-5 text-coral-ink shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-sm text-ink">
                    Advocate Verification
                  </p>
                  <p className="text-xs text-ink-soft">
                    Register with your Bar Council ID during onboarding; an
                    administrator reviews pending registrations.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-4 rounded-[14px] border border-line bg-card">
                <Clock className="w-5 h-5 text-coral-ink shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-sm text-ink">
                    Timezone Standard
                  </p>
                  <p className="text-xs text-ink-soft">
                    All hearing schedules and deadline notifications are
                    calibrated to Asia/Kolkata (IST).
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-4 rounded-[14px] border border-line bg-card">
                <Mail className="w-5 h-5 text-coral-ink shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-sm text-ink">
                    Confidentiality Notice
                  </p>
                  <p className="text-xs text-ink-soft">
                    Do not include privileged or confidential case documents in
                    general contact inquiries.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <ContactForm />
          </div>
        </div>
      </div>
    </section>
  );
}
