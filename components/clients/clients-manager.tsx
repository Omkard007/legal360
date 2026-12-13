"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Copy, MailPlus, UserPlus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/shared/page-header";
import { formatDateIST } from "@/lib/utils/date";

interface ClientContactItem {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  address: string | null;
  linkedUserId: string | null;
  createdAt: string | Date;
}

interface InvitationItem {
  id: string;
  email: string;
  status: string;
  expiresAt: string | Date;
  caseId: string | null;
}

export function ClientsManager({
  contacts,
  invitations,
  cases,
}: {
  contacts: ClientContactItem[];
  invitations: InvitationItem[];
  cases: Array<{ id: string; caseCode: string; title: string }>;
}) {
  const router = useRouter();
  const [addOpen, setAddOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Add contact state
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");

  // Invite state
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteContactId, setInviteContactId] = useState("");
  const [inviteCaseId, setInviteCaseId] = useState("");
  const [generatedInviteUrl, setGeneratedInviteUrl] = useState<string | null>(
    null
  );

  async function handleAddContact(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, phone, address, notes }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Failed to save contact.");
      toast.success("Client contact added.");
      setAddOpen(false);
      setFullName("");
      setEmail("");
      setPhone("");
      setAddress("");
      setNotes("");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error creating contact.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSendInvitation(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: inviteEmail,
          clientContactId: inviteContactId || undefined,
          caseId: inviteCaseId || undefined,
          expiresInDays: 7,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Failed to create invitation.");
      setGeneratedInviteUrl(json.data.inviteUrl);
      toast.success("Single-use invitation token generated.");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Invitation error.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-3 justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setGeneratedInviteUrl(null);
            setInviteOpen(true);
          }}
        >
          <MailPlus className="w-4 h-4 text-coral-ink" />
          <span>Invite Client</span>
        </Button>
        <Button type="button" variant="primary" onClick={() => setAddOpen(true)}>
          <UserPlus className="w-4 h-4" />
          <span>Add Client Contact</span>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Client Directory</CardTitle>
        </CardHeader>
        <CardContent>
          {contacts.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No client contacts yet"
              description="Add client records and issue single-use expiring invitations to grant verified portal access."
              action={
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => setAddOpen(true)}
                >
                  Add Client Contact
                </Button>
              }
            />
          ) : (
            <div className="divide-y divide-line">
              {contacts.map((c) => (
                <div
                  key={c.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/advocate/clients/${c.id}`}
                        className="font-bold text-sm text-ink hover:text-coral-ink"
                      >
                        {c.fullName}
                      </Link>
                      {c.linkedUserId ? (
                        <Badge variant="success">Registered</Badge>
                      ) : (
                        <Badge variant="default">Contact Only</Badge>
                      )}
                    </div>
                    <p className="text-xs text-ink-muted">
                      {c.email}
                      {c.phone ? ` · ${c.phone}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {!c.linkedUserId && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setInviteEmail(c.email);
                          setInviteContactId(c.id);
                          setGeneratedInviteUrl(null);
                          setInviteOpen(true);
                        }}
                      >
                        <MailPlus className="w-3.5 h-3.5" />
                        <span>Invite</span>
                      </Button>
                    )}
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/advocate/clients/${c.id}`}>View</Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {invitations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Invitations</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-line text-xs">
            {invitations.map((inv) => (
              <div
                key={inv.id}
                className="py-2.5 flex items-center justify-between gap-4"
              >
                <div>
                  <p className="font-semibold text-ink">{inv.email}</p>
                  <p className="text-ink-muted">
                    Expires {formatDateIST(inv.expiresAt)}
                  </p>
                </div>
                <Badge
                  variant={
                    inv.status === "ACCEPTED"
                      ? "success"
                      : inv.status === "PENDING"
                        ? "warning"
                        : "default"
                  }
                >
                  {inv.status}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Add Client Contact Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Client Contact</DialogTitle>
            <DialogDescription>
              Create a contact record prior to client registration.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddContact} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="c-name">Full Name</Label>
              <Input
                id="c-name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-email">Email</Label>
              <Input
                id="c-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-phone">Phone (Optional)</Label>
              <Input
                id="c-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-addr">Address (Optional)</Label>
              <Textarea
                id="c-addr"
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-notes">Notes (Optional)</Label>
              <Textarea
                id="c-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setAddOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? "Saving..." : "Save Contact"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Invite Client Dialog */}
      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Generate Single-Use Client Invitation</DialogTitle>
            <DialogDescription>
              Issues an expiring, SHA-256 hashed invitation link bound to the
              client&apos;s verified email address.
            </DialogDescription>
          </DialogHeader>
          {generatedInviteUrl ? (
            <div className="space-y-4">
              <div className="p-3 rounded-[10px] border border-line bg-paper text-xs font-mono break-all">
                {generatedInviteUrl}
              </div>
              <Button
                type="button"
                variant="primary"
                className="w-full"
                onClick={() => {
                  navigator.clipboard.writeText(generatedInviteUrl);
                  toast.success("Invitation link copied to clipboard.");
                }}
              >
                <Copy className="w-4 h-4" />
                <span>Copy Invitation Link</span>
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSendInvitation} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="inv-email">Client Email</Label>
                <Input
                  id="inv-email"
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inv-case">Assign to Case on Acceptance (Optional)</Label>
                <select
                  id="inv-case"
                  value={inviteCaseId}
                  onChange={(e) => setInviteCaseId(e.target.value)}
                  className="h-10 w-full rounded-[10px] border border-line bg-white px-3 text-sm"
                >
                  <option value="">No automatic case assignment</option>
                  {cases.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.caseCode} — {c.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setInviteOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={saving}>
                  {saving ? "Generating..." : "Create Invitation"}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
