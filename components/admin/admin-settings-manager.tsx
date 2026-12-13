"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function AdminSettingsManager({
  initialSettings,
}: {
  initialSettings: Array<{ key: string; value: string }>;
}) {
  const router = useRouter();
  const findVal = (k: string, def: string) =>
    initialSettings.find((s) => s.key === k)?.value ?? def;

  const [maxUploadMb, setMaxUploadMb] = useState(
    findVal("max_upload_size_mb", "10")
  );
  const [retentionDays, setRetentionDays] = useState(
    findVal("document_retention_days", "365")
  );
  const [saving, setSaving] = useState(false);

  async function saveSetting(key: string, value: string) {
    const res = await fetch("/api/admin/activity", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, value }),
    });
    if (!res.ok) throw new Error("Failed to save setting.");
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await Promise.all([
        saveSetting("max_upload_size_mb", maxUploadMb),
        saveSetting("document_retention_days", retentionDays),
      ]);
      toast.success("Platform settings updated.");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="max-w-xl">
      <CardHeader>
        <CardTitle className="text-base">Platform Governance Settings</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="adm-upload">
              Default Upload Limit Policy (MB)
            </Label>
            <Input
              id="adm-upload"
              type="number"
              min={1}
              max={50}
              value={maxUploadMb}
              onChange={(e) => setMaxUploadMb(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="adm-retention">
              Document Retention Policy (Days)
            </Label>
            <Input
              id="adm-retention"
              type="number"
              min={30}
              max={3650}
              value={retentionDays}
              onChange={(e) => setRetentionDays(e.target.value)}
            />
          </div>
          <Button type="submit" variant="primary" disabled={saving}>
            <Save className="w-4 h-4" />
            <span>{saving ? "Saving..." : "Save Platform Settings"}</span>
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
