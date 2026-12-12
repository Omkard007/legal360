import Link from "next/link";
import { Legal360Logo } from "@/components/shared/logo";

export function MarketingFooter() {
  return (
    <footer className="bg-ink text-paper border-t border-line-dark">
      <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-line-dark">
          <div className="md:col-span-5 space-y-4">
            <Legal360Logo href="/" light size="md" />
            <p className="text-sm text-paper/75 leading-relaxed max-w-sm">
              Legal360 is a centralized legal case management and AI-assisted
              document intelligence workspace built for advocates, clients, and
              legal operations administrators.
            </p>
            <p className="text-xs text-paper/60 leading-relaxed max-w-sm">
              Notice: AI-generated summaries and extracted metadata are intended
              solely to assist qualified legal professionals and do not
              constitute legal advice.
            </p>
          </div>

          <div className="md:col-span-2 space-y-3">
            <p className="text-xs font-bold uppercase tracking-[0.1em] text-paper/60">
              Platform
            </p>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/features" className="text-paper/80 hover:text-coral transition-colors">
                  Features
                </Link>
              </li>
              <li>
                <Link href="/how-it-works" className="text-paper/80 hover:text-coral transition-colors">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/about" className="text-paper/80 hover:text-coral transition-colors">
                  About
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-paper/80 hover:text-coral transition-colors">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <p className="text-xs font-bold uppercase tracking-[0.1em] text-paper/60">
              Portals
            </p>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/sign-in" className="text-paper/80 hover:text-coral transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link href="/sign-up" className="text-paper/80 hover:text-coral transition-colors">
                  Register Account
                </Link>
              </li>
              <li>
                <Link href="/advocate/dashboard" className="text-paper/80 hover:text-coral transition-colors">
                  Advocate Portal
                </Link>
              </li>
              <li>
                <Link href="/client/dashboard" className="text-paper/80 hover:text-coral transition-colors">
                  Client Portal
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <p className="text-xs font-bold uppercase tracking-[0.1em] text-paper/60">
              Governance &amp; Legal
            </p>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/privacy-policy" className="text-paper/80 hover:text-coral transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms-of-service" className="text-paper/80 hover:text-coral transition-colors">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-paper/60">
          <p>
            &copy; {new Date().getFullYear()} Legal360. All rights reserved.
          </p>
          <p className="font-mono">
            AI-Assisted Legal Case &amp; Document Intelligence Platform
          </p>
        </div>
      </div>
    </footer>
  );
}
