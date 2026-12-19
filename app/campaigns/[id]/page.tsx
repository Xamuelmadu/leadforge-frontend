"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");

function getApiBase() {
  if (!API_URL) return "";
  return `${API_URL}${API_URL.endsWith("/api") ? "" : "/api"}`;
}

type Recipient = {
  id: string;
  businessId: string;
  emailId: string | null;
  emailAddress: string;
  businessName: string;
  website: string | null;
  status: string;
  subject: string | null;
  bodyText: string | null;
  bodyHtml: string | null;
  outreachAngle: string | null;
  approvedAt: string | null;
  sentAt: string | null;
  deliveredAt: string | null;
  bouncedAt: string | null;
  repliedAt: string | null;
  errorMessage: string | null;
  metadata: {
    commercialRelevanceScore?: number;
    serviceFitScore?: number;
    audienceSegment?: string;
    confidence?: number;
  } | null;
  createdAt: string;
  updatedAt: string;
};

type Campaign = {
  id: string;
  name: string;
  description: string | null;
  service: string;
  status: string;
  targetSegment: string | null;
  minLeadScore: number;
  totalRecipients: number;
  totalSent: number;
  totalDelivered: number;
  totalBounced: number;
  totalReplied: number;
  createdAt: string;
  updatedAt: string;
  recipients: Recipient[];
};

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  campaign?: T;
};

const statusStyles: Record<string, string> = {
  SELECTED: "bg-slate-100 text-slate-700",
  DRAFTED: "bg-blue-100 text-blue-700",
  APPROVED: "bg-violet-100 text-violet-700",
  SENDING: "bg-amber-100 text-amber-700",
  SENT: "bg-indigo-100 text-indigo-700",
  DELIVERED: "bg-emerald-100 text-emerald-700",
  BOUNCED: "bg-red-100 text-red-700",
  REPLIED: "bg-cyan-100 text-cyan-800",
  FAILED: "bg-red-100 text-red-700",
  UNSUBSCRIBED: "bg-orange-100 text-orange-700",
  SKIPPED: "bg-slate-100 text-slate-500",
};

const serviceLabels: Record<string, string> = {
  BUSINESS_OS: "Business OS",
  AI_AUTOMATION: "AI Automation",
  WEBSITE_DEVELOPMENT: "Website Development",
  DIGITAL_MARKETING: "Digital Marketing",
};

