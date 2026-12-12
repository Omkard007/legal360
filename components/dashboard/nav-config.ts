import type { Role } from "@/types";

export interface NavItemConfig {
  label: string;
  href: string;
  iconName:
    | "LayoutDashboard"
    | "Briefcase"
    | "Users"
    | "FileText"
    | "Sparkles"
    | "Search"
    | "GitCommitHorizontal"
    | "Calendar"
    | "BellRing"
    | "Bell"
    | "Settings"
    | "ShieldCheck"
    | "Activity"
    | "UserCheck";
}

export const ROLE_NAV_ITEMS: Record<Role, NavItemConfig[]> = {
  ADVOCATE: [
    { label: "Dashboard", href: "/advocate/dashboard", iconName: "LayoutDashboard" },
    { label: "Cases", href: "/advocate/cases", iconName: "Briefcase" },
    { label: "Clients", href: "/advocate/clients", iconName: "Users" },
    { label: "Documents", href: "/advocate/documents", iconName: "FileText" },
    { label: "AI Analysis", href: "/advocate/analysis", iconName: "Sparkles" },
    { label: "Search", href: "/advocate/search", iconName: "Search" },
    { label: "Timeline", href: "/advocate/timeline", iconName: "GitCommitHorizontal" },
    { label: "Hearings", href: "/advocate/hearings", iconName: "Calendar" },
    { label: "Reminders", href: "/advocate/reminders", iconName: "BellRing" },
    { label: "Notifications", href: "/advocate/notifications", iconName: "Bell" },
    { label: "Settings", href: "/advocate/settings", iconName: "Settings" },
  ],
  CLIENT: [
    { label: "Dashboard", href: "/client/dashboard", iconName: "LayoutDashboard" },
    { label: "My Cases", href: "/client/cases", iconName: "Briefcase" },
    { label: "Shared Documents", href: "/client/documents", iconName: "FileText" },
    { label: "Hearings", href: "/client/hearings", iconName: "Calendar" },
    { label: "Notifications", href: "/client/notifications", iconName: "Bell" },
    { label: "Settings", href: "/client/settings", iconName: "Settings" },
  ],
  ADMIN: [
    { label: "Dashboard", href: "/admin/dashboard", iconName: "LayoutDashboard" },
    { label: "Pending Approvals", href: "/admin/approvals", iconName: "UserCheck" },
    { label: "Advocates", href: "/admin/advocates", iconName: "ShieldCheck" },
    { label: "Users", href: "/admin/users", iconName: "Users" },
    { label: "Platform Activity", href: "/admin/activity", iconName: "Activity" },
    { label: "Settings", href: "/admin/settings", iconName: "Settings" },
  ],
};
