
"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type CampaignService =
  | "BUSINESS_OS"
  | "AI_AUTOMATION"
  | "WEBSITE_DEVELOPMENT"
  | "DIGITAL_MARKETING";

type CampaignStatus =
  | "DRAFT"
  | "READY"
  | "ACTIVE"
  | "PAUSED"
  | "COMPLETED"
  | "CANCELLED";

type Campaign = {
  id: string;
  name: string;
  description: string | null;
  service: CampaignService;
  status: CampaignStatus;
  targetSegment: string | null;
  minLeadScore: number;
  totalRecipients: number;
  totalSent: number;
  totalDelivered: number;
  totalBounced: number;
  totalReplied: number;
  createdAt: string;
  updatedAt: string;
  _count?: {
    recipients: number;
  };
};

type CampaignsResponse = {
  success: boolean;
  count: number;
  campaigns: Campaign[];
  message?: string;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");

function getApiBase() {
  if (!API_URL) return "";
  return `${API_URL}${API_URL.endsWith("/api") ? "" : "/api"}`;
}

function formatService(service: CampaignService) {
  const labels: Record<CampaignService, string> = {
    BUSINESS_OS: "Business OS",
    AI_AUTOMATION: "AI Automation",
    WEBSITE_DEVELOPMENT: "Website Development",
    DIGITAL_MARKETING: "Digital Marketing",
  };

  return labels[service] ?? service;
}

function statusStyle(status: CampaignStatus) {
  const styles: Record<CampaignStatus, string> = {
    DRAFT: "border-slate-200 bg-slate-100 text-slate-600",
    READY: "border-blue-100 bg-blue-50 text-blue-700",
    ACTIVE: "border-emerald-100 bg-emerald-50 text-emerald-700",
    PAUSED: "border-amber-100 bg-amber-50 text-amber-700",
    COMPLETED: "border-purple-100 bg-purple-50 text-purple-700",
    CANCELLED: "border-red-100 bg-red-50 text-red-700",
  };

  return styles[status] ?? styles.DRAFT;
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Unknown date";

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
  }).format(date);
}

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const fetchCampaigns = useCallback(async () => {
    if (!API_URL) {
      setError("Backend URL is missing. Configure NEXT_PUBLIC_API_URL.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${getApiBase()}/campaigns`, {
        method: "GET",
        cache: "no-store",
      });

      const data = (await response.json()) as CampaignsResponse;

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || `Unable to retrieve campaigns (${response.status}).`
        );
      }

      setCampaigns(
        Array.isArray(data.campaigns) ? data.campaigns : []
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load campaigns."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchCampaigns();
  }, [fetchCampaigns]);

  const totals = campaigns.reduce(
    (result, campaign) => ({
      recipients: result.recipients + campaign.totalRecipients,
      sent: result.sent + campaign.totalSent,
      delivered: result.delivered + campaign.totalDelivered,
      bounced: result.bounced + campaign.totalBounced,
      replied: result.replied + campaign.totalReplied,
    }),
    {
      recipients: 0,
      sent: 0,
      delivered: 0,
      bounced: 0,
      replied: 0,
    }
  );

  const activeCampaigns = campaigns.filter(
    (campaign) => campaign.status === "ACTIVE"
  ).length;

  const readyCampaigns = campaigns.filter(
    (campaign) => campaign.status === "READY"
  ).length;

  return (
    <main className="min-h-screen bg-[#f5f8ff] text-slate-900">
      <div className="flex min-h-screen">
        {/* SIDEBAR */}
        <aside className="hidden w-[258px] shrink-0 flex-col bg-[#102c62] text-white lg:flex">
          <Link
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
          </Link>

          <div className="px-4 py-8">
            <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[2px] text-blue-200/50">
              Workspace
            </p>

            <SidebarLink href="/" label="Overview" icon="⌂" />
            <SidebarLink href="/physical" label="Physical Discovery" icon="⌖" />
            <SidebarLink href="/online" label="Online Discovery" icon="◎" />

            <p className="mb-4 mt-10 px-3 text-[10px] font-bold uppercase tracking-[2px] text-blue-200/50">
              Outreach
            </p>

            <SidebarLink
              href="/campaigns"
              label="Campaigns"
              icon="▣"
              active
            />

            <SidebarLink
              href="/campaigns/replies"
              label="Reply Inbox"
              icon="✉"
            />

            <SidebarLink
  href="/campaigns/analytics"
  label="Campaign Analytics"
  icon="▥"
/>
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

        {/* MAIN CONTENT */}
        <section className="min-w-0 flex-1">
          <header className="flex min-h-[82px] items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 sm:px-8">
            <div>
              <div className="text-sm font-bold text-slate-900">
                Campaign Management
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Manage outreach campaigns, recipients and performance.
              </div>
            </div>

            <Link
              href="/campaigns/new"
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#1555bd] px-4 text-xs font-bold text-white transition hover:bg-[#10479f] sm:px-5"
            >
              <span className="text-lg leading-none">+</span>
              New campaign
            </Link>
          </header>

          <div className="mx-auto max-w-[1500px] px-5 py-8 sm:px-8 lg:px-10">
            {/* INTRO */}
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-[1.5px] text-blue-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                  Outreach intelligence
                </div>

                <h1 className="mt-5 text-3xl font-bold tracking-tight text-[#102c62] sm:text-[38px]">
                  Campaigns
                </h1>

                <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-500">
                  Build targeted outreach campaigns, review personalized
                  messages and track how prospects respond.
                </p>
              </div>

              <button
                type="button"
                onClick={() => void fetchCampaigns()}
                disabled={loading}
                className="rounded-xl border border-blue-200 bg-white px-4 py-3 text-xs font-bold text-blue-700 transition hover:bg-blue-50 disabled:opacity-50"
              >
                {loading ? "Refreshing..." : "↻ Refresh campaigns"}
              </button>
            </div>

            {/* SUMMARY CARDS */}
            <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Total campaigns"
                value={campaigns.length}
                detail={`${activeCampaigns} currently active`}
              />

              <StatCard
                label="Total recipients"
                value={totals.recipients}
                detail={`${readyCampaigns} campaigns ready for review`}
              />

              <StatCard
                label="Emails sent"
                value={totals.sent}
                detail={`${totals.delivered} delivered`}
              />

              <StatCard
                label="Replies received"
                value={totals.replied}
                detail={`${totals.bounced} bounced`}
              />
            </div>

            {/* PERFORMANCE SUMMARY */}
            <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Outreach performance
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Aggregate performance across all campaigns.
                  </p>
                </div>

                <Link
                  href="/campaigns/replies"
                  className="text-xs font-bold text-blue-700 hover:text-blue-900"
                >
                  View reply inbox →
                </Link>
              </div>

              <div className="mt-6 grid gap-5 sm:grid-cols-3">
                <PerformanceMetric
                  label="Delivered"
                  value={totals.delivered}
                  total={totals.sent}
                  color="bg-emerald-500"
                />

                <PerformanceMetric
                  label="Bounced"
                  value={totals.bounced}
                  total={totals.sent}
                  color="bg-red-400"
                />

                <PerformanceMetric
                  label="Replied"
                  value={totals.replied}
                  total={totals.delivered}
                  color="bg-blue-500"
                />
              </div>
            </div>

            {/* MESSAGES */}
            {error && (
              <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {error}
              </div>
            )}

            {notice && (
              <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
                {notice}
              </div>
            )}

            {/* CAMPAIGN LIST */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-5">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    All campaigns
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Review campaign details and recipient progress.
                  </p>
                </div>

                <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
                  {campaigns.length} campaigns
                </span>
              </div>

              {loading ? (
                <div className="px-6 py-24 text-center">
                  <div className="mx-auto h-9 w-9 animate-spin rounded-full border-[3px] border-blue-100 border-t-blue-600" />
                  <p className="mt-4 text-sm font-semibold text-slate-600">
                    Loading campaigns...
                  </p>
                </div>
              ) : campaigns.length === 0 ? (
                <div className="px-6 py-24 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-2xl text-blue-600">
                    ▣
                  </div>

                  <h3 className="mt-5 text-sm font-bold text-slate-800">
                    No campaigns yet
                  </h3>

                  <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-slate-400">
                    Create your first campaign to organize qualified
                    prospects and prepare personalized outreach.
                  </p>

                  <Link
                    href="/campaigns/new"
                    className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#1555bd] px-5 text-xs font-bold text-white hover:bg-[#10479f]"
                  >
                    Create your first campaign
                  </Link>
                </div>
              ) : (
                <>
                  {/* DESKTOP TABLE */}
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full min-w-[850px] text-left">
                      <thead className="bg-slate-50">
                        <tr className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          <th className="px-6 py-4">Campaign</th>
                          <th className="px-5 py-4">Service</th>
                          <th className="px-5 py-4">Status</th>
                          <th className="px-5 py-4">Recipients</th>
                          <th className="px-5 py-4">Sent</th>
                          <th className="px-5 py-4">Delivered</th>
                          <th className="px-5 py-4">Replies</th>
                          <th className="px-5 py-4">Created</th>
                          <th className="px-6 py-4 text-right">Action</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">
                        {campaigns.map((campaign) => (
                          <tr
                            key={campaign.id}
                            className="transition hover:bg-blue-50/40"
                          >
                            <td className="max-w-[260px] px-6 py-5">
                              <div className="truncate text-xs font-bold text-slate-800">
                                {campaign.name}
                              </div>
                              <div className="mt-1 text-[10px] text-slate-400">
                                Min. lead score: {campaign.minLeadScore}
                              </div>
                            </td>

                            <td className="px-5 py-5 text-xs font-medium text-slate-600">
                              {formatService(campaign.service)}
                            </td>

                            <td className="px-5 py-5">
                              <span
                                className={`inline-flex rounded-full border px-2.5 py-1 text-[9px] font-bold ${statusStyle(
                                  campaign.status
                                )}`}
                              >
                                {campaign.status}
                              </span>
                            </td>

                            <td className="px-5 py-5 text-xs font-bold text-slate-700">
                              {campaign.totalRecipients}
                            </td>

                            <td className="px-5 py-5 text-xs text-slate-600">
                              {campaign.totalSent}
                            </td>

                            <td className="px-5 py-5 text-xs text-slate-600">
                              {campaign.totalDelivered}
                            </td>

                            <td className="px-5 py-5 text-xs font-bold text-blue-700">
                              {campaign.totalReplied}
                            </td>

                            <td className="px-5 py-5 text-[10px] text-slate-500">
                              {formatDate(campaign.createdAt)}
                            </td>

                            <td className="px-6 py-5 text-right">
                              <Link
                                href={`/campaigns/${campaign.id}`}
                                className="inline-flex rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-[10px] font-bold text-blue-700 transition hover:bg-blue-100"
                              >
                                Manage →
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* MOBILE CAMPAIGN CARDS */}
                  <div className="divide-y divide-slate-100 md:hidden">
                    {campaigns.map((campaign) => (
                      <div key={campaign.id} className="p-5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-slate-800">
                              {campaign.name}
                            </h3>
                            <p className="mt-1 text-xs text-slate-500">
                              {formatService(campaign.service)}
                            </p>
                          </div>

                          <span
                            className={`shrink-0 rounded-full border px-2.5 py-1 text-[9px] font-bold ${statusStyle(
                              campaign.status
                            )}`}
                          >
                            {campaign.status}
                          </span>
                        </div>

                        <div className="mt-5 grid grid-cols-3 gap-3">
                          <MobileMetric
                            label="Recipients"
                            value={campaign.totalRecipients}
                          />
                          <MobileMetric
                            label="Sent"
                            value={campaign.totalSent}
                          />
                          <MobileMetric
                            label="Replies"
                            value={campaign.totalReplied}
                          />
                        </div>

                        <Link
                          href={`/campaigns/${campaign.id}`}
                          className="mt-5 flex min-h-[42px] items-center justify-center rounded-xl bg-blue-50 text-xs font-bold text-blue-700"
                        >
                          Manage campaign →
                        </Link>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>

            {/* OUTREACH SAFETY */}
            <div className="mt-8 rounded-2xl border border-blue-100 bg-blue-50/70 p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-lg text-blue-700">
                  ✓
                </div>

                <div>
                  <h3 className="text-sm font-bold text-[#102c62]">
                    Human-controlled outreach
                  </h3>
                  <p className="mt-1 text-xs leading-6 text-slate-600">
                    Campaign messages must be reviewed and individually
                    approved before sending. Creating a campaign or
                    generating drafts does not automatically send emails.
                  </p>
                </div>
              </div>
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

function SidebarLink({
  href,
  label,
  icon,
  active = false,
}: {
  href: string;
  label: string;
  icon: string;
  active?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`mt-2 flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm transition ${
        active
          ? "border border-white/10 bg-white/15 font-semibold text-white shadow-sm"
          : "text-blue-100/75 hover:bg-white/10 hover:text-white"
      }`}
    >
      <span className="text-lg">{icon}</span>
      {label}
    </Link>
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
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_5px_20px_rgba(15,44,98,0.025)]">
      <div className="text-xs font-semibold text-slate-500">{label}</div>

      <div className="mt-4 text-3xl font-bold tracking-tight text-[#102c62]">
        {value.toLocaleString()}
      </div>

      <div className="mt-2 text-[11px] text-slate-400">{detail}</div>
    </div>
  );
}

function PerformanceMetric({
  label,
  value,
  total,
  color,
}: {
  label: string;
  value: number;
  total: number;
  color: string;
}) {
  const percentage =
    total > 0 ? Math.min(100, (value / total) * 100) : 0;

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold text-slate-600">
          {label}
        </span>
        <span className="text-xs font-bold text-slate-800">
          {value.toLocaleString()}
          <span className="ml-1 font-normal text-slate-400">
            / {total.toLocaleString()}
          </span>
        </span>
      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all ${color}`}
          style={{ width: `${percentage}%` }}
        />
      </div>

      <div className="mt-2 text-[10px] text-slate-400">
        {percentage.toFixed(1)}% of {label.toLowerCase()} baseline
      </div>
    </div>
  );
}

function MobileMetric({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-xl bg-slate-50 p-3">
      <div className="text-[10px] text-slate-400">{label}</div>
      <div className="mt-1 text-lg font-bold text-[#102c62]">
        {value.toLocaleString()}
      </div>
    </div>
  );
}