function formatDate(value: string | null) {
  if (!value) return "—";

  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatStatus(status: string) {
  return status.replaceAll("_", " ");
}

function CampaignDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const campaignId = params.id;

  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [editingRecipient, setEditingRecipient] = useState<string | null>(
    null
  );
  const [editSubject, setEditSubject] = useState("");
  const [editBody, setEditBody] = useState("");

  const apiRequest = useCallback(
    async <T,>(path: string, options?: RequestInit): Promise<T> => {
      if (!API_URL) {
        throw new Error("NEXT_PUBLIC_API_URL is not configured.");
      }

      const response = await fetch(`${getApiBase()}${path}`, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          ...options?.headers,
        },
      });

      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(data.message || "The request failed.");
      }

      return data as T;
    },
    []
  );

  const loadCampaign = useCallback(async () => {
    if (!campaignId) return;

    setLoading(true);
    setError("");

    try {
      const data = await apiRequest<ApiResponse<Campaign>>(
        `/campaigns/${campaignId}`
      );

      if (!data.campaign) {
        throw new Error("Campaign information was not returned.");
      }

      setCampaign(data.campaign);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load campaign."
      );
    } finally {
      setLoading(false);
    }
  }, [apiRequest, campaignId]);

  useEffect(() => {
    void loadCampaign();
  }, [loadCampaign]);

  async function runAction(
    key: string,
    action: () => Promise<void>,
    successMessage: string
  ) {
    setActionLoading(key);
    setError("");
    setNotice("");

    try {
      await action();
      setNotice(successMessage);
      await loadCampaign();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "The action could not be completed."
      );
    } finally {
      setActionLoading("");
    }
  }

  async function generateDrafts() {
    await runAction(
      "generate",
      async () => {
        await apiRequest(
          `/campaigns/${campaignId}/generate-drafts`,
          {
            method: "POST",
          }
        );
      },
      "Draft generation completed. Refreshing campaign information."
    );
  }

  function startEditing(recipient: Recipient) {
    setEditingRecipient(recipient.id);
    setEditSubject(recipient.subject || "");
    setEditBody(recipient.bodyText || "");
    setError("");
    setNotice("");
  }

  function cancelEditing() {
    setEditingRecipient(null);
    setEditSubject("");
    setEditBody("");
  }

  async function saveDraft(recipientId: string) {
    await runAction(
      `save-${recipientId}`,
      async () => {
        await apiRequest(
          `/campaigns/${campaignId}/recipients/${recipientId}/draft`,
          {
            method: "PATCH",
            body: JSON.stringify({
              subject: editSubject,
              bodyText: editBody,
            }),
          }
        );

        cancelEditing();
      },
      "Email draft saved successfully."
    );
  }

  async function approveRecipient(recipientId: string) {
    const confirmed = window.confirm(
      "Approve this email draft? It will become eligible for manual sending."
    );

    if (!confirmed) return;

    await runAction(
      `approve-${recipientId}`,
      async () => {
        await apiRequest(
          `/campaigns/${campaignId}/recipients/${recipientId}/approve`,
          {
            method: "POST",
          }
        );
      },
      "Email approved successfully."
    );
  }

  async function sendRecipient(recipient: Recipient) {
    const confirmed = window.confirm(
      `Send this email to ${recipient.emailAddress}?\n\nThis will send a real email.`
    );

    if (!confirmed) return;

    await runAction(
      `send-${recipient.id}`,
      async () => {
        await apiRequest(
          `/campaigns/${campaignId}/recipients/${recipient.id}/send`,
          {
            method: "POST",
          }
        );
      },
      `Email sent to ${recipient.emailAddress}.`
    );
  }

  const recipients = campaign?.recipients || [];

  const draftedCount = recipients.filter(
    (item) => item.status === "DRAFTED"
  ).length;

  const approvedCount = recipients.filter(
    (item) => item.status === "APPROVED"
  ).length;

  const pendingCount = recipients.filter(
    (item) => item.status === "SELECTED"
  ).length;

  const sentCount = recipients.filter((item) =>
    ["SENT", "DELIVERED", "REPLIED", "BOUNCED"].includes(item.status)
  ).length;

  if (loading && !campaign) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f7fb]">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-blue-200 border-t-blue-700" />
          <p className="mt-4 text-sm text-slate-500">
            Loading campaign...
          </p>
        </div>
      </div>
    );
  }

  if (error && !campaign) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f7fb] p-6">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h2 className="text-xl font-bold text-slate-900">
            Unable to load campaign
          </h2>
          <p className="mt-3 text-sm text-red-600">{error}</p>

          <div className="mt-6 flex justify-center gap-3">
            <button
              onClick={() => void loadCampaign()}
              className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white"
            >
              Try again
            </button>

            <button
              onClick={() => router.push("/campaigns")}
              className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600"
            >
              Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!campaign) return null;

  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-900">
      <div className="flex min-h-screen">
        {/* Sidebar */}
        <aside className="hidden w-[250px] shrink-0 flex-col bg-[#102c62] px-5 py-7 text-white lg:flex">
          <div className="mb-12">
            <h1 className="text-2xl font-bold tracking-tight">
              LeadForge
            </h1>
            <p className="mt-1 text-xs text-blue-200">
              Lead intelligence workspace
            </p>
          </div>

          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-blue-300">
            Workspace
          </p>

          <nav className="space-y-2">
            <a
              href="/"
              className="block rounded-lg px-3 py-3 text-sm text-blue-100 hover:bg-white/10"
            >
              Overview
            </a>

            <a
              href="/physical"
              className="block rounded-lg px-3 py-3 text-sm text-blue-100 hover:bg-white/10"
            >
              Physical Discovery
            </a>

            <a
              href="/online"
              className="block rounded-lg px-3 py-3 text-sm text-blue-100 hover:bg-white/10"
            >
              Online Discovery
            </a>

            <a
              href="/campaigns"
              className="block rounded-lg bg-white/15 px-3 py-3 text-sm font-semibold text-white"
            >
              Campaigns
            </a>

            <a
              href="/campaigns/replies"
              className="block rounded-lg px-3 py-3 text-sm text-blue-100 hover:bg-white/10"
            >
              Reply Inbox
            </a>

            <a
  href="/campaigns/analytics"
  className="block rounded-lg px-3 py-3 text-sm text-blue-100 hover:bg-white/10"
