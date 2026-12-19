
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type ReplyClassification =
  | "UNCLASSIFIED"
  | "INTERESTED"
  | "NOT_INTERESTED"
  | "REQUEST_INFORMATION"
  | "MEETING_REQUEST"
  | "REFERRAL"
  | "OUT_OF_OFFICE"
  | "UNSUBSCRIBE"
  | "OTHER";

type CampaignReply = {
  id: string;
  senderEmail: string;
  recipientEmail: string;
  subject: string | null;
  textBody: string;
  classification: ReplyClassification;
  classificationConfidence: number | null;
  classificationReason: string | null;
  aiSummary: string | null;
  receivedAt: string;
  campaignRecipient?: {
    id: string;
    businessName: string;
    emailAddress: string;
    campaign?: {
      id: string;
      name: string;
      service: string;
    };
  } | null;
};

type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

type RepliesResponse = {
  success: boolean;
  replies: CampaignReply[];
  pagination: Pagination;
  message?: string;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");

const classifications: ReplyClassification[] = [
  "UNCLASSIFIED",
  "INTERESTED",
  "NOT_INTERESTED",
  "REQUEST_INFORMATION",
  "MEETING_REQUEST",
  "REFERRAL",
  "OUT_OF_OFFICE",
  "UNSUBSCRIBE",
  "OTHER",
];

const editableClassifications = classifications.filter(
  (item) => item !== "UNCLASSIFIED"
);

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100";

function getApiBase() {
  if (!API_URL) return "";
  return `${API_URL}${API_URL.endsWith("/api") ? "" : "/api"}`;
}

function formatClassification(value: string) {
  return value.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (char) =>
    char.toUpperCase()
  );
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Unknown date";

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function classificationStyle(classification: string) {
  switch (classification) {
    case "INTERESTED":
    case "MEETING_REQUEST":
      return "bg-emerald-50 text-emerald-700 border-emerald-100";

    case "NOT_INTERESTED":
    case "UNSUBSCRIBE":
      return "bg-red-50 text-red-700 border-red-100";

    case "REQUEST_INFORMATION":
    case "REFERRAL":
      return "bg-blue-50 text-blue-700 border-blue-100";

    case "OUT_OF_OFFICE":
      return "bg-amber-50 text-amber-700 border-amber-100";

    default:
      return "bg-slate-100 text-slate-600 border-slate-200";
  }
}

export default function RepliesPage() {
  const [replies, setReplies] = useState<CampaignReply[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });

  const [classificationFilter, setClassificationFilter] =
    useState("ALL");
  const [campaignIdFilter, setCampaignIdFilter] = useState("");

  const [selectedReplyId, setSelectedReplyId] = useState<string | null>(
    null
  );

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [manualClassification, setManualClassification] =
    useState<ReplyClassification>("INTERESTED");
  const [manualReason, setManualReason] = useState("");

  const selectedReply = useMemo(
    () => replies.find((reply) => reply.id === selectedReplyId) ?? null,
    [replies, selectedReplyId]
  );

  const fetchReplies = useCallback(
    async (page = 1) => {
      if (!API_URL) {
        setError(
          "The backend URL is missing. Configure NEXT_PUBLIC_API_URL."
        );
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(pagination.limit),
        });

        if (classificationFilter !== "ALL") {
          params.set("classification", classificationFilter);
        }

        if (campaignIdFilter.trim()) {
          params.set("campaignId", campaignIdFilter.trim());
        }

        const response = await fetch(
          `${getApiBase()}/campaigns/replies?${params.toString()}`,
          {
            method: "GET",
            cache: "no-store",
          }
        );

        const data = (await response.json()) as RepliesResponse;

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || `Unable to retrieve replies (${response.status}).`
          );
        }

        setReplies(Array.isArray(data.replies) ? data.replies : []);
        setPagination(
          data.pagination ?? {
            page,
            limit: 20,
            total: 0,
            totalPages: 0,
          }
        );

        setSelectedReplyId((current) => {
          if (current && data.replies.some((reply) => reply.id === current)) {
            return current;
          }

          return data.replies[0]?.id ?? null;
        });
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load campaign replies."
        );
      } finally {
        setLoading(false);
      }
    },
    [classificationFilter, campaignIdFilter, pagination.limit]
  );

  useEffect(() => {
    void fetchReplies(1);
  }, [fetchReplies]);

  async function handleAIReclassification() {
    if (!selectedReply) return;

    setActionLoading(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `${getApiBase()}/campaigns/replies/${encodeURIComponent(
          selectedReply.id
        )}/reclassify`,
        {
          method: "POST",
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "AI reclassification failed.");
      }

      setNotice("AI classification completed successfully.");
      await fetchReplies(pagination.page);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to reclassify reply."
      );
    } finally {
      setActionLoading(false);
    }
  }

  async function handleManualClassification() {
    if (!selectedReply) return;

    if (!manualReason.trim()) {
      setError("Enter a reason for the manual classification.");
      return;
    }

    setActionLoading(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `${getApiBase()}/campaigns/replies/${encodeURIComponent(
          selectedReply.id
        )}/classification`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            classification: manualClassification,
            reason: manualReason.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Manual classification failed.");
      }

      setNotice("Reply classification updated successfully.");
      setManualReason("");
      await fetchReplies(pagination.page);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update reply classification."
      );
    } finally {
      setActionLoading(false);
    }
  }

  const interestedCount = replies.filter(
    (reply) =>
      reply.classification === "INTERESTED" ||
      reply.classification === "MEETING_REQUEST"
  ).length;

  const unclassifiedCount = replies.filter(
    (reply) => reply.classification === "UNCLASSIFIED"
  ).length;

  return (
    <main className="min-h-screen bg-[#f5f8ff] text-slate-900">
      <div className="flex min-h-screen">
        <aside className="hidden w-[258px] shrink-0 flex-col bg-[#102c62] text-white lg:flex">
          <a
            href="/"
            className="flex h-[82px] items-center gap-3 border-b border-white/10 px-7"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-xl font-black text-[#1555bd]">
              L
            </div>
            <div>
              <div className="text-xl font-bold tracking-tight">
                LeadForge
              </div>
              <div className="mt-0.5 text-[10px] font-semibold uppercase tracking-[2px] text-blue-200/70">
                Business intelligence
              </div>
            </div>
          </a>

          <div className="px-4 py-8">
            <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[2px] text-blue-200/50">
              Workspace
            </p>

            <a
              href="/"
              className="mb-2 flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm text-blue-100/70 transition hover:bg-white/10 hover:text-white"
            >
              <span>⌂</span>
              Overview
            </a>

            <a
              href="/physical"
              className="mb-2 flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm text-blue-100/70 transition hover:bg-white/10 hover:text-white"
            >
              <span>⌖</span>
              Physical Discovery
            </a>

            <a
              href="/online"
              className="mb-2 flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm text-blue-100/70 transition hover:bg-white/10 hover:text-white"
            >
              <span>◎</span>
              Online Discovery
            </a>

            <p className="mb-4 mt-10 px-3 text-[10px] font-bold uppercase tracking-[2px] text-blue-200/50">
              Outreach
            </p>

            <a
              href="/campaigns/replies"
              className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/15 px-4 py-3.5 text-sm font-semibold text-white"
            >
              <span>✉</span>
              Reply Inbox
              <span className="ml-auto rounded-full bg-white/15 px-2 py-0.5 text-[9px]">
                Live
              </span>
            </a>
          </div>

          <div className="mt-auto border-t border-white/10 p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-400/20 text-sm font-bold">
                LF
              </div>
              <div>
                <div className="text-sm font-semibold">
                  LeadForge Workspace
                </div>
                <div className="mt-0.5 text-xs text-blue-200/60">
                  Lead intelligence
                </div>
              </div>
            </div>
            <div className="mt-5 flex items-center gap-2 text-xs text-blue-100/75">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Connected workspace
            </div>
          </div>
        </aside>

        <section className="min-w-0 flex-1">
          <header className="flex min-h-[82px] items-center justify-between border-b border-slate-200 bg-white px-5 sm:px-8">
            <div>
              <div className="text-sm font-bold text-slate-900">
                Campaign Reply Inbox
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Review incoming replies and manage AI classification.
              </div>
            </div>

            <button
              type="button"
              onClick={() => void fetchReplies(pagination.page)}
              disabled={loading}
              className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100 disabled:opacity-50"
            >
              {loading ? "Refreshing..." : "Refresh inbox"}
            </button>
          </header>

          <div className="mx-auto max-w-[1600px] px-5 py-8 sm:px-8 lg:px-10">
            <div className="mb-8">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-[1.5px] text-blue-700">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                Outreach intelligence
              </div>

              <h1 className="mt-5 text-3xl font-bold tracking-tight text-[#102c62] sm:text-[38px]">
                Understand every response.
              </h1>

              <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-500">
                Review prospect responses, understand their intent and correct
                AI classifications when necessary.
              </p>
            </div>

            <div className="mb-7 grid gap-4 sm:grid-cols-3">
              <StatCard
                label="Replies in current view"
                value={replies.length}
                detail={`${pagination.total} total matching replies`}
              />
              <StatCard
                label="Interested / meetings"
                value={interestedCount}
                detail="In the current page"
              />
              <StatCard
                label="Unclassified"
                value={unclassifiedCount}
                detail="In the current page"
              />
            </div>

            {error && (
              <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {error}
              </div>
            )}

            {notice && (
              <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
                {notice}
              </div>
            )}

            <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-5">
              <div className="grid gap-4 md:grid-cols-3">
                <label>
                  <span className="mb-2 block text-xs font-bold text-slate-600">
                    Classification
                  </span>
                  <select
                    value={classificationFilter}
                    onChange={(event) => {
                      setClassificationFilter(event.target.value);
                      setPagination((current) => ({
                        ...current,
                        page: 1,
                      }));
                    }}
                    className={inputClass}
                  >
                    <option value="ALL">All classifications</option>
                    {classifications.map((classification) => (
                      <option key={classification} value={classification}>
                        {formatClassification(classification)}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  <span className="mb-2 block text-xs font-bold text-slate-600">
                    Campaign ID
                  </span>
                  <input
                    value={campaignIdFilter}
                    onChange={(event) =>
                      setCampaignIdFilter(event.target.value)
                    }
                    placeholder="Filter by campaign ID"
                    className={inputClass}
                  />
                </label>

                <div className="flex items-end gap-2">
                  <button
                    type="button"
                    onClick={() => void fetchReplies(1)}
                    disabled={loading}
                    className="min-h-[46px] flex-1 rounded-xl bg-[#1555bd] px-5 text-sm font-bold text-white transition hover:bg-[#10479f] disabled:opacity-50"
                  >
                    Apply filters
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setClassificationFilter("ALL");
                      setCampaignIdFilter("");
                    }}
                    className="min-h-[46px] rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-600 hover:bg-slate-50"
                  >
                    Reset
                  </button>
                </div>
              </div>
            </div>

            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(380px,0.85fr)]">
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      Incoming replies
                    </h2>
                    <p className="mt-1 text-xs text-slate-400">
                      Select a reply to inspect its details.
                    </p>
                  </div>
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                    {pagination.total} replies
                  </span>
                </div>

                {loading ? (
                  <div className="px-6 py-20 text-center">
                    <div className="mx-auto h-9 w-9 animate-spin rounded-full border-[3px] border-blue-100 border-t-blue-600" />
                    <p className="mt-4 text-sm font-semibold text-slate-600">
                      Loading replies...
                    </p>
                  </div>
                ) : replies.length === 0 ? (
                  <div className="px-6 py-20 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-2xl text-blue-600">
                      ✉
                    </div>
                    <h3 className="mt-5 text-sm font-bold text-slate-800">
                      No replies found
                    </h3>
                    <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-slate-400">
                      Incoming campaign replies will appear here after they
                      have been received and recorded by the backend.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {replies.map((reply) => (
                      <button
                        type="button"
                        key={reply.id}
                        onClick={() => {
                          setSelectedReplyId(reply.id);
                          setManualClassification(
                            reply.classification === "UNCLASSIFIED"
                              ? "INTERESTED"
                              : reply.classification
                          );
                          setManualReason("");
                          setError("");
                          setNotice("");
                        }}
                        className={`block w-full px-5 py-5 text-left transition hover:bg-blue-50/60 ${
                          selectedReplyId === reply.id
                            ? "border-l-4 border-blue-600 bg-blue-50/70"
                            : "border-l-4 border-transparent"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="truncate text-sm font-bold text-slate-800">
                              {reply.campaignRecipient?.businessName ||
                                reply.senderEmail}
                            </div>
                            <div className="mt-1 truncate text-xs text-slate-500">
                              {reply.senderEmail}
                            </div>
                          </div>

                          <span
                            className={`shrink-0 rounded-full border px-2.5 py-1 text-[9px] font-bold ${classificationStyle(
                              reply.classification
                            )}`}
                          >
                            {formatClassification(reply.classification)}
                          </span>
                        </div>

                        <div className="mt-3 truncate text-xs font-semibold text-slate-700">
                          {reply.subject || "(No subject)"}
                        </div>

                        <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-400">
                          {reply.aiSummary || reply.textBody}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
                          <span>
                            {reply.campaignRecipient?.campaign?.name ||
                              "Campaign reply"}
                          </span>
                          <span>{formatDate(reply.receivedAt)}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/60 px-5 py-4">
                  <span className="text-xs text-slate-500">
                    Page {pagination.page} of{" "}
                    {Math.max(1, pagination.totalPages)}
                  </span>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={loading || pagination.page <= 1}
                      onClick={() =>
                        void fetchReplies(pagination.page - 1)
                      }
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={
                        loading ||
                        pagination.page >= pagination.totalPages
                      }
                      onClick={() =>
                        void fetchReplies(pagination.page + 1)
                      }
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </section>

              <section className="min-w-0">
                {!selectedReply ? (
                  <div className="flex min-h-[420px] items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center">
                    <div>
                      <div className="text-3xl text-slate-300">✉</div>
                      <h3 className="mt-4 text-sm font-bold text-slate-700">
                        Select a reply
                      </h3>
                      <p className="mt-2 text-xs text-slate-400">
                        Reply details and classification controls will appear
                        here.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-5">
                    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                      <div className="border-b border-slate-100 px-6 py-5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <h2 className="text-sm font-bold text-slate-900">
                            Reply details
                          </h2>
                          <span
                            className={`rounded-full border px-3 py-1.5 text-[10px] font-bold ${classificationStyle(
                              selectedReply.classification
                            )}`}
                          >
                            {formatClassification(
                              selectedReply.classification
                            )}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-5 p-6">
                        <Detail label="Business">
                          {selectedReply.campaignRecipient?.businessName ||
                            "Unknown business"}
                        </Detail>

                        <Detail label="Sender">
                          {selectedReply.senderEmail}
                        </Detail>

                        <Detail label="Recipient">
                          {selectedReply.recipientEmail}
                        </Detail>

                        <Detail label="Campaign">
                          {selectedReply.campaignRecipient?.campaign?.name ||
                            "Not linked to a campaign"}
                        </Detail>

                        <Detail label="Subject">
                          {selectedReply.subject || "(No subject)"}
                        </Detail>

                        <Detail label="Received">
                          {formatDate(selectedReply.receivedAt)}
                        </Detail>

                        <div className="border-t border-slate-100 pt-5">
                          <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Original message
                          </div>
                          <div className="max-h-[300px] overflow-y-auto whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-4 text-xs leading-6 text-slate-700">
                            {selectedReply.textBody}
                          </div>
                        </div>

                        <div className="border-t border-slate-100 pt-5">
                          <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            AI summary
                          </div>
                          <p className="text-sm leading-6 text-slate-700">
                            {selectedReply.aiSummary ||
                              "No AI summary is available yet."}
                          </p>
                        </div>

                        <div>
                          <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Classification reason
                          </div>
                          <p className="text-xs leading-6 text-slate-600">
                            {selectedReply.classificationReason ||
                              "No classification reason recorded."}
                          </p>
                        </div>

                        <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
                            Classification confidence
                          </div>
                          <div className="mt-2 text-2xl font-bold text-[#102c62]">
                            {selectedReply.classificationConfidence === null
                              ? "—"
                              : `${Math.round(
                                  selectedReply.classificationConfidence * 100
                                )}%`}
                          </div>
                          <div className="mt-1 text-[10px] text-blue-600/70">
                            AI-reported confidence; manual overrides are
                            recorded as 100%.
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                      <h3 className="text-sm font-bold text-slate-900">
                        AI reclassification
                      </h3>
                      <p className="mt-2 text-xs leading-5 text-slate-500">
                        Ask the AI to analyze this reply again and update its
                        classification and summary.
                      </p>

                      <button
                        type="button"
                        onClick={() => void handleAIReclassification()}
                        disabled={actionLoading}
                        className="mt-5 min-h-[45px] w-full rounded-xl bg-[#1555bd] px-5 text-sm font-bold text-white transition hover:bg-[#10479f] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {actionLoading
                          ? "Processing..."
                          : "Reclassify with AI"}
                      </button>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                      <h3 className="text-sm font-bold text-slate-900">
                        Manual classification
                      </h3>
                      <p className="mt-2 text-xs leading-5 text-slate-500">
                        Override the AI classification when your review
                        indicates a different intent.
                      </p>

                      <label className="mt-5 block">
                        <span className="mb-2 block text-xs font-bold text-slate-600">
                          Classification
                        </span>
                        <select
                          value={manualClassification}
                          onChange={(event) =>
                            setManualClassification(
                              event.target.value as ReplyClassification
                            )
                          }
                          className={inputClass}
                        >
                          {editableClassifications.map((item) => (
                            <option key={item} value={item}>
                              {formatClassification(item)}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="mt-4 block">
                        <span className="mb-2 block text-xs font-bold text-slate-600">
                          Reason for override
                        </span>
                        <textarea
                          value={manualReason}
                          onChange={(event) =>
                            setManualReason(event.target.value)
                          }
                          rows={3}
                          maxLength={500}
                          placeholder="Explain why this classification is more accurate..."
                          className={inputClass}
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => void handleManualClassification()}
                        disabled={actionLoading || !manualReason.trim()}
                        className="mt-4 min-h-[45px] w-full rounded-xl border border-blue-200 bg-blue-50 px-5 text-sm font-bold text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {actionLoading
                          ? "Saving..."
                          : "Save manual classification"}
                      </button>
                    </div>
                  </div>
                )}
              </section>
            </div>

            <footer className="py-8 text-center text-[10px] text-slate-400">
              LeadForge — Discover smarter. Build stronger pipelines.
            </footer>
          </div>
        </section>
      </div>
    </main>
  );
}

function StatCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: number;
  detail: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="text-xs font-semibold text-slate-500">{label}</div>
      <div className="mt-4 text-3xl font-bold tracking-tight text-[#102c62]">
        {value.toLocaleString()}
      </div>
      <div className="mt-2 text-[11px] text-slate-400">{detail}</div>
    </div>
  );
}

function Detail({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
        {label}
      </div>
      <div className="break-words text-xs font-medium text-slate-700">
        {children}
      </div>
    </div>
  );
}
