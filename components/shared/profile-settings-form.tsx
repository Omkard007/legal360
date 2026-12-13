"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { AuthContextUser } from "@/types";

export function ProfileSettingsForm({ user }: { user: AuthContextUser }) {
  const router = useRouter();
  const [fullName, setFullName] = useState(user.fullName);
  const [contactInformation, setContactInformation] = useState(
    user.advocateProfile?.contactInformation ??
      user.clientProfile?.contactInformation ??
      ""
  );
  const [practiceArea, setPracticeArea] = useState(
    user.advocateProfile?.practiceArea ?? ""
  );
  const [address, setAddress] = useState(
    user.advocateProfile?.officeAddress ?? user.clientProfile?.address ?? ""
  );
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          ...(contactInformation ? { contactInformation } : {}),
          ...(user.role === "ADVOCATE"
            ? { practiceArea, officeAddress: address }
            : {}),
          ...(user.role === "CLIENT" ? { address } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Update failed.");
      toast.success("Profile settings saved.");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle className="text-base">Account &amp; Profile Settings</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="set-name">Full Name</Label>
              <Input
                id="set-name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="set-email">Email</Label>
              <Input id="set-email" value={user.email} disabled />
            </div>
          </div>

          {user.role !== "ADMIN" && (
            <div className="space-y-1.5">
              <Label htmlFor="set-contact">Contact Information</Label>
              <Input
                id="set-contact"
                value={contactInformation}
                onChange={(e) => setContactInformation(e.target.value)}
              />
            </div>
          )}

          {user.role === "ADVOCATE" && user.advocateProfile && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="set-bar">Bar Council Number</Label>
                <Input
                  id="set-bar"
                  value={user.advocateProfile.barCouncilNumber}
                  disabled
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="set-practice">Practice Area</Label>
                <Input
                  id="set-practice"
                  value={practiceArea}
                  onChange={(e) => setPracticeArea(e.target.value)}
                />
              </div>
            </div>
          )}

          {user.role !== "ADMIN" && (
            <div className="space-y-1.5">
              <Label htmlFor="set-addr">
                {user.role === "ADVOCATE" ? "Office Address" : "Address"}
              </Label>
              <Textarea
                id="set-addr"
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>
          )}

          <div className="flex justify-end pt-2">
            <Button type="submit" variant="primary" disabled={saving}>
              <Save className="w-4 h-4" />
              <span>{saving ? "Saving..." : "Save Changes"}</span>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
