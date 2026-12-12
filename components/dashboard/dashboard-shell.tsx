"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Bell,
  BellRing,
  Briefcase,
  Calendar,
  ChevronLeft,
  ChevronRight,
  FileText,
  GitCommitHorizontal,
  LayoutDashboard,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { Legal360Logo } from "@/components/shared/logo";
import { AccountSwitcher } from "@/components/auth/account-switcher";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils/cn";
import { formatRelativeTime } from "@/lib/utils/date";
import { ROLE_NAV_ITEMS, type NavItemConfig } from "@/components/dashboard/nav-config";
import type { Role } from "@/types";

const ICON_MAP: Record<NavItemConfig["iconName"], React.ComponentType<{ className?: string }>> = {
  LayoutDashboard,
  Briefcase,
  Users,
  FileText,
  Sparkles,
  Search,
  GitCommitHorizontal,
  Calendar,
  BellRing,
  Bell,
  Settings,
  ShieldCheck,
  Activity,
  UserCheck,
};

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  targetUrl: string | null;
  isRead: boolean;
  createdAt: string;
}

export function DashboardShell({
  role,
  userName,
  userEmail,
  clerkUserId,
  clerkEnabled,
  children,
}: {
  role: Role;
  userName: string;
  userEmail: string;
  clerkUserId: string;
  clerkEnabled: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState("");
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const navItems = ROLE_NAV_ITEMS[role];

  const loadNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      setNotifications(json?.data?.items ?? []);
      setUnreadCount(json?.data?.unreadCount ?? 0);
    } catch {
      // Non-blocking notification fetch
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications, pathname]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  async function markNotificationRead(id?: string) {
    try {
      const res = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(id ? { notificationId: id } : { markAll: true }),
      });
      if (res.ok) {
        const json = await res.json();
        setNotifications(json?.data?.items ?? []);
        setUnreadCount(json?.data?.unreadCount ?? 0);
      }
    } catch {
      // Ignore transient error
    }
  }

  function handleGlobalSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = globalQuery.trim();
    if (!q) return;
    if (role === "ADVOCATE") {
      router.push(`/advocate/search?q=${encodeURIComponent(q)}`);
    } else if (role === "CLIENT") {
      router.push(`/client/cases?q=${encodeURIComponent(q)}`);
    } else {
      router.push(`/admin/users?search=${encodeURIComponent(q)}`);
    }
  }

  // Generate readable breadcrumbs
  const segments = pathname.split("/").filter(Boolean);
  const breadcrumbs = segments.map((seg, idx) => {
    const href = `/${segments.slice(0, idx + 1).join("/")}`;
    const label =
      seg.length > 18 ? `${seg.slice(0, 8)}...` : seg.replace(/-/g, " ");
    return { href, label, isLast: idx === segments.length - 1 };
  });

  const notificationsHref =
    role === "ADVOCATE"
      ? "/advocate/notifications"
      : role === "CLIENT"
        ? "/client/notifications"
        : "/admin/activity";

  return (
    <div className="min-h-screen flex bg-paper text-ink">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden lg:flex flex-col shrink-0 border-r border-line bg-card transition-all duration-200 sticky top-0 h-screen",
          collapsed ? "w-[74px]" : "w-[248px]"
        )}
      >
        <div className="h-16 px-4 border-b border-line flex items-center justify-between gap-2">
          {!collapsed && <Legal360Logo href={navItems[0].href} size="sm" />}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={cn(
              "p-1.5 rounded-[8px] border border-line text-ink-soft hover:bg-paper hover:text-ink transition-colors cursor-pointer",
              collapsed && "mx-auto"
            )}
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        <div className="px-3 py-3 border-b border-line/70">
          {!collapsed ? (
            <div className="px-2.5 py-2 rounded-[10px] bg-paper border border-line/80">
              <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-coral-ink">
                {role} Portal
              </p>
              <p className="text-xs font-bold text-ink truncate mt-0.5">
                {userName}
              </p>
              <p className="text-[11px] text-ink-muted truncate">{userEmail}</p>
            </div>
          ) : (
            <div className="text-center font-mono text-[10px] font-bold uppercase text-coral-ink">
              {role.slice(0, 3)}
            </div>
          )}
        </div>

        <nav
          aria-label="Portal Navigation"
          className="flex-1 overflow-y-auto px-3 py-3 space-y-1"
        >
          {navItems.map((item) => {
            const Icon = ICON_MAP[item.iconName];
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-[10px] text-sm font-semibold transition-colors",
                  isActive
                    ? "bg-coral-tint text-coral-ink border border-coral/25"
                    : "text-ink-soft hover:bg-paper hover:text-ink border border-transparent",
                  collapsed && "justify-center px-2"
                )}
              >
                <Icon
                  className={cn(
                    "w-4 h-4 shrink-0",
                    isActive ? "text-coral-ink" : "text-ink-muted"
                  )}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-line text-[11px] text-ink-muted">
          {!collapsed ? (
            <p className="leading-snug">
              AI outputs assist legal review only; verify before reliance.
            </p>
          ) : (
            <p className="text-center font-mono">IST</p>
          )}
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-ink/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-card border-r border-line h-full flex flex-col">
            <div className="h-16 px-4 border-b border-line flex items-center justify-between">
              <Legal360Logo href={navItems[0].href} size="sm" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 rounded-lg text-ink hover:bg-paper"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="px-4 py-3 border-b border-line bg-paper/60">
              <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-coral-ink">
                {role} Portal
              </p>
              <p className="text-sm font-bold text-ink truncate">{userName}</p>
              <p className="text-xs text-ink-muted truncate">{userEmail}</p>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = ICON_MAP[item.iconName];
                const isActive =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 rounded-[10px] text-sm font-semibold",
                      isActive
                        ? "bg-coral-tint text-coral-ink"
                        : "text-ink-soft hover:bg-paper hover:text-ink"
                    )}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 h-16 border-b border-line bg-paper/95 backdrop-blur-sm px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-[10px] border border-line bg-card text-ink hover:bg-paper-deep"
            >
              <Menu className="w-5 h-5" />
            </button>

            <nav aria-label="Breadcrumb" className="hidden md:flex items-center gap-1.5 text-xs">
              {breadcrumbs.map((bc, idx) => (
                <div key={bc.href} className="flex items-center gap-1.5">
                  {idx > 0 && <span className="text-ink-muted">/</span>}
                  {bc.isLast ? (
                    <span className="font-bold capitalize text-ink">
                      {bc.label}
                    </span>
                  ) : (
                    <Link
                      href={bc.href}
                      className="capitalize text-ink-muted hover:text-ink transition-colors"
                    >
                      {bc.label}
                    </Link>
                  )}
                </div>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <form
              onSubmit={handleGlobalSearch}
              className="hidden sm:flex items-center relative w-56 md:w-72"
            >
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 pointer-events-none" />
              <input
                type="search"
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder={
                  role === "ADVOCATE"
                    ? "Search cases, sections..."
                    : role === "CLIENT"
                      ? "Filter assigned cases..."
                      : "Search users..."
                }
                aria-label="Global search"
                className="h-9 w-full rounded-[10px] border border-line bg-card pl-8 pr-3 text-xs text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-coral"
              />
            </form>

            {/* Notifications Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Open notifications"
                  className="relative p-2 rounded-[10px] border border-line bg-card text-ink hover:bg-paper-deep transition-colors cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-coral text-white text-[10px] font-bold flex items-center justify-center">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <div className="flex items-center justify-between px-2.5 py-1.5">
                  <DropdownMenuLabel className="p-0">
                    Notifications ({unreadCount})
                  </DropdownMenuLabel>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => markNotificationRead()}
                      className="text-[11px] font-semibold text-coral-ink hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <DropdownMenuSeparator />
                {notifications.length === 0 ? (
                  <div className="px-3 py-6 text-center text-xs text-ink-muted">
                    No notifications yet.
                  </div>
                ) : (
                  <div className="max-h-72 overflow-y-auto">
                    {notifications.slice(0, 6).map((n) => (
                      <DropdownMenuItem
                        key={n.id}
                        onClick={() => {
                          if (!n.isRead) markNotificationRead(n.id);
                          if (n.targetUrl) router.push(n.targetUrl);
                        }}
                        className={cn(
                          "flex flex-col items-start gap-0.5 py-2.5",
                          !n.isRead && "bg-coral-tint/35"
                        )}
                      >
                        <div className="flex items-center justify-between w-full gap-2">
                          <span className="font-semibold text-xs text-ink truncate">
                            {n.title}
                          </span>
                          <span className="text-[10px] text-ink-muted shrink-0">
                            {formatRelativeTime(n.createdAt)}
                          </span>
                        </div>
                        <span className="text-[11px] text-ink-soft line-clamp-2">
                          {n.message}
                        </span>
                      </DropdownMenuItem>
                    ))}
                  </div>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link
                    href={notificationsHref}
                    className="justify-center text-xs font-bold text-coral-ink"
                  >
                    View all notifications
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <AccountSwitcher
              clerkEnabled={clerkEnabled}
              expectedClerkUserId={clerkUserId}
              fallbackName={userName}
              onAccountChanged={() => {
                setNotifications([]);
                setUnreadCount(0);
              }}
            />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