>
  Campaign Analytics
</a>
          </nav>

          <div className="mt-auto rounded-xl border border-white/10 bg-white/5 p-4">
            <p className="text-xs font-semibold text-white">
              Outreach control
            </p>
            <p className="mt-2 text-xs leading-5 text-blue-200">
              Every email requires manual review and approval before sending.
            </p>
          </div>
        </aside>

        {/* Main content */}
        <main className="min-w-0 flex-1 px-5 py-7 sm:px-8 lg:px-10">
          <div className="mx-auto max-w-7xl">
            {/* Header */}
            <div className="mb-7">
              <a
                href="/campaigns"
                className="text-sm font-medium text-blue-700 hover:underline"
              >
                ← Back to campaigns
              </a>

              <div className="mt-6 flex flex-col justify-between gap-5 xl:flex-row xl:items-start">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                      {serviceLabels[campaign.service] || campaign.service}
                    </span>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        statusStyles[campaign.status] ||
                        "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {formatStatus(campaign.status)}
                    </span>
                  </div>

                  <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
                    {campaign.name}
                  </h2>

                  <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                    {campaign.description || "No campaign description provided."}
                  </p>

                  <p className="mt-3 text-xs text-slate-400">
                    Created {formatDate(campaign.createdAt)} · Minimum lead
                    score: {campaign.minLeadScore}/100
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() => void loadCampaign()}
                    disabled={loading}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                  >
                    ↻ Refresh
                  </button>

                  <button
                    onClick={() => void generateDrafts()}
                    disabled={
                      !!actionLoading ||
                      recipients.length === 0 ||
                      pendingCount === 0
                    }
                    className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {actionLoading === "generate"
                      ? "Generating drafts..."
                      : "Generate AI drafts"}
                  </button>
                </div>
              </div>
            </div>

            {/* Notifications */}
            {error && (
              <div
                role="alert"
                className="mb-5 flex items-start justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                <span>{error}</span>
                <button
                  onClick={() => setError("")}
                  className="font-bold"
                >
                  ×
                </button>
              </div>
            )}

            {notice && (
              <div className="mb-5 flex items-start justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                <span>{notice}</span>
                <button
                  onClick={() => setNotice("")}
                  className="font-bold"
                >
                  ×
                </button>
              </div>
            )}

            {/* Statistics */}
            <div className="mb-8 grid grid-cols-2 gap-4 xl:grid-cols-5">
              {[
                {
                  label: "Total recipients",
                  value: recipients.length,
                  color: "text-slate-900",
                },
                {
                  label: "Awaiting drafts",
                  value: pendingCount,
                  color: "text-slate-600",
                },
                {
                  label: "Drafted",
                  value: draftedCount,
                  color: "text-blue-700",
                },
                {
                  label: "Approved",
                  value: approvedCount,
                  color: "text-violet-700",
                },
                {
                  label: "Sent / delivered / replied",
                  value: sentCount,
                  color: "text-emerald-700",
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <p className="text-xs font-medium text-slate-500">
                    {stat.label}
                  </p>
                  <p className={`mt-3 text-3xl font-bold ${stat.color}`}>
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Workflow */}
            <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-base font-bold text-slate-900">
                Campaign workflow
              </h3>

              <div className="mt-5 grid gap-4 md:grid-cols-4">
                {[
                  {
                    number: "01",
                    title: "Select prospects",
                    description:
                      "Qualified leads have been selected for this campaign.",
                  },
                  {
                    number: "02",
                    title: "Generate drafts",
                    description:
                      "AI prepares personalized outreach emails for review.",
                  },
                  {
                    number: "03",
                    title: "Review and approve",
                    description:
                      "Edit each draft and manually approve the email.",
                  },
                  {
                    number: "04",
                    title: "Send emails",
                    description:
                      "Manually send approved emails and track the results.",
                  },
                ].map((step) => (
                  <div
                    key={step.number}
                    className="rounded-xl bg-slate-50 p-4"
                  >
                    <span className="text-xs font-bold text-blue-700">
                      STEP {step.number}
                    </span>
                    <h4 className="mt-2 text-sm font-bold text-slate-900">
                      {step.title}
                    </h4>
                    <p className="mt-2 text-xs leading-5 text-slate-500">
                      {step.description}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Recipients */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-col justify-between gap-3 border-b border-slate-200 px-6 py-5 sm:flex-row sm:items-center">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Campaign recipients
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Review prospects and manage individual outreach emails.
                  </p>
                </div>

                <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600">
                  {recipients.length} recipients
                </span>
              </div>

              {recipients.length === 0 ? (
                <div className="px-6 py-16 text-center">
                  <h4 className="text-base font-bold text-slate-900">
                    No recipients selected
                  </h4>
                  <p className="mt-2 text-sm text-slate-500">
                    This campaign currently has no qualified prospects.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {recipients.map((recipient) => {
                    const isEditing =
                      editingRecipient === recipient.id;

                    return (
                      <article
                        key={recipient.id}
                        className="p-6"
                      >
                        {/* Recipient heading */}
                        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-3">
                              <h4 className="text-base font-bold text-slate-900">
                                {recipient.businessName}
                              </h4>

                              <span
                                className={`rounded-full px-3 py-1 text-[10px] font-bold ${
                                  statusStyles[recipient.status] ||
                                  "bg-slate-100 text-slate-700"
                                }`}
                              >
                                {formatStatus(recipient.status)}
                              </span>
                            </div>

                            <p className="mt-2 break-all text-sm text-blue-700">
                              {recipient.emailAddress}
                            </p>

                            {recipient.website && (
                              <a
                                href={recipient.website}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-1 inline-block text-xs text-slate-400 hover:text-blue-700 hover:underline"
                              >
                                {recipient.website}
                              </a>
                            )}
                          </div>

                          <div className="flex flex-wrap gap-2">
                            {recipient.status === "DRAFTED" &&
                              !isEditing && (
                                <button
                                  onClick={() => startEditing(recipient)}
                                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                  Edit draft
                                </button>
                              )}

                            {recipient.status === "DRAFTED" && (
                              <button
                                onClick={() =>
                                  void approveRecipient(recipient.id)
                                }
                                disabled={!!actionLoading || isEditing}
                                className="rounded-lg bg-violet-700 px-3 py-2 text-xs font-semibold text-white hover:bg-violet-800 disabled:opacity-50"
                              >
                                {actionLoading ===
                                `approve-${recipient.id}`
                                  ? "Approving..."
                                  : "Approve"}
                              </button>
                            )}

                            {recipient.status === "APPROVED" && (
                              <button
                                onClick={() =>
                                  void sendRecipient(recipient)
                                }
                                disabled={!!actionLoading}
                                className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                              >
                                {actionLoading === `send-${recipient.id}`
                                  ? "Sending..."
                                  : "Send email"}
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Lead intelligence */}
                        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
                          <div className="rounded-lg bg-slate-50 p-3">
                            <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
                              Commercial score
                            </p>
                            <p className="mt-1 text-lg font-bold text-slate-800">
                              {recipient.metadata
                                ?.commercialRelevanceScore ?? "—"}
                            </p>
                          </div>

                          <div className="rounded-lg bg-slate-50 p-3">
                            <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
                              Service fit
                            </p>
                            <p className="mt-1 text-lg font-bold text-slate-800">
                              {recipient.metadata?.serviceFitScore ?? "—"}
                            </p>
                          </div>

                          <div className="rounded-lg bg-slate-50 p-3">
                            <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
                              AI confidence
                            </p>
                            <p className="mt-1 text-lg font-bold text-slate-800">
                              {recipient.metadata?.confidence != null
                                ? `${Math.round(
                                    recipient.metadata.confidence * 100
                                  )}%`
                                : "—"}
                            </p>
                          </div>

                          <div className="rounded-lg bg-slate-50 p-3">
                            <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
                              Audience segment
                            </p>
                            <p className="mt-1 truncate text-sm font-bold text-slate-800">
                              {recipient.metadata?.audienceSegment || "—"}
                            </p>
                          </div>
                        </div>

                        {/* Outreach angle */}
                        {recipient.outreachAngle && (
                          <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50/60 p-4">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-blue-700">
                              Outreach angle
                            </p>
                            <p className="mt-2 text-sm leading-6 text-slate-700">
                              {recipient.outreachAngle}
                            </p>
                          </div>
                        )}

                        {/* Draft editor */}
                        {isEditing ? (
                          <div className="mt-5 rounded-xl border border-blue-200 bg-blue-50/30 p-5">
                            <div className="mb-4">
                              <h5 className="text-sm font-bold text-slate-900">
                                Edit email draft
                              </h5>
                              <p className="mt-1 text-xs text-slate-500">
                                Review the content carefully before saving and
                                approving.
                              </p>
                            </div>

                            <div>
                              <label
                                htmlFor={`subject-${recipient.id}`}
                                className="mb-2 block text-xs font-semibold text-slate-700"
                              >
                                Email subject
                              </label>
                              <input
                                id={`subject-${recipient.id}`}
                                type="text"
                                maxLength={200}
                                value={editSubject}
                                onChange={(event) =>
                                  setEditSubject(event.target.value)
                                }
                                className="w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                              />
                            </div>

                            <div className="mt-4">
                              <label
                                htmlFor={`body-${recipient.id}`}
                                className="mb-2 block text-xs font-semibold text-slate-700"
                              >
                                Email body
                              </label>
                              <textarea
                                id={`body-${recipient.id}`}
                                rows={12}
                                value={editBody}
                                onChange={(event) =>
                                  setEditBody(event.target.value)
                                }
                                className="w-full resize-y rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm leading-6 text-slate-800 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                              />
                            </div>

                            <div className="mt-4 flex flex-wrap justify-end gap-3">
                              <button
                                onClick={cancelEditing}
                                type="button"
                                className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                              >
                                Cancel
                              </button>

                              <button
                                onClick={() =>
                                  void saveDraft(recipient.id)
                                }
                                type="button"
                                disabled={
                                  !!actionLoading ||
                                  !editSubject.trim() ||
                                  !editBody.trim()
                                }
                                className="rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                              >
                                {actionLoading === `save-${recipient.id}`
                                  ? "Saving..."
                                  : "Save draft"}
                              </button>
                            </div>
                          </div>
                        ) : recipient.subject || recipient.bodyText ? (
                          <div className="mt-5 rounded-xl border border-slate-200 bg-white p-5">
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                                Email draft
                              </p>

                              {recipient.approvedAt && (
                                <span className="text-[10px] text-violet-700">
                                  Approved {formatDate(recipient.approvedAt)}
                                </span>
                              )}
                            </div>

                            <p className="text-sm font-bold text-slate-900">
                              Subject: {recipient.subject || "No subject"}
                            </p>

                            <div className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                              {recipient.bodyText || "No email body available."}
                            </div>
                          </div>
                        ) : (
                          <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5">
                            <p className="text-sm font-medium text-slate-700">
                              Email draft not generated yet.
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              Generate AI drafts to prepare this prospect's
                              outreach email.
                            </p>
                          </div>
                        )}

                        {/* Activity */}
                        <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 border-t border-slate-100 pt-4 text-[11px] text-slate-400">
                          <span>
                            Added: {formatDate(recipient.createdAt)}
                          </span>

                          {recipient.sentAt && (
                            <span>
                              Sent: {formatDate(recipient.sentAt)}
                            </span>
                          )}

                          {recipient.deliveredAt && (
                            <span>
                              Delivered: {formatDate(recipient.deliveredAt)}
                            </span>
                          )}

                          {recipient.repliedAt && (
                            <span>
                              Replied: {formatDate(recipient.repliedAt)}
                            </span>
                          )}

                          {recipient.bouncedAt && (
                            <span>
                              Bounced: {formatDate(recipient.bouncedAt)}
                            </span>
                          )}
                        </div>

                        {recipient.errorMessage && (
                          <div className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
                            {recipient.errorMessage}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            <p className="mt-6 text-center text-xs leading-6 text-slate-400">
              LeadForge requires human review and approval before sending.
              Sending an approved email triggers a real outbound email.
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}


export default function CampaignDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f5f7fb] text-sm text-slate-500">
          Loading campaign...
        </div>
      }
    >
      <CampaignDetailContent />
    </Suspense>
  );
}
