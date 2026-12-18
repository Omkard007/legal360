"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Ban, CheckCircle2, Eye, Search, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { AccountStatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/page-header";
import { ConfirmDialog } from "@/components/shared/ai-disclaimer-banner";
import { formatDateIST } from "@/lib/utils/date";
import type { AccountStatus, Role } from "@/types";

interface AdminUserRow {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  accountStatus: AccountStatus;
  onboardingCompleted: boolean;
  createdAt: string | Date;
}

export function AdminUsersTable({
  users,
  initialSearch,
}: {
  users: AdminUserRow[];
  initialSearch?: string;
}) {
  const router = useRouter();
  const [search, setSearch] = useState(initialSearch ?? "");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 15;
  const [confirmTarget, setConfirmTarget] = useState<{
    user: AdminUserRow;
    nextStatus: AccountStatus;
  } | null>(null);
  const [updating, setUpdating] = useState(false);

  const filtered = users.filter((u) => {
    const matchesSearch =
      !search.trim() ||
      u.fullName.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase());
    const matchesRole = !roleFilter || u.role === roleFilter;
    const matchesStatus = !statusFilter || u.accountStatus === statusFilter;
    return matchesSearch && matchesRole && matchesStatus;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  async function handleStatusChange() {
    if (!confirmTarget) return;
    setUpdating(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: confirmTarget.user.id,
          accountStatus: confirmTarget.nextStatus,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Update failed.");
      toast.success(
        `Account ${
          confirmTarget.nextStatus === "SUSPENDED" ? "suspended" : "reactivated"
        }.`
      );
      setConfirmTarget(null);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update user.");
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-3" />
          <Input
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Filter by name or email..."
            className="pl-9"
          />
        </div>
        <select
          aria-label="Filter by role"
          value={roleFilter}
          onChange={(e) => {
            setPage(1);
            setRoleFilter(e.target.value);
          }}
          className="h-10 rounded-[10px] border border-line bg-white px-3 text-sm sm:w-44"
        >
          <option value="">All Roles</option>
          <option value="ADVOCATE">Advocate</option>
          <option value="CLIENT">Client</option>
          <option value="ADMIN">Admin</option>
        </select>
        <select
          aria-label="Filter by account status"
          value={statusFilter}
          onChange={(e) => {
            setPage(1);
            setStatusFilter(e.target.value);
          }}
          className="h-10 rounded-[10px] border border-line bg-white px-3 text-sm sm:w-44"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="SUSPENDED">Suspended</option>
          <option value="DEACTIVATED">Deactivated</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No matching users"
          description="Adjust your search or role filter."
        />
      ) : (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-paper/80 border-b border-line text-xs uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Joined</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {paginated.map((u) => (
                  <tr key={u.id} className="hover:bg-paper/50">
                    <td className="py-3.5 px-4">
                      <Link
                        href={`/admin/users/${u.id}`}
                        className="font-bold text-ink hover:text-coral-ink block"
                      >
                        {u.fullName}
                      </Link>
                      <span className="text-xs text-ink-muted">{u.email}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge variant="default">{u.role}</Badge>
                    </td>
                    <td className="py-3.5 px-4">
                      <AccountStatusBadge status={u.accountStatus} />
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-ink-soft">
                      {formatDateIST(u.createdAt)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button asChild variant="secondary" size="sm">
                          <Link href={`/admin/users/${u.id}`} aria-label={`Inspect ${u.fullName}`}>
                            <Eye className="w-3.5 h-3.5" />
                          </Link>
                        </Button>
                        {u.accountStatus === "ACTIVE" ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="text-coral-ink"
                            onClick={() =>
                              setConfirmTarget({
                                user: u,
                                nextStatus: "SUSPENDED",
                              })
                            }
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>Suspend</span>
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              setConfirmTarget({
                                user: u,
                                nextStatus: "ACTIVE",
                              })
                            }
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                            <span>Reactivate</span>
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
          <div className="px-4 py-3 border-t border-line bg-paper/50 flex items-center justify-between text-xs text-ink-muted">
            <span>
              Page {safePage} of {totalPages} ({filtered.length} users)
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </Button>
            </div>
          </div>
        </Card>
      )}

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        onOpenChange={(open) => !open && setConfirmTarget(null)}
        title={
          confirmTarget?.nextStatus === "SUSPENDED"
            ? "Suspend User Account"
            : "Reactivate User Account"
        }
        description={
          confirmTarget?.nextStatus === "SUSPENDED"
            ? `Suspending ${confirmTarget.user.fullName} will immediately block access to all protected routes and APIs.`
            : `Reactivate ${confirmTarget?.user.fullName ?? "this account"} to restore permitted access.`
        }
        confirmLabel={
          confirmTarget?.nextStatus === "SUSPENDED"
            ? "Suspend Account"
            : "Reactivate Account"
        }
        destructive={confirmTarget?.nextStatus === "SUSPENDED"}
        loading={updating}
        onConfirm={handleStatusChange}
      />
    </div>
  );
}
