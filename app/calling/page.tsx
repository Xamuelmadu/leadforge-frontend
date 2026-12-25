
"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

type CallingStatus =
  | "UNCALLED"
  | "CALLED"
  | "FOLLOW_UP"
  | "SIGNED"
  | "APPROVED";

type CallingLead = {
  id: string;
  businessId: string;
  phone: string;
  status: CallingStatus;
  notes: string | null;
  lastCalledAt: string | null;
  followUpAt: string | null;
  createdAt: string;
  updatedAt: string;
  business: {
    id: string;
    name: string;
    website?: string | null;
    industry?: string | null;
    phone?: string | null;
  };
};

type CallingResponse = {
  success: boolean;
  count?: number;
  leads?: CallingLead[];
  callingLeads?: CallingLead[];
  message?: string;
};

type UpdateResponse = {
  success: boolean;
  lead?: CallingLead;
  callingLead?: CallingLead;
  message?: string;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");

function getApiBase() {
  if (!API_URL) return "";
  return `${API_URL}${API_URL.endsWith("/api") ? "" : "/api"}`;
}

const STATUSES: CallingStatus[] = [
  "UNCALLED",
  "CALLED",
  "FOLLOW_UP",
  "SIGNED",
  "APPROVED",
];

const STATUS_LABELS: Record<CallingStatus, string> = {
  UNCALLED: "Uncalled",
  CALLED: "Called",
  FOLLOW_UP: "Follow up",
  SIGNED: "Signed",
  APPROVED: "Approved",
};

function statusStyle(status: CallingStatus) {
  const styles: Record<CallingStatus, string> = {
    UNCALLED: "border-slate-200 bg-slate-100 text-slate-600",
    CALLED: "border-blue-100 bg-blue-50 text-blue-700",
    FOLLOW_UP: "border-amber-100 bg-amber-50 text-amber-700",
    SIGNED: "border-purple-100 bg-purple-50 text-purple-700",
    APPROVED: "border-emerald-100 bg-emerald-50 text-emerald-700",
  };

  return styles[status];
}

function formatDate(value: string | null) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function toLocalDateTime(value: string | null) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export default function CallingPage() {
  const [leads, setLeads] = useState<CallingLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState<"ALL" | CallingStatus>("ALL");
  const [search, setSearch] = useState("");
  const [savingId, setSavingId] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [editingLead, setEditingLead] = useState<CallingLead | null>(null);
  const [editStatus, setEditStatus] = useState<CallingStatus>("UNCALLED");
  const [editNotes, setEditNotes] = useState("");
  const [editFollowUpAt, setEditFollowUpAt] = useState("");

  const fetchLeads = useCallback(async (quiet = false) => {
    if (!API_URL) {
      setError("Backend URL is missing. Configure NEXT_PUBLIC_API_URL.");
      setLoading(false);
      return;
    }

    if (quiet) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const response = await fetch(`${getApiBase()}/calling`, {
        method: "GET",
        cache: "no-store",
      });

      const data = (await response.json()) as CallingResponse;

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || `Unable to load calling leads (${response.status}).`
        );
      }

      const records = data.leads ?? data.callingLeads;

      if (!Array.isArray(records)) {
        throw new Error("The calling API returned an unexpected response.");
      }

      setLeads(records);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load calling leads."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchLeads();
  }, [fetchLeads]);

  const filteredLeads = useMemo(() => {
    const term = search.trim().toLowerCase();

    return leads.filter((lead) => {
      const matchesStatus = filter === "ALL" || lead.status === filter;

      const matchesSearch =
        !term ||
        [
          lead.business?.name,
          lead.phone,
          lead.business?.website,
          lead.business?.industry,
          lead.notes,
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(term));

      return matchesStatus && matchesSearch;
    });
  }, [leads, filter, search]);

  const counts = useMemo(() => {
    const result: Record<"ALL" | CallingStatus, number> = {
      ALL: leads.length,
      UNCALLED: 0,
      CALLED: 0,
      FOLLOW_UP: 0,
      SIGNED: 0,
      APPROVED: 0,
    };

    for (const lead of leads) {
      result[lead.status] += 1;
    }

    return result;
  }, [leads]);

  function openEditor(lead: CallingLead) {
    setEditingLead(lead);
    setEditStatus(lead.status);
    setEditNotes(lead.notes ?? "");
    setEditFollowUpAt(toLocalDateTime(lead.followUpAt));
    setError("");
    setNotice("");
  }

  async function saveLead() {
    if (!editingLead) return;

    setSavingId(editingLead.id);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `${getApiBase()}/calling/${encodeURIComponent(editingLead.id)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status: editStatus,
            notes: editNotes.trim() || null,
            followUpAt: editFollowUpAt
              ? new Date(editFollowUpAt).toISOString()
              : null,
          }),
        }
      );

      const data = (await response.json()) as UpdateResponse;

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update calling record.");
      }

      const updated = data.lead ?? data.callingLead;

      if (updated) {
        setLeads((current) =>
          current.map((lead) =>
            lead.id === updated.id ? updated : lead
          )
        );
      } else {
        await fetchLeads(true);
      }

      setEditingLead(null);
      setNotice("Calling record updated successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update calling record."
      );
    } finally {
      setSavingId("");
    }
  }

  async function deleteLead(lead: CallingLead) {
    const confirmed = window.confirm(
      `Remove ${lead.business?.name || "this business"} from your Calling list?`
    );

    if (!confirmed) return;

    setDeletingId(lead.id);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `${getApiBase()}/calling/${encodeURIComponent(lead.id)}`,
        {
          method: "DELETE",
        }
      );

      const data = (await response.json()) as { success: boolean; message?: string };

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to remove calling record.");
      }

      setLeads((current) => current.filter((item) => item.id !== lead.id));
      setNotice("Business removed from the Calling list.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to remove calling record."
      );
    } finally {
      setDeletingId("");
    }
  }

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
              <div className="text-xl font-bold tracking-tight">LeadForge</div>
              <div className="mt-0.5 text-[10px] font-semibold uppercase tracking-[2px] text-blue-200/70">
                Business intelligence
              </div>
            </div>
          </Link>

          <div className="px-4 py-8">
            <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[2px] text-blue-200/50">
              Discovery
            </p>
            <SidebarLink href="/" label="Overview" icon="⌂" />
            <SidebarLink href="/physical" label="Physical Discovery" icon="⌖" />
            <SidebarLink href="/online" label="Online Discovery" icon="◎" />

            <p className="mb-4 mt-10 px-3 text-[10px] font-bold uppercase tracking-[2px] text-blue-200/50">
              Outreach
            </p>
            <SidebarLink href="/campaigns" label="Campaigns" icon="✉" />
            <SidebarLink href="/calling" label="Calling" icon="☎" active />
            <SidebarLink href="/campaigns/replies" label="Reply Inbox" icon="↩" />
            <SidebarLink href="/campaigns/analytics" label="Campaign Analytics" icon="▥" />
          </div>

          <div className="mt-auto border-t border-white/10 p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-400/20 text-sm font-bold">
                LF
              </div>
              <div>
                <div className="text-sm font-semibold">LeadForge Workspace</div>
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
          <header className="flex min-h-[82px] items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 sm:px-8">
            <div>
              <div className="text-sm font-bold text-slate-900">
                Calling Management
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Manage phone outreach and follow-up activity.
              </div>
            </div>

            <button
              type="button"
              onClick={() => void fetchLeads(true)}
              disabled={refreshing}
              className="rounded-xl border border-blue-200 bg-white px-4 py-3 text-xs font-bold text-blue-700 transition hover:bg-blue-50 disabled:opacity-50"
            >
              {refreshing ? "Refreshing..." : "↻ Refresh"}
            </button>
          </header>

          <div className="mx-auto max-w-[1500px] px-5 py-8 sm:px-8 lg:px-10">
            <div className="mb-8">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-[1.5px] text-blue-700">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                Phone outreach pipeline
              </div>

              <h1 className="mt-5 text-3xl font-bold tracking-tight text-[#102c62] sm:text-[38px]">
                Calling
              </h1>

              <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-500">
                Keep track of businesses you intend to call, record call
                outcomes, schedule follow-ups and monitor signed opportunities.
              </p>
            </div>

            <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
              <MetricCard label="Total leads" value={counts.ALL} />
              <MetricCard label="Uncalled" value={counts.UNCALLED} />
              <MetricCard label="Called" value={counts.CALLED} />
              <MetricCard label="Follow-ups" value={counts.FOLLOW_UP} />
              <MetricCard label="Signed / approved" value={counts.SIGNED + counts.APPROVED} />
            </div>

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

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-6 py-5">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Calling list
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Select a record to update its status, notes or follow-up date.
                  </p>
                </div>

                <Link
                  href="/physical"
                  className="inline-flex min-h-[42px] items-center justify-center rounded-xl bg-[#1555bd] px-4 text-xs font-bold text-white transition hover:bg-[#10479f]"
                >
                  Find businesses to call
                </Link>
              </div>

              <div className="grid gap-3 border-b border-slate-100 p-5 lg:grid-cols-[1fr_230px]">
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search business, phone, website or notes..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                />

                <select
                  value={filter}
                  onChange={(event) =>
                    setFilter(event.target.value as "ALL" | CallingStatus)
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
                >
                  <option value="ALL">All statuses</option>
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {STATUS_LABELS[status]}
                    </option>
                  ))}
                </select>
              </div>

              {loading ? (
                <div className="px-6 py-24 text-center">
                  <div className="mx-auto h-9 w-9 animate-spin rounded-full border-[3px] border-blue-100 border-t-blue-600" />
                  <p className="mt-4 text-sm font-semibold text-slate-600">
                    Loading calling list...
                  </p>
                </div>
              ) : filteredLeads.length === 0 ? (
                <div className="px-6 py-24 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-2xl text-blue-700">
                    ☎
                  </div>
                  <h3 className="mt-5 text-sm font-bold text-slate-800">
                    {leads.length === 0
                      ? "Your Calling list is empty"
                      : "No matching businesses"}
                  </h3>
                  <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-slate-400">
                    {leads.length === 0
                      ? "Discover businesses with phone numbers and add them to your Calling list to begin tracking phone outreach."
                      : "Try another search term or change the status filter."}
                  </p>
                  {leads.length === 0 && (
                    <Link
                      href="/physical"
                      className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#1555bd] px-5 text-xs font-bold text-white hover:bg-[#10479f]"
                    >
                      Discover businesses
                    </Link>
                  )}
                </div>
              ) : (
                <>
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full min-w-[950px] text-left">
                      <thead className="bg-slate-50">
                        <tr className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          <th className="px-6 py-4">Business</th>
                          <th className="px-5 py-4">Phone</th>
                          <th className="px-5 py-4">Status</th>
                          <th className="px-5 py-4">Last called</th>
                          <th className="px-5 py-4">Follow-up</th>
                          <th className="px-6 py-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredLeads.map((lead) => (
                          <tr key={lead.id} className="transition hover:bg-blue-50/40">
                            <td className="max-w-[260px] px-6 py-5">
                              <div className="truncate text-xs font-bold text-slate-800">
                                {lead.business?.name || "Unknown business"}
                              </div>
                              <div className="mt-1 truncate text-[10px] text-slate-400">
                                {lead.business?.website || lead.business?.industry || "—"}
                              </div>
                            </td>
                            <td className="px-5 py-5">
                              <a
                                href={`tel:${lead.phone}`}
                                className="text-xs font-semibold text-blue-700 hover:underline"
                              >
                                {lead.phone}
                              </a>
                            </td>
                            <td className="px-5 py-5">
                              <span className={`inline-flex rounded-full border px-2.5 py-1 text-[9px] font-bold ${statusStyle(lead.status)}`}>
                                {STATUS_LABELS[lead.status]}
                              </span>
                            </td>
                            <td className="px-5 py-5 text-[10px] text-slate-500">
                              {formatDate(lead.lastCalledAt)}
                            </td>
                            <td className="px-5 py-5 text-[10px] text-slate-500">
                              {formatDate(lead.followUpAt)}
                            </td>
                            <td className="px-6 py-5 text-right">
                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => openEditor(lead)}
                                  className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-[10px] font-bold text-blue-700 hover:bg-blue-100"
                                >
                                  Update
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void deleteLead(lead)}
                                  disabled={deletingId === lead.id}
                                  className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-[10px] font-bold text-red-600 hover:bg-red-100 disabled:opacity-50"
                                >
                                  {deletingId === lead.id ? "Removing..." : "Remove"}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="divide-y divide-slate-100 md:hidden">
                    {filteredLeads.map((lead) => (
                      <div key={lead.id} className="p-5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-slate-800">
                              {lead.business?.name || "Unknown business"}
                            </h3>
                            <a
                              href={`tel:${lead.phone}`}
                              className="mt-2 inline-block text-xs font-semibold text-blue-700"
                            >
                              {lead.phone}
                            </a>
                          </div>
                          <span className={`shrink-0 rounded-full border px-2.5 py-1 text-[9px] font-bold ${statusStyle(lead.status)}`}>
                            {STATUS_LABELS[lead.status]}
                          </span>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-3">
                          <MobileMetric label="Last called" value={formatDate(lead.lastCalledAt)} />
                          <MobileMetric label="Follow-up" value={formatDate(lead.followUpAt)} />
                        </div>

                        {lead.notes && (
                          <p className="mt-3 text-xs leading-5 text-slate-500">
                            {lead.notes}
                          </p>
                        )}

                        <div className="mt-4 flex gap-2">
                          <button
                            type="button"
                            onClick={() => openEditor(lead)}
                            className="flex-1 rounded-xl bg-blue-50 py-3 text-xs font-bold text-blue-700"
                          >
                            Update record
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteLead(lead)}
                            disabled={deletingId === lead.id}
                            className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-xs font-bold text-red-600 disabled:opacity-50"
                          >
                            {deletingId === lead.id ? "..." : "Remove"}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/60 px-6 py-4 text-[10px] text-slate-400">
                <span>{filteredLeads.length} records displayed</span>
                <span>LeadForge Calling Pipeline</span>
              </div>
            </section>

            <footer className="py-8 text-center text-[10px] text-slate-400">
              LeadForge — Discover smarter. Build stronger pipelines.
            </footer>
          </div>
        </section>
      </div>

      {editingLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-[#102c62]">
                  Update calling record
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {editingLead.business?.name} · {editingLead.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingLead(null)}
                className="rounded-lg px-3 py-1 text-lg text-slate-400 hover:bg-slate-100"
              >
                ×
              </button>
            </div>

            <div className="mt-6 space-y-5">
              <div>
                <label className="mb-2 block text-xs font-bold text-slate-600">
                  Call status
                </label>
                <select
                  value={editStatus}
                  onChange={(event) =>
                    setEditStatus(event.target.value as CallingStatus)
                  }
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                >
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {STATUS_LABELS[status]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold text-slate-600">
                  Follow-up date and time
                </label>
                <input
                  type="datetime-local"
                  value={editFollowUpAt}
                  onChange={(event) => setEditFollowUpAt(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold text-slate-600">
                  Call notes
                </label>
                <textarea
                  rows={5}
                  value={editNotes}
                  onChange={(event) => setEditNotes(event.target.value)}
                  placeholder="Record the conversation, outcome, contact person or next action..."
                  className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none placeholder:text-slate-400 focus:border-blue-500"
                />
              </div>
            </div>

            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setEditingLead(null)}
                className="rounded-xl border border-slate-200 px-5 py-3 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void saveLead()}
                disabled={savingId === editingLead.id}
                className="rounded-xl bg-[#1555bd] px-5 py-3 text-xs font-bold text-white hover:bg-[#10479f] disabled:opacity-50"
              >
                {savingId === editingLead.id ? "Saving..." : "Save changes"}
              </button>
            </div>
          </div>
        </div>
      )}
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

function MetricCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_5px_20px_rgba(15,44,98,0.025)]">
      <div className="text-xs font-semibold text-slate-500">{label}</div>
      <div className="mt-4 text-3xl font-bold tracking-tight text-[#102c62]">
        {value.toLocaleString()}
      </div>
    </div>
  );
}

function MobileMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-slate-50 p-3">
      <div className="text-[10px] text-slate-400">{label}</div>
      <div className="mt-1 text-xs font-bold text-[#102c62]">{value}</div>
    </div>
  );
}
