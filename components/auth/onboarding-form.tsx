"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Scale, ShieldCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils/cn";

export function OnboardingForm({
  defaultName,
  email,
  initialInviteToken,
}: {
  defaultName: string;
  email: string;
  initialInviteToken?: string;
}) {
  const [role, setRole] = useState<"ADVOCATE" | "CLIENT">(
    initialInviteToken ? "CLIENT" : "ADVOCATE"
  );
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [fullName, setFullName] = useState(defaultName);
  const [contactInformation, setContactInformation] = useState("");
  const [barCouncilNumber, setBarCouncilNumber] = useState("");
  const [practiceArea, setPracticeArea] = useState("");
  const [experience, setExperience] = useState("1");
  const [officeAddress, setOfficeAddress] = useState("");
  const [clientAddress, setClientAddress] = useState("");
  const [invitationToken, setInvitationToken] = useState(
    initialInviteToken ?? ""
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);

    try {
      const payload =
        role === "ADVOCATE"
          ? {
              role: "ADVOCATE",
              fullName: fullName.trim(),
              contactInformation: contactInformation.trim(),
              barCouncilNumber: barCouncilNumber.trim(),
              practiceArea: practiceArea.trim(),
              experience: Number(experience),
              officeAddress: officeAddress.trim(),
            }
          : {
              role: "CLIENT",
              fullName: fullName.trim(),
              contactInformation: contactInformation.trim(),
              address: clientAddress.trim(),
              invitationToken: invitationToken.trim(),
            };

      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const contentType = res.headers.get("content-type") ?? "";
      const json = contentType.includes("application/json")
        ? await res.json()
        : null;

      if (!res.ok) {
        const details = Array.isArray(json?.error?.details)
          ? json.error.details
              .map(
                (d: { path?: string; message?: string }) =>
                  `${d.path ? `${d.path}: ` : ""}${d.message ?? ""}`
              )
              .join(" · ")
          : "";
        const message =
          details ||
          json?.error?.message ||
          `Request failed with status ${res.status}.`;
        throw new Error(message);
      }

      toast.success(
        role === "ADVOCATE"
          ? "Advocate profile submitted for administrator approval."
          : "Client profile created."
      );
      const target = json?.data?.portalPath || "/";
      window.location.assign(target);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Onboarding error.";
      setFormError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Role Selector — strictly Advocate or Client (never Admin) */}
      <div className="space-y-2">
        <Label>Select Account Role</Label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setRole("ADVOCATE")}
            className={cn(
              "p-4 rounded-[12px] border text-left transition-all cursor-pointer space-y-1.5",
              role === "ADVOCATE"
                ? "border-coral bg-coral-tint/60 shadow-sm"
                : "border-line bg-paper hover:bg-paper-deep"
            )}
          >
            <div className="flex items-center gap-2 font-bold text-ink">
              <Scale className="w-4 h-4 text-coral-ink" />
              <span>Advocate</span>
            </div>
            <p className="text-xs text-ink-soft">
              Manage cases, upload filings, verify AI analysis. Requires
              administrator approval.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setRole("CLIENT")}
            className={cn(
              "p-4 rounded-[12px] border text-left transition-all cursor-pointer space-y-1.5",
              role === "CLIENT"
                ? "border-coral bg-coral-tint/60 shadow-sm"
                : "border-line bg-paper hover:bg-paper-deep"
            )}
          >
            <div className="flex items-center gap-2 font-bold text-ink">
              <Users className="w-4 h-4 text-coral-ink" />
              <span>Client</span>
            </div>
            <p className="text-xs text-ink-soft">
              View cases assigned to you, upcoming hearings, and shared
              documents.
            </p>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="onb-name">Full Name</Label>
          <Input
            id="onb-name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Full legal name"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="onb-email">Registered Email</Label>
          <Input id="onb-email" value={email} disabled />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="onb-contact">Contact Phone / Information</Label>
        <Input
          id="onb-contact"
          required
          value={contactInformation}
          onChange={(e) => setContactInformation(e.target.value)}
          placeholder="+91 98XXXXXXXX"
        />
      </div>

      {role === "ADVOCATE" ? (
        <div className="space-y-4 pt-2 border-t border-line">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="onb-bar">Bar Council Registration Number</Label>
              <Input
                id="onb-bar"
                required
                value={barCouncilNumber}
                onChange={(e) => setBarCouncilNumber(e.target.value)}
                placeholder="e.g. MAH/1428/2018"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="onb-exp">Years of Experience</Label>
              <Input
                id="onb-exp"
                type="number"
                min={0}
                max={70}
                required
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="onb-practice">Primary Practice Area</Label>
            <Input
              id="onb-practice"
              required
              value={practiceArea}
              onChange={(e) => setPracticeArea(e.target.value)}
              placeholder="Civil Litigation, Property & Commercial Disputes"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="onb-office">Chambers / Office Address (Optional)</Label>
            <Textarea
              id="onb-office"
              rows={2}
              value={officeAddress}
              onChange={(e) => setOfficeAddress(e.target.value)}
              placeholder="Chambers address, city"
            />
          </div>

          <div className="p-3 rounded-[10px] border border-amber-300 bg-amber-50 text-xs text-amber-950 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              New advocate accounts start in <strong>Pending Approval</strong>{" "}
              status until verified by a Legal360 administrator.
            </span>
          </div>
        </div>
      ) : (
        <div className="space-y-4 pt-2 border-t border-line">
          <div className="space-y-1.5">
            <Label htmlFor="onb-address">Residential / Correspondence Address (Optional)</Label>
            <Textarea
              id="onb-address"
              rows={2}
              value={clientAddress}
              onChange={(e) => setClientAddress(e.target.value)}
              placeholder="Address"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="onb-invite">
              Invitation Token (Optional — if invited by your advocate)
            </Label>
            <Input
              id="onb-invite"
              value={invitationToken}
              onChange={(e) => setInvitationToken(e.target.value)}
              placeholder="Paste single-use invitation token if provided"
            />
          </div>
        </div>
      )}

      {formError && (
        <div
          role="alert"
          className="rounded-[10px] border border-coral/40 bg-coral-tint/60 px-4 py-3 text-xs sm:text-sm text-coral-ink font-medium"
        >
          {formError}
        </div>
      )}

      <Button
        type="submit"
        variant="primary"
        size="lg"
        className="w-full"
        disabled={submitting}
      >
        {submitting
          ? "Saving Registration..."
          : role === "ADVOCATE"
            ? "Submit Advocate Application"
            : "Complete Client Setup"}
      </Button>
    </form>
  );
}
