
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Campaign = {
  id: string;
  name: string;
  description?: string | null;
  service: string;
  status: string;
  targetSegment?: string | null;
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

type CampaignResponse = {
  success: boolean;
  count?: number;
  campaigns: Campaign[];
  message?: string;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");

function getApiBase() {
  if (!API_URL) return "";
  return `${API_URL}${API_URL.endsWith("/api") ? "" : "/api"}`;
}

function formatService(value: string) {
  return value
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatStatus(value: string) {
  return value.charAt(0) + value.slice(1).toLowerCase();
}

function percentage(numerator: number, denominator: number) {
  if (!denominator) return "0.0%";
  return `${((numerator / denominator) * 100).toFixed(1)}%`;
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
  }).format(date);
}

function statusStyle(status: string) {
  switch (status) {
    case "ACTIVE":
      return "bg-emerald-50 text-emerald-700";
    case "READY":
      return "bg-blue-50 text-blue-700";
    case "COMPLETED":
      return "bg-slate-100 text-slate-700";
    case "PAUSED":
      return "bg-amber-50 text-amber-700";
    case "CANCELLED":
      return "bg-red-50 text-red-700";
    default:
      return "bg-slate-100 text-slate-600";
  }
}

function MetricCard({
  label,
  value,
  description,
  accent,
}: {
  label: string;
  value: string | number;
  description: string;
  accent: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold text-slate-500">{label}</span>
        <span className={`h-2.5 w-2.5 rounded-full ${accent}`} />
      </div>

      <div className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
        {value}
      </div>

      <p className="mt-2 text-xs text-slate-400">{description}</p>
    </div>
  );
}

export default function CampaignAnalyticsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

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

      const data = (await response.json()) as CampaignResponse;

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || `Unable to load campaigns (${response.status}).`
        );
      }

      setCampaigns(Array.isArray(data.campaigns) ? data.campaigns : []);
      setLastUpdated(new Date());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to retrieve campaign analytics."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchCampaigns();
  }, [fetchCampaigns]);

  const metrics = useMemo(() => {
    return campaigns.reduce(
      (totals, campaign) => {
        totals.recipients += campaign.totalRecipients ?? 0;
        totals.sent += campaign.totalSent ?? 0;
        totals.delivered += campaign.totalDelivered ?? 0;
        totals.bounced += campaign.totalBounced ?? 0;
        totals.replied += campaign.totalReplied ?? 0;
        return totals;
      },
      {
        recipients: 0,
        sent: 0,
        delivered: 0,
        bounced: 0,
        replied: 0,
      }
    );
  }, [campaigns]);

  const activeCampaigns = campaigns.filter(
    (campaign) => campaign.status === "ACTIVE"
  ).length;

  const readyCampaigns = campaigns.filter(
    (campaign) => campaign.status === "READY"
  ).length;

  const averageReplyRate = percentage(metrics.replied, metrics.sent);
  const deliveryRate = percentage(metrics.delivered, metrics.sent);
  const bounceRate = percentage(metrics.bounced, metrics.sent);

  const bestCampaign = useMemo(() => {
    return [...campaigns]
      .filter((campaign) => campaign.totalSent > 0)
      .sort(
        (a, b) =>
          b.totalReplied / b.totalSent - a.totalReplied / a.totalSent
      )[0] ?? null;
  }, [campaigns]);

  return (
    <main className="min-h-screen bg-[#f5f8ff] text-slate-900">
      <div className="flex min-h-screen">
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

            <Link
              href="/"
              className="mb-2 flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm text-blue-100/70 transition hover:bg-white/10 hover:text-white"
            >
              Overview
            </Link>

            <Link
              href="/physical"
              className="mb-2 flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm text-blue-100/70 transition hover:bg-white/10 hover:text-white"
            >
              Physical Discovery
            </Link>

            <Link
              href="/online"
              className="mb-2 flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm text-blue-100/70 transition hover:bg-white/10 hover:text-white"
            >
              Online Discovery
            </Link>

            <p className="mb-4 mt-10 px-3 text-[10px] font-bold uppercase tracking-[2px] text-blue-200/50">
              Outreach
            </p>

            <Link
              href="/campaigns"
              className="mb-2 flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm text-blue-100/70 transition hover:bg-white/10 hover:text-white"
            >
              Campaigns
            </Link>

            <Link
              href="/campaigns/analytics"
              className="mb-2 flex items-center gap-3 rounded-xl border border-white/10 bg-white/15 px-4 py-3.5 text-sm font-semibold text-white"
            >
              Campaign Analytics
            </Link>

            <Link
              href="/campaigns/replies"
              className="mb-2 flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm text-blue-100/70 transition hover:bg-white/10 hover:text-white"
            >
              Reply Inbox
            </Link>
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
              Campaign reporting
            </div>
          </div>
        </aside>

        <section className="min-w-0 flex-1">
          <header className="flex min-h-[82px] flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 sm:px-8">
            <div>
              <div className="text-sm font-bold text-slate-900">
                Campaign Analytics
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Measure outreach performance across your campaigns.
              </div>
            </div>

            <button
              type="button"
              onClick={() => void fetchCampaigns()}
              disabled={loading}
              className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100 disabled:opacity-50"
            >
              {loading ? "Refreshing..." : "Refresh analytics"}
            </button>
          </header>

          <div className="mx-auto max-w-[1600px] px-5 py-8 sm:px-8 lg:px-10">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-[1.5px] text-blue-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                  Outreach performance
                </div>

                <h1 className="mt-5 text-3xl font-bold tracking-tight text-[#102c62] sm:text-[38px]">
                  Campaign performance.
                </h1>

                <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-500">
                  Track delivery, engagement and prospect responses across
                  your outreach campaigns.
                </p>
              </div>

              <div className="text-xs text-slate-400">
                {lastUpdated
                  ? `Updated ${lastUpdated.toLocaleTimeString()}`
                  : "Waiting for campaign data"}
              </div>
            </div>

            {error && (
              <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard
                label="Total recipients"
                value={metrics.recipients.toLocaleString()}
                description="Prospects selected across campaigns"
                accent="bg-blue-500"
              />
              <MetricCard
                label="Emails sent"
                value={metrics.sent.toLocaleString()}
                description="Messages accepted for sending"
                accent="bg-indigo-500"
              />
              <MetricCard
                label="Emails delivered"
                value={metrics.delivered.toLocaleString()}
                description={`${deliveryRate} of sent emails`}
                accent="bg-emerald-500"
              />
              <MetricCard
                label="Replies received"
                value={metrics.replied.toLocaleString()}
                description={`${averageReplyRate} reply rate against sent emails`}
                accent="bg-violet-500"
              />
            </div>

            <div className="mb-8 grid gap-4 lg:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <p className="text-xs font-semibold text-slate-500">
                  Active campaigns
                </p>
                <div className="mt-3 text-3xl font-bold text-slate-900">
                  {activeCampaigns}
                </div>
                <p className="mt-2 text-xs text-slate-400">
                  Currently marked active
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <p className="text-xs font-semibold text-slate-500">
                  Ready campaigns
                </p>
                <div className="mt-3 text-3xl font-bold text-slate-900">
                  {readyCampaigns}
                </div>
                <p className="mt-2 text-xs text-slate-400">
                  Awaiting campaign activation
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <p className="text-xs font-semibold text-slate-500">
                  Bounce rate
                </p>
                <div className="mt-3 text-3xl font-bold text-slate-900">
                  {bounceRate}
                </div>
                <p className="mt-2 text-xs text-slate-400">
                  Bounced emails divided by sent emails
                </p>
              </div>
            </div>

            <section className="mb-8 overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-5">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Campaign breakdown
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Performance metrics for each campaign.
                  </p>
                </div>

                <Link
                  href="/campaigns"
                  className="text-xs font-bold text-blue-700 hover:text-blue-900"
                >
                  View campaigns →
                </Link>
              </div>

              {loading && campaigns.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-400">
                  Loading campaign analytics...
                </div>
              ) : campaigns.length === 0 ? (
                <div className="p-10 text-center">
                  <p className="text-sm font-semibold text-slate-700">
                    No campaigns found.
                  </p>
                  <p className="mt-2 text-xs text-slate-400">
                    Create a campaign to start measuring outreach performance.
                  </p>
                  <Link
                    href="/campaigns/new"
                    className="mt-5 inline-flex rounded-xl bg-[#1555bd] px-5 py-3 text-xs font-bold text-white hover:bg-[#10479f]"
                  >
                    Create campaign
                  </Link>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[950px] text-left">
                    <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-6 py-4 font-bold">Campaign</th>
                        <th className="px-4 py-4 font-bold">Status</th>
                        <th className="px-4 py-4 text-right font-bold">Recipients</th>
                        <th className="px-4 py-4 text-right font-bold">Sent</th>
                        <th className="px-4 py-4 text-right font-bold">Delivered</th>
                        <th className="px-4 py-4 text-right font-bold">Bounced</th>
                        <th className="px-4 py-4 text-right font-bold">Replies</th>
                        <th className="px-6 py-4 text-right font-bold">Reply rate</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {campaigns.map((campaign) => (
                        <tr
                          key={campaign.id}
                          className="transition hover:bg-slate-50"
                        >
                          <td className="px-6 py-5">
                            <Link
                              href={`/campaigns/${campaign.id}`}
                              className="font-bold text-slate-800 hover:text-blue-700"
                            >
                              {campaign.name}
                            </Link>
                            <div className="mt-1 text-[11px] text-slate-400">
                              {formatService(campaign.service)}
                            </div>
                          </td>

                          <td className="px-4 py-5">
                            <span
                              className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${statusStyle(campaign.status)}`}
                            >
                              {formatStatus(campaign.status)}
                            </span>
                          </td>

                          <td className="px-4 py-5 text-right text-sm text-slate-600">
                            {(campaign.totalRecipients ?? 0).toLocaleString()}
                          </td>
                          <td className="px-4 py-5 text-right text-sm text-slate-600">
                            {(campaign.totalSent ?? 0).toLocaleString()}
                          </td>
                          <td className="px-4 py-5 text-right text-sm text-emerald-700">
                            {(campaign.totalDelivered ?? 0).toLocaleString()}
                          </td>
                          <td className="px-4 py-5 text-right text-sm text-red-600">
                            {(campaign.totalBounced ?? 0).toLocaleString()}
                          </td>
                          <td className="px-4 py-5 text-right text-sm font-semibold text-violet-700">
                            {(campaign.totalReplied ?? 0).toLocaleString()}
                          </td>
                          <td className="px-6 py-5 text-right text-sm font-bold text-slate-800">
                            {percentage(
                              campaign.totalReplied ?? 0,
                              campaign.totalSent ?? 0
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <div className="grid gap-6 lg:grid-cols-2">
              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="text-sm font-bold text-slate-900">
                  Best reply performance
                </h2>

                {bestCampaign ? (
                  <>
                    <p className="mt-4 text-lg font-bold text-[#102c62]">
                      {bestCampaign.name}
                    </p>
                    <div className="mt-3 text-3xl font-bold text-emerald-600">
                      {percentage(
                        bestCampaign.totalReplied,
                        bestCampaign.totalSent
                      )}
                    </div>
                    <p className="mt-2 text-xs leading-6 text-slate-500">
                      Highest reply rate among campaigns with sent emails.
                    </p>
                    <Link
                      href={`/campaigns/${bestCampaign.id}`}
                      className="mt-5 inline-flex text-xs font-bold text-blue-700 hover:text-blue-900"
                    >
                      View campaign →
                    </Link>
                  </>
                ) : (
                  <p className="mt-4 text-sm text-slate-400">
                    Reply performance will appear after campaign emails have
                    been sent.
                  </p>
                )}
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="text-sm font-bold text-slate-900">
                  Reporting notes
                </h2>

                <div className="mt-4 space-y-3 text-xs leading-6 text-slate-500">
                  <p>
                    <strong className="text-slate-700">Delivery rate:</strong>{" "}
                    delivered messages divided by sent messages.
                  </p>
                  <p>
                    <strong className="text-slate-700">Reply rate:</strong>{" "}
                    received replies divided by sent messages.
                  </p>
                  <p>
                    <strong className="text-slate-700">Bounce rate:</strong>{" "}
                    bounced messages divided by sent messages.
                  </p>
                  <p>
                    These are aggregate campaign counters, not unique-contact
                    conversion rates. Campaign data refreshes when you reload
                    or use the refresh button.
                  </p>
                </div>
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
