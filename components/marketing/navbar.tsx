"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Menu, X } from "lucide-react";
import { Legal360Logo } from "@/components/shared/logo";
import { AccountSwitcher } from "@/components/auth/account-switcher";
import { cn } from "@/lib/utils/cn";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/features", label: "Features" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function MarketingNavbar({
  isSignedIn = false,
  portalHref = "/onboarding",
  userName,
  clerkUserId,
  clerkEnabled = false,
}: {
  isSignedIn?: boolean;
  portalHref?: string;
  userName?: string;
  clerkUserId?: string;
  clerkEnabled?: boolean;
}) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full bg-paper/95 backdrop-blur-sm transition-all duration-200 border-b",
        scrolled ? "border-line py-3.5 shadow-sm" : "border-transparent py-5"
      )}
    >
      <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        <Legal360Logo href="/" />

        <nav aria-label="Main Navigation" className="hidden lg:flex items-center gap-7">
          {NAV_LINKS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "text-[12px] font-bold uppercase tracking-[0.14em] text-ink transition-colors py-1 relative hover:text-coral-ink",
                  active &&
                    "after:content-[''] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-coral"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          {isSignedIn ? (
            <>
              <Link
                href={portalHref}
                className="group inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-[12px] font-bold uppercase tracking-[0.12em] text-paper shadow-sm transition-all duration-150 hover:bg-ink-deep active:scale-[0.98]"
              >
                <span>Go to Portal</span>
                <ArrowRight className="h-4 w-4 text-coral transition-transform duration-150 group-hover:translate-x-0.5" />
              </Link>
              <AccountSwitcher
                clerkEnabled={clerkEnabled}
                expectedClerkUserId={clerkUserId}
                fallbackName={userName}
              />
            </>
          ) : (
            <>
              <Link
                href="/sign-in"
                className="px-3 py-2 text-[12px] font-bold uppercase tracking-[0.12em] text-ink hover:text-coral-ink transition-colors rounded-full"
              >
                Sign In
              </Link>
              <Link
                href="/sign-up"
                className="group inline-flex items-center gap-2.5 rounded-full bg-ink px-5 py-2.5 text-[12px] font-bold uppercase tracking-[0.12em] text-paper shadow-sm transition-all duration-150 hover:bg-ink-deep active:scale-[0.98]"
              >
                <span>Get Started</span>
                <ArrowRight className="h-4 w-4 text-coral transition-transform duration-150 group-hover:translate-x-0.5" />
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="lg:hidden p-2 rounded-[10px] text-ink hover:bg-paper-deep transition-colors"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-line bg-paper px-4 py-5 space-y-4">
          <nav aria-label="Mobile Navigation" className="flex flex-col space-y-2">
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "px-3 py-2.5 rounded-[10px] text-sm font-bold uppercase tracking-[0.06em] transition-colors",
                    active
                      ? "bg-coral-tint text-coral-ink"
                      : "text-ink hover:bg-paper-deep"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="pt-3 border-t border-line flex flex-col gap-2.5">
            {isSignedIn ? (
              <>
                <Link
                  href={portalHref}
                  className="group inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-bold uppercase tracking-[0.08em] text-paper hover:bg-ink-deep"
                >
                  Go to Portal
                  <ArrowRight className="h-4 w-4 text-coral transition-transform group-hover:translate-x-0.5" />
                </Link>
                <div className="flex justify-center pt-1">
                  <AccountSwitcher
                    clerkEnabled={clerkEnabled}
                    expectedClerkUserId={clerkUserId}
                    fallbackName={userName}
                  />
                </div>
              </>
            ) : (
              <>
                <Link
                  href="/sign-in"
                  className="w-full text-center px-4 py-2.5 rounded-[10px] border-2 border-ink text-sm font-bold text-ink hover:bg-ink/5"
                >
                  Sign In
                </Link>
                <Link
                  href="/sign-up"
                  className="group inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-bold uppercase tracking-[0.08em] text-paper hover:bg-ink-deep"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4 text-coral transition-transform group-hover:translate-x-0.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
