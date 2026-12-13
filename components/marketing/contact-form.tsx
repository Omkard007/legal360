"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { CheckCircle2, Send } from "lucide-react";
import { contactFormSchema } from "@/lib/validation/tracking";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

type ContactFormInput = z.input<typeof contactFormSchema>;
type ContactFormOutput = z.output<typeof contactFormSchema>;

export function ContactForm() {
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormInput, unknown, ContactFormOutput>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      roleInterest: "ADVOCATE",
    },
  });

  async function onSubmit(values: ContactFormOutput) {
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error?.message ?? "Failed to submit inquiry");
      }
      setSubmitted(true);
      reset();
      toast.success("Your message has been submitted.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Submission failed.");
    }
  }

  if (submitted) {
    return (
      <div className="rounded-[16px] border border-emerald-300 bg-emerald-50 p-8 text-center space-y-3">
        <CheckCircle2 className="w-8 h-8 text-emerald-700 mx-auto" />
        <h3 className="text-lg font-bold text-ink">Inquiry Received</h3>
        <p className="text-sm text-ink-soft">
          Thank you for reaching out to Legal360. Your inquiry has been
          recorded.
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => setSubmitted(false)}
        >
          Send another message
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="rounded-[18px] border border-line bg-card p-6 sm:p-8 shadow-window space-y-5"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="contact-name">Full Name</Label>
          <Input
            id="contact-name"
            placeholder="Adv. Aarav Sharma"
            {...register("name")}
          />
          {errors.name && (
            <p className="text-xs text-coral-ink">{errors.name.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="contact-email">Email Address</Label>
          <Input
            id="contact-email"
            type="email"
            placeholder="name@chambers.example"
            {...register("email")}
          />
          {errors.email && (
            <p className="text-xs text-coral-ink">{errors.email.message}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="contact-org">Practice / Organization (Optional)</Label>
          <Input
            id="contact-org"
            placeholder="Chambers or Law Firm"
            {...register("organization")}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="contact-role">Inquiry Type</Label>
          <select
            id="contact-role"
            {...register("roleInterest")}
            className="flex h-10 w-full rounded-[10px] border border-line bg-white px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-coral"
          >
            <option value="ADVOCATE">Advocate Workspace</option>
            <option value="LAW_FIRM">Legal Practice Onboarding</option>
            <option value="CLIENT">Client Access Question</option>
            <option value="GENERAL">General Inquiry</option>
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="contact-message">Message</Label>
        <Textarea
          id="contact-message"
          rows={5}
          placeholder="Describe your workflow requirements or question..."
          {...register("message")}
        />
        {errors.message && (
          <p className="text-xs text-coral-ink">{errors.message.message}</p>
        )}
      </div>

      <Button type="submit" variant="primary" size="lg" disabled={isSubmitting}>
        <Send className="w-4 h-4" />
        <span>{isSubmitting ? "Submitting..." : "Send Inquiry"}</span>
      </Button>
    </form>
  );
}
