"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { UserButton, useAuth, useClerk, useSessionList } from "@clerk/nextjs";
import { ArrowLeftRight } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

function ClerkAccountSwitcherInner({
  expectedClerkUserId,
  onAccountChanged,
}: {
  expectedClerkUserId?: string;
  onAccountChanged?: () => void;
}) {
  const router = useRouter();
  const { userId, sessionId } = useAuth();
  const { setActive } = useClerk();
  const { sessions, isLoaded } = useSessionList();
  const previousIdentityRef = useRef<string | undefined>(
    expectedClerkUserId ?? userId ?? undefined
  );

  // Detect multi-session account switches, purge local caches, and resolve new DB role
  useEffect(() => {
    if (!userId) return;
    if (
      previousIdentityRef.current &&
      previousIdentityRef.current !== userId
    ) {
      previousIdentityRef.current = userId;
      try {
        sessionStorage.clear();
      } catch {
        // Ignore storage restrictions
      }
      onAccountChanged?.();

      fetch("/api/me", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          const target = json?.data?.portalPath;
          router.refresh();
          if (typeof target === "string" && target.startsWith("/")) {
            router.replace(target);
          }
        })
        .catch(() => {
          router.refresh();
        });
    } else {
      previousIdentityRef.current = userId;
    }
  }, [userId, sessionId, router, onAccountChanged]);

  async function handleSwitchSession(targetSessionId: string) {
    if (!setActive || targetSessionId === sessionId) return;
    try {
      sessionStorage.clear();
    } catch {
      // Ignore storage restrictions
    }
    await setActive({ session: targetSessionId });
    const res = await fetch("/api/me", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      const target = json?.data?.portalPath;
      router.refresh();
      if (typeof target === "string") {
        router.replace(target);
        return;
      }
    }
    router.refresh();
  }

  return (
    <div className="flex items-center gap-2">
      {isLoaded && sessions && sessions.length > 1 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="hidden sm:inline-flex text-xs"
              aria-label="Switch active Clerk account"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-coral-ink" />
              <span>Switch Account ({sessions.length})</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuLabel>Signed-in Sessions</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {sessions.map((s) => {
              const email =
                s.user?.primaryEmailAddress?.emailAddress ?? "Signed-in User";
              const isCurrent = s.id === sessionId;
              return (
                <DropdownMenuItem
                  key={s.id}
                  onClick={() => handleSwitchSession(s.id)}
                  className="flex flex-col items-start gap-0.5"
                >
                  <span className="font-semibold text-xs text-ink truncate w-full">
                    {s.user?.fullName || email}
                  </span>
                  <span className="text-[11px] text-ink-muted truncate w-full">
                    {email} {isCurrent ? "· Active" : ""}
                  </span>
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      <UserButton
        afterSignOutUrl="/"
        userProfileMode="modal"
        appearance={{
          elements: {
            avatarBox: "h-8 w-8 border border-line",
          },
        }}
      />
    </div>
  );
}

export function AccountSwitcher({
  clerkEnabled,
  expectedClerkUserId,
  fallbackName,
  onAccountChanged,
}: {
  clerkEnabled: boolean;
  expectedClerkUserId?: string;
  fallbackName?: string;
  onAccountChanged?: () => void;
}) {
  if (!clerkEnabled) {
    return (
      <span className="px-2.5 py-1 rounded-[8px] border border-line bg-paper text-xs font-semibold text-ink">
        {fallbackName ?? "Account"}
      </span>
    );
  }

  return (
    <ClerkAccountSwitcherInner
      expectedClerkUserId={expectedClerkUserId}
      onAccountChanged={onAccountChanged}
    />
  );
}
