import { MarketingNavbar } from "@/components/marketing/navbar";
import { MarketingFooter } from "@/components/marketing/footer";
import { getSessionUserOrNull } from "@/lib/auth/guards";
import { resolvePortalPath } from "@/lib/auth/redirects";
import { isClerkPublishableKeyConfigured } from "@/lib/utils/env";

export const dynamic = "force-dynamic";

export default async function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUserOrNull();
  const isSignedIn = Boolean(user);
  const portalHref = user ? resolvePortalPath(user) : "/onboarding";

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2.5 focus:bg-ink focus:text-paper focus:font-bold focus:rounded-[10px]"
      >
        Skip to main content
      </a>
      <MarketingNavbar
        isSignedIn={isSignedIn}
        portalHref={portalHref}
        userName={user?.fullName}
        clerkUserId={user?.clerkId}
        clerkEnabled={isClerkPublishableKeyConfigured()}
      />
      <main id="main-content" className="flex-1 focus:outline-none">
        {children}
      </main>
      <MarketingFooter />
    </div>
  );
}
