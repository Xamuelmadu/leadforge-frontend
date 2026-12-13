
"use client";

import { FormEvent, useMemo, useState } from "react";

type BusinessEmail = {
  email: string;
  type?: string;
  verification?: string;
  isPrimary?: boolean;
};

type Business = {
  id?: string;
  name: string;
  website?: string;
  websiteDomain?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  sourceName?: string;
  sourceUrl?: string;
  email?: string;
  emails?: BusinessEmail[];
  enrichmentStatus?: string;
  leadScore?: number;
};

type DiscoveryJob = {
  id: string;
  status: string;
  totalDiscovered: number;
  industry: string;
  city?: string | null;
  state?: string | null;
  country: string;
  createdAt?: string;
};

type DiscoveryResponse = {
  success: boolean;
  message: string;
  job: DiscoveryJob;
  businesses: Business[];
  enrichmentQueued?: number;
  skippedWithoutWebsite?: number;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");

const DISCOVERY_ENDPOINT = API_URL
  ? `${API_URL}${API_URL.endsWith("/api") ? "" : "/api"}/discovery/search`
  : "";

const industrySuggestions = [
  "Cleaning Services",
  "Dentists",
  "Restaurants",
  "Hotels",
  "Law Firms",
  "Accounting Firms",
  "Marketing Agencies",
  "Real Estate",
  "Plumbers",
  "Solar Companies",
  "Recruitment Agencies",
  "IT Support",
];

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-blue-300 focus:border-blue-600 focus:ring-4 focus:ring-blue-100";

function formatStatus(status?: string) {
  if (!status) return "Pending";
  return status.toLowerCase().replace(/_/g, " ");
}

function getBusinessEmail(business: Business) {
  return (
    business.emails?.find((item) => item.isPrimary)?.email ||
    business.emails?.[0]?.email ||
    business.email ||
    ""
  );
}

function getWebsiteLabel(business: Business) {
  if (business.websiteDomain) return business.websiteDomain;

  if (business.website) {
    try {
      return new URL(business.website).hostname.replace(/^www\./, "");
    } catch {
      return business.website;
    }
  }

  return "";
}

export default function Home() {
  const [industry, setIndustry] = useState("Cleaning Services");
  const [country, setCountry] = useState("United States");
  const [state, setState] = useState("");
  const [city, setCity] = useState("");
  const [targetLeads, setTargetLeads] = useState(100);

  const [results, setResults] = useState<Business[]>([]);
  const [job, setJob] = useState<DiscoveryJob | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [hasSearched, setHasSearched] = useState(false);

  const filteredResults = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    if (!term) return results;

    return results.filter((business) =>
      [
        business.name,
        business.phone,
        business.website,
        business.websiteDomain,
        business.address,
        business.city,
        business.state,
        business.country,
        getBusinessEmail(business),
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term))
    );
  }, [results, searchTerm]);

  const emailCount = results.filter((business) =>
    Boolean(getBusinessEmail(business))
  ).length;

  const websiteCount = results.filter((business) =>
    Boolean(business.website || business.websiteDomain)
  ).length;

  const enrichedCount = results.filter(
    (business) => business.enrichmentStatus === "COMPLETED"
  ).length;

  async function handleDiscovery(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setMessage("");
    setJob(null);
    setResults([]);
    setHasSearched(false);

    if (!API_URL) {
      setError("The API URL is missing. Check NEXT_PUBLIC_API_URL in your frontend environment.");
      return;
    }

    if (!industry.trim()) {
      setError("Enter an industry to search.");
      return;
    }

    if (!city.trim() && !state.trim()) {
      setError("Enter at least a city or state to define your search location.");
      return;
    }

    if (targetLeads < 1 || targetLeads > 500) {
      setError("Target businesses must be between 1 and 500.");
      return;
    }

    setLoading(true);

    try {
     const response = await fetch(DISCOVERY_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          industry: industry.trim(),
          country: country.trim(),
          state: state.trim() || undefined,
          city: city.trim() || undefined,
          targetLeads,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data?.message || `Discovery request failed (${response.status}).`
        );
      }

      const discovery = data as DiscoveryResponse;

      setResults(
        Array.isArray(discovery.businesses) ? discovery.businesses : []
      );
      setJob(discovery.job ?? null);
      setMessage(discovery.message || "Discovery request completed.");
      setHasSearched(true);
    } catch (err) {
      const description =
        err instanceof Error ? err.message : "An unexpected error occurred.";

      if (description.includes("Failed to fetch")) {
        setError(
          "Unable to reach LeadForge. Check your internet connection and backend availability."
        );
      } else {
        setError(description);
      }
    } finally {
      setLoading(false);
    }
  }

  function exportCSV() {
    if (!filteredResults.length) return;

    const headers = [
      "Business Name",
      "Website",
      "Email",
      "Phone",
      "Address",
      "City",
      "State",
      "Country",
      "Lead Score",
      "Enrichment Status",
      "Source",
      "Source URL",
    ];

    const rows = filteredResults.map((business) => [
      business.name,
      business.website || "",
      getBusinessEmail(business),
      business.phone || "",
      business.address || "",
      business.city || "",
      business.state || "",
      business.country || "",
      String(business.leadScore ?? ""),
      business.enrichmentStatus || "",
      business.sourceName || "",
      business.sourceUrl || "",
    ]);

    const escapeCSV = (value: string) =>
      `"${String(value).replace(/"/g, '""')}"`;

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCSV).join(","))
      .join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `leadforge-leads-${Date.now()}.csv`;
    link.click();

    URL.revokeObjectURL(url);
  }

  return (
    <main className="min-h-screen bg-[#f5f8ff] text-slate-900">
      <div className="flex min-h-screen">
        {/* SIDEBAR */}
        <aside className="hidden w-[258px] shrink-0 flex-col bg-[#102c62] text-white lg:flex">
          <div className="flex h-[82px] items-center gap-3 border-b border-white/10 px-7">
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
          </div>

          <div className="px-4 py-8">
            <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[2px] text-blue-200/50">
              Workspace
            </p>

            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/15 px-4 py-3.5 text-sm font-semibold text-white shadow-sm">
              <span className="text-lg">⌕</span>
              Lead Discovery
            </div>

            <div className="mt-2 flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm text-blue-100/65">
              <span className="text-lg">▤</span>
              Lead Database
              <span className="ml-auto text-[9px] font-bold uppercase tracking-wider text-blue-200/50">
                Soon
              </span>
            </div>

            <div className="mt-2 flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm text-blue-100/65">
              <span className="text-lg">◷</span>
              Search History
              <span className="ml-auto text-[9px] font-bold uppercase tracking-wider text-blue-200/50">
                Soon
              </span>
            </div>

            <p className="mb-4 mt-10 px-3 text-[10px] font-bold uppercase tracking-[2px] text-blue-200/50">
              Account
            </p>

            <div className="flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm text-blue-100/65">
              <span className="text-lg">⚙</span>
              Settings
            </div>
          </div>

          <div className="mt-auto border-t border-white/10 p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-400/20 text-sm font-bold text-white">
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

        {/* MAIN CONTENT */}
        <section className="min-w-0 flex-1">
          <header className="flex min-h-[82px] items-center justify-between border-b border-slate-200 bg-white px-5 sm:px-8">
            <div>
              <div className="text-sm font-bold text-slate-900">
                Lead Discovery
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Discover businesses. Build better pipelines.
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Live workspace
            </div>
          </header>

          <div className="mx-auto max-w-[1500px] px-5 py-8 sm:px-8 lg:px-10">
            {/* PAGE INTRO */}
            <div className="mb-8">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-[1.5px] text-blue-700">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                Lead intelligence platform
              </div>

              <h1 className="mt-5 text-3xl font-bold tracking-tight text-[#102c62] sm:text-[38px]">
                Find businesses worth pursuing.
              </h1>

              <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-500">
                Discover businesses across industries and locations, identify
                their online presence, and build a targeted prospect database.
              </p>
            </div>

            {/* METRICS */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard
                label="Businesses discovered"
                value={results.length}
                detail="Businesses in this search"
                icon="◎"
              />

              <MetricCard
                label="Websites found"
                value={websiteCount}
                detail="Businesses with a website"
                icon="↗"
              />

              <MetricCard
                label="Emails identified"
                value={emailCount}
                detail="Emails currently available"
                icon="@"
              />

              <MetricCard
                label="Enrichment completed"
                value={enrichedCount}
                detail="Completed enrichment records"
                icon="✓"
              />
            </div>

            {/* DISCOVERY FORM */}
            <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_8px_35px_rgba(15,44,98,0.045)]">
              <div className="border-b border-slate-100 px-6 py-6 sm:px-8">
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-xl font-bold text-blue-700">
                    +
                  </div>

                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Create a discovery search
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Define your ideal business prospects and where to find them.
                    </p>
                  </div>
                </div>
              </div>

              <form onSubmit={handleDiscovery} className="px-6 py-7 sm:px-8">
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                  <label className="block">
                    <span className="mb-2 block text-xs font-bold text-slate-700">
                      Industry or business type
                    </span>

                    <input
                      list="industry-options"
                      value={industry}
                      onChange={(event) => setIndustry(event.target.value)}
                      required
                      minLength={2}
                      maxLength={100}
                      placeholder="e.g. Commercial cleaning companies"
                      className={inputClass}
                    />

                    <datalist id="industry-options">
                      {industrySuggestions.map((item) => (
                        <option key={item} value={item} />
                      ))}
                    </datalist>

                    <span className="mt-2 block text-[11px] text-slate-400">
                      Enter an industry or choose a suggestion.
                    </span>
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-xs font-bold text-slate-700">
                      Country
                    </span>
                    <input
                      value={country}
                      onChange={(event) => setCountry(event.target.value)}
                      required
                      placeholder="e.g. United States"
                      className={inputClass}
                    />
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-xs font-bold text-slate-700">
                      State / Region
                    </span>
                    <input
                      value={state}
                      onChange={(event) => setState(event.target.value)}
                      placeholder="e.g. Texas"
                      className={inputClass}
                    />
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-xs font-bold text-slate-700">
                      City
                    </span>
                    <input
                      value={city}
                      onChange={(event) => setCity(event.target.value)}
                      placeholder="e.g. Houston"
                      className={inputClass}
                    />
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-xs font-bold text-slate-700">
                      Target businesses
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={500}
                      value={targetLeads}
                      onChange={(event) =>
                        setTargetLeads(Number(event.target.value))
                      }
                      required
                      className={inputClass}
                    />
                    <span className="mt-2 block text-[11px] text-slate-400">
                      Choose between 1 and 500 businesses per search.
                    </span>
                  </label>
                </div>

                <div className="mt-7 flex flex-col gap-4 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
                  <div className="text-xs leading-5 text-slate-400">
                    Business discovery and website enrichment are processed
                    through the connected LeadForge backend.
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex min-h-[48px] items-center justify-center gap-3 rounded-xl bg-[#1555bd] px-7 text-sm font-bold text-white shadow-lg shadow-blue-900/15 transition hover:bg-[#10479f] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? (
                      <>
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                        Discovering businesses...
                      </>
                    ) : (
                      <>
                        Start discovery
                        <span className="text-lg">→</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>

            {/* FEEDBACK */}
            {error && (
              <div className="mt-6 flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                <span className="font-bold">!</span>
                <span>{error}</span>
              </div>
            )}

            {message && !error && (
              <div className="mt-6 rounded-xl border border-blue-100 bg-blue-50 px-5 py-4 text-sm text-blue-800">
                {message}
                {job?.id && (
                  <div className="mt-1 text-xs text-blue-600">
                    Discovery job: {job.id}
                  </div>
                )}
              </div>
            )}

            {/* RESULTS */}
            <div className="mt-9 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_8px_35px_rgba(15,44,98,0.035)]">
              <div className="flex flex-col gap-4 border-b border-slate-100 px-6 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-7">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Discovered businesses
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Review your prospects and export the results.
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <input
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    placeholder="Filter businesses..."
                    className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:w-56"
                  />

                  <button
                    type="button"
                    onClick={exportCSV}
                    disabled={!filteredResults.length}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-blue-200 bg-white px-4 text-xs font-bold text-blue-700 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <span>↓</span>
                    Export CSV
                  </button>
                </div>
              </div>

              {!hasSearched && !loading ? (
                <div className="px-6 py-20 text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-3xl text-blue-600">
                    ◎
                  </div>
                  <h3 className="mt-5 text-sm font-bold text-slate-800">
                    Your prospect list starts here
                  </h3>
                  <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-slate-400">
                    Configure an industry and location above to discover
                    businesses and start building your lead database.
                  </p>
                </div>
              ) : loading ? (
                <div className="px-6 py-20 text-center">
                  <div className="mx-auto h-9 w-9 animate-spin rounded-full border-[3px] border-blue-100 border-t-blue-600" />
                  <p className="mt-5 text-sm font-bold text-slate-700">
                    Searching for businesses
                  </p>
                  <p className="mt-2 text-xs text-slate-400">
                    LeadForge is querying the available discovery sources.
                  </p>
                </div>
              ) : filteredResults.length === 0 ? (
                <div className="px-6 py-20 text-center">
                  <h3 className="text-sm font-bold text-slate-800">
                    No businesses found
                  </h3>
                  <p className="mt-2 text-xs text-slate-400">
                    Try another industry, city, or location.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-6 py-3 text-xs text-slate-500">
                    <span>
                      Showing{" "}
                      <strong className="text-slate-800">
                        {filteredResults.length}
                      </strong>{" "}
                      of {results.length} businesses
                    </span>

                    {job && (
                      <span>
                        Job status:{" "}
                        <strong className="capitalize text-blue-700">
                          {formatStatus(job.status)}
                        </strong>
                      </span>
                    )}
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[1050px] border-collapse text-left">
                      <thead>
                        <tr className="border-b border-slate-100 bg-white">
                          <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Business
                          </th>
                          <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Contact
                          </th>
                          <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Location
                          </th>
                          <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Enrichment
                          </th>
                          <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Source
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredResults.map((business, index) => (
                          <tr
                            key={business.id || `${business.name}-${index}`}
                            className="border-b border-slate-100 transition hover:bg-blue-50/40"
                          >
                            <td className="px-6 py-5">
                              <div className="font-semibold text-slate-800">
                                {business.name}
                              </div>

                              {business.website ? (
                                <a
                                  href={business.website}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="mt-1 block max-w-[240px] truncate text-xs font-medium text-blue-600 hover:underline"
                                >
                                  {getWebsiteLabel(business) || business.website}
                                </a>
                              ) : (
                                <span className="mt-1 block text-xs text-slate-400">
                                  No website found
                                </span>
                              )}
                            </td>

                            <td className="px-5 py-5">
                              {getBusinessEmail(business) ? (
                                <div className="max-w-[230px] truncate text-xs font-medium text-slate-700">
                                  {getBusinessEmail(business)}
                                </div>
                              ) : (
                                <span className="text-xs text-slate-400">
                                  No email found yet
                                </span>
                              )}

                              {business.phone && (
                                <div className="mt-1 text-xs text-slate-500">
                                  {business.phone}
                                </div>
                              )}
                            </td>

                            <td className="px-5 py-5">
                              <div className="text-xs text-slate-700">
                                {[business.city, business.state]
                                  .filter(Boolean)
                                  .join(", ") || "—"}
                              </div>
                              <div className="mt-1 text-xs text-slate-400">
                                {business.country || ""}
                              </div>
                            </td>

                            <td className="px-5 py-5">
                              <div className="flex flex-col items-start gap-2">
                                <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold capitalize text-blue-700">
                                  {formatStatus(business.enrichmentStatus)}
                                </span>

                                {typeof business.leadScore === "number" && (
                                  <span className="text-[10px] text-slate-500">
                                    Score: {business.leadScore}
                                  </span>
                                )}
                              </div>
                            </td>

                            <td className="px-5 py-5">
                              {business.sourceUrl ? (
                                <a
                                  href={business.sourceUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-xs font-medium text-blue-600 hover:underline"
                                >
                                  {business.sourceName || "View source"} ↗
                                </a>
                              ) : (
                                <span className="text-xs text-slate-400">
                                  {business.sourceName || "—"}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/60 px-6 py-4 text-[10px] text-slate-400">
                <span>LeadForge · Business discovery workspace</span>
                <span>
                  {job ? `Job ID: ${job.id}` : "No active discovery job"}
                </span>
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

function MetricCard({
  label,
  value,
  detail,
  icon,
}: {
  label: string;
  value: number;
  detail: string;
  icon: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_5px_20px_rgba(15,44,98,0.025)]">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-500">{label}</span>
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-lg font-bold text-blue-700">
          {icon}
        </span>
      </div>

      <div className="mt-4 text-3xl font-bold tracking-tight text-[#102c62]">
        {value.toLocaleString()}
      </div>

      <div className="mt-2 text-[11px] text-slate-400">{detail}</div>
    </div>
  );
}
