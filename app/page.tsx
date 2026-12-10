"use client";

import { FormEvent, useMemo, useState } from "react";

type Business = {
  name: string;
  website?: string;
  websiteDomain?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  sourceName: string;
  sourceUrl: string;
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
};

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const industries = [
  "Dentist",
  "Restaurant",
  "Hotel",
  "Pharmacy",
  "Supermarket",
  "Bakery",
  "Lawyer",
  "Accountant",
  "Cleaning Service",
];

export default function Home() {
  const [industry, setIndustry] = useState("Dentist");
  const [country, setCountry] = useState("United States");
  const [state, setState] = useState("");
  const [city, setCity] = useState("");
  const [targetLeads, setTargetLeads] = useState(50);

  const [results, setResults] = useState<Business[]>([]);
  const [job, setJob] = useState<DiscoveryJob | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const filteredResults = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    if (!term) return results;

    return results.filter((business) =>
      [
        business.name,
        business.phone,
        business.website,
        business.address,
        business.city,
        business.state,
        business.country,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term))
    );
  }, [results, searchTerm]);

  async function handleDiscovery(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setMessage("");
    setJob(null);
    setResults([]);
    setHasSearched(false);

    if (!API_URL) {
      setError("API URL is missing. Check your frontend .env.local file.");
      return;
    }

    if (!city.trim() && !state.trim()) {
      setError("Enter at least a city or state to define your search location.");
      return;
    }

    if (targetLeads < 1 || targetLeads > 500) {
      setError("Target leads must be between 1 and 500.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/discovery/search`, {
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

      setResults(Array.isArray(discovery.businesses) ? discovery.businesses : []);
      setJob(discovery.job ?? null);
      setMessage(discovery.message || "Discovery completed.");
      setHasSearched(true);
    } catch (err) {
      const description =
        err instanceof Error ? err.message : "An unexpected error occurred.";

      if (description.includes("Failed to fetch")) {
        setError(
          "Unable to reach the API. Check your internet connection and backend CORS configuration."
        );
      } else {
        setError(description);
      }
    } finally {
      setLoading(false);
    }
  }

  function exportCSV() {
    if (filteredResults.length === 0) return;

    const headers = [
      "Business Name",
      "Website",
      "Phone",
      "Address",
      "City",
      "State",
      "Country",
      "Source",
      "Source URL",
    ];

    const rows = filteredResults.map((business) => [
      business.name,
      business.website || "",
      business.phone || "",
      business.address || "",
      business.city || "",
      business.state || "",
      business.country || "",
      business.sourceName || "",
      business.sourceUrl || "",
    ]);

    const escapeCSV = (value: string) =>
      `"${String(value).replace(/"/g, '""')}"`;

    const csv = [
      headers,
      ...rows,
    ]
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
    <main className="min-h-screen bg-[#09090d] text-zinc-100">
      <div className="flex min-h-screen">
        <aside className="hidden w-[250px] shrink-0 border-r border-[#252530] bg-[#0d0d13] lg:flex lg:flex-col">
          <div className="flex h-[76px] items-center gap-3 border-b border-[#252530] px-7">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-lg font-bold">
              L
            </div>
            <div>
              <div className="text-lg font-bold tracking-tight">LeadForge</div>
              <div className="text-[10px] uppercase tracking-[2px] text-zinc-500">
                Lead intelligence
              </div>
            </div>
          </div>

          <div className="px-4 py-7">
            <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[1.8px] text-zinc-600">
              Workspace
            </p>

            <div className="flex items-center gap-3 rounded-lg border border-violet-500/20 bg-violet-500/10 px-3 py-3 text-sm font-medium text-violet-300">
              <span>?</span>
              Lead Discovery
            </div>

            <div className="mt-2 flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-zinc-500">
              <span>?</span>
              All Leads
              <span className="ml-auto text-xs">Soon</span>
            </div>

            <div className="mt-2 flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-zinc-500">
              <span>?</span>
              Search History
              <span className="ml-auto text-xs">Soon</span>
            </div>

            <p className="mb-3 mt-9 px-3 text-[10px] font-semibold uppercase tracking-[1.8px] text-zinc-600">
              System
            </p>

            <div className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-zinc-500">
              <span>?</span>
              Settings
              <span className="ml-auto text-xs">Soon</span>
            </div>
          </div>

          <div className="mt-auto border-t border-[#252530] p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-800 text-sm font-semibold">
                LF
              </div>
              <div>
                <div className="text-sm font-medium">LeadForge Workspace</div>
                <div className="text-xs text-zinc-500">Discovery account</div>
              </div>
            </div>
            <div className="mt-5 flex items-center gap-2 text-xs text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              API integration configured
            </div>
          </div>
        </aside>

        <section className="min-w-0 flex-1">
          <header className="flex h-[76px] items-center justify-between border-b border-[#252530] px-5 sm:px-8">
            <div>
              <div className="text-sm font-semibold">Lead Discovery</div>
              <div className="mt-1 text-xs text-zinc-500">
                Find businesses. Build your pipeline.
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-full border border-[#252530] bg-[#111117] px-3 py-2 text-xs text-zinc-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Live workspace
            </div>
          </header>

          <div className="mx-auto max-w-[1450px] px-5 py-8 sm:px-8 lg:px-10">
            <div className="mb-8">
              <p className="text-xs font-semibold uppercase tracking-[2px] text-violet-400">
                Business intelligence platform
              </p>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                Find your next customers.
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-500">
                Discover businesses by industry and location. Build a targeted
                list of potential customers from public business directories.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-[#252530] bg-[#111117] p-5">
                <div className="text-xs text-zinc-500">Businesses discovered</div>
                <div className="mt-3 text-3xl font-semibold tabular-nums">
                  {results.length}
                </div>
                <div className="mt-2 text-xs text-zinc-600">
                  Current search results
                </div>
              </div>

              <div className="rounded-xl border border-[#252530] bg-[#111117] p-5">
                <div className="text-xs text-zinc-500">Target volume</div>
                <div className="mt-3 text-3xl font-semibold tabular-nums">
                  {targetLeads}
                </div>
                <div className="mt-2 text-xs text-zinc-600">
                  Maximum requested businesses
                </div>
              </div>

              <div className="rounded-xl border border-[#252530] bg-[#111117] p-5">
                <div className="text-xs text-zinc-500">Discovery status</div>
                <div className="mt-3 text-xl font-semibold">
                  {loading ? (
                    <span className="text-amber-400">Running</span>
                  ) : job ? (
                    <span className="text-emerald-400">{job.status}</span>
                  ) : (
                    <span className="text-zinc-400">Ready</span>
                  )}
                </div>
                <div className="mt-2 text-xs text-zinc-600">
                  {job ? `Job ID: ${job.id}` : "Waiting for a search"}
                </div>
              </div>
            </div>

            <div className="mt-8 rounded-xl border border-[#252530] bg-[#111117]">
              <div className="border-b border-[#252530] px-5 py-5 sm:px-7">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-500/10 text-lg text-violet-400">
                    ?
                  </div>
                  <div>
                    <h2 className="font-semibold">Configure your discovery</h2>
                    <p className="mt-1 text-xs text-zinc-500">
                      Define the businesses you want to find.
                    </p>
                  </div>
                </div>
              </div>

              <form onSubmit={handleDiscovery} className="p-5 sm:p-7">
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                  <label className="block">
                    <span className="mb-2 block text-xs font-medium text-zinc-400">
                      Industry
                    </span>
                    <input
                      list="industry-options"
                      value={industry}
                      onChange={(event) => setIndustry(event.target.value)}
                      required
                      minLength={2}
                      maxLength={100}
                      placeholder="e.g. Dentist"
                      className="h-11 w-full rounded-lg border border-[#30303b] bg-[#0b0b11] px-3 text-sm outline-none transition focus:border-violet-500"
                    />
                    <datalist id="industry-options">
                      {industries.map((item) => (
                        <option key={item} value={item} />
                      ))}
                    </datalist>
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-xs font-medium text-zinc-400">
                      Country
                    </span>
                    <input
                      value={country}
                      onChange={(event) => setCountry(event.target.value)}
                      required
                      className="h-11 w-full rounded-lg border border-[#30303b] bg-[#0b0b11] px-3 text-sm outline-none transition focus:border-violet-500"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-xs font-medium text-zinc-400">
                      State / Region
                    </span>
                    <input
                      value={state}
                      onChange={(event) => setState(event.target.value)}
                      placeholder="e.g. Texas"
                      className="h-11 w-full rounded-lg border border-[#30303b] bg-[#0b0b11] px-3 text-sm outline-none transition focus:border-violet-500"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-xs font-medium text-zinc-400">
                      City
                    </span>
                    <input
                      value={city}
                      onChange={(event) => setCity(event.target.value)}
                      placeholder="e.g. Houston"
                      className="h-11 w-full rounded-lg border border-[#30303b] bg-[#0b0b11] px-3 text-sm outline-none transition focus:border-violet-500"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-xs font-medium text-zinc-400">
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
                      className="h-11 w-full rounded-lg border border-[#30303b] bg-[#0b0b11] px-3 text-sm outline-none transition focus:border-violet-500"
                    />
                    <span className="mt-1 block text-[11px] text-zinc-600">
                      Minimum 1  · Maximum 500
                    </span>
                  </label>

                  <div className="flex items-end">
                    <button
                      type="submit"
                      disabled={loading}
                      className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-violet-600 px-5 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {loading ? (
                        <>
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                          Discovering businesses...
                        </>
                      ) : (
                        <>
                          <span>?</span>
                          Find businesses
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <p className="mt-5 text-xs text-zinc-600">
                  Discovery currently uses OpenStreetMap public business
                  directory data. Results depend on available listings and
                  coverage in the selected location.
                </p>
              </form>
            </div>

            {error && (
              <div className="mt-6 rounded-xl border border-red-500/30 bg-red-500/5 p-4 text-sm text-red-300">
                <div className="font-semibold">Discovery error</div>
                <p className="mt-1 leading-6">{error}</p>
              </div>
            )}

            {message && !error && (
              <div className="mt-6 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-sm text-emerald-300">
                {message}
              </div>
            )}

            <div className="mt-8 overflow-hidden rounded-xl border border-[#252530] bg-[#111117]">
              <div className="flex flex-col gap-4 border-b border-[#252530] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
                <div>
                  <h2 className="font-semibold">Discovered businesses</h2>
                  <p className="mt-1 text-xs text-zinc-500">
                    {hasSearched
                      ? `${results.length} businesses returned by the discovery API`
                      : "Your discovery results will appear here."}
                  </p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    placeholder="Filter results..."
                    className="h-10 rounded-lg border border-[#30303b] bg-[#0b0b11] px-3 text-xs outline-none focus:border-violet-500"
                  />
                  <button
                    type="button"
                    onClick={exportCSV}
                    disabled={filteredResults.length === 0}
                    className="h-10 rounded-lg border border-[#383344] px-4 text-xs font-semibold text-violet-300 transition hover:bg-violet-500/10 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Export CSV ?
                  </button>
                </div>
              </div>

              {loading ? (
                <div className="flex flex-col items-center justify-center px-5 py-20 text-center">
                  <div className="h-9 w-9 animate-spin rounded-full border-2 border-violet-500/20 border-t-violet-500" />
                  <p className="mt-5 text-sm font-medium">
                    Searching business directories
                  </p>
                  <p className="mt-2 text-xs text-zinc-500">
                    This may take a little while depending on the location.
                  </p>
                </div>
              ) : filteredResults.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[950px] text-left">
                    <thead className="bg-[#0d0d13] text-[10px] uppercase tracking-wider text-zinc-500">
                      <tr>
                        <th className="px-6 py-4 font-medium">Business</th>
                        <th className="px-6 py-4 font-medium">Location</th>
                        <th className="px-6 py-4 font-medium">Phone</th>
                        <th className="px-6 py-4 font-medium">Website</th>
                        <th className="px-6 py-4 font-medium">Source</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#252530]">
                      {filteredResults.map((business, index) => (
                        <tr
                          key={`${business.sourceUrl}-${index}`}
                          className="transition hover:bg-white/[0.02]"
                        >
                          <td className="px-6 py-5">
                            <div className="max-w-[230px] truncate text-sm font-medium text-zinc-200">
                              {business.name}
                            </div>
                            <div className="mt-1 text-[11px] text-zinc-600">
                              Business lead
                            </div>
                          </td>
                          <td className="px-6 py-5">
                            <div className="max-w-[220px] text-xs text-zinc-300">
                              {business.city || business.address || "—"}
                            </div>
                            <div className="mt-1 text-[11px] text-zinc-600">
                              {[business.state, business.country]
                                .filter(Boolean)
                                .join(", ") || "—"}
                            </div>
                          </td>
                          <td className="px-6 py-5 text-xs text-zinc-400">
                            {business.phone || "Not listed"}
                          </td>
                          <td className="px-6 py-5 text-xs">
                            {business.website ? (
                              <a
                                href={business.website}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-violet-400 hover:text-violet-300"
                              >
                                Visit website ?
                              </a>
                            ) : (
                              <span className="text-zinc-600">Not listed</span>
                            )}
                          </td>
                          <td className="px-6 py-5 text-xs">
                            {business.sourceUrl ? (
                              <a
                                href={business.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-zinc-400 hover:text-white"
                              >
                                {business.sourceName || "Directory"} ?
                              </a>
                            ) : (
                              <span className="text-zinc-600">—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="px-5 py-16 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#30303b] bg-[#0b0b11] text-xl text-zinc-500">
                    ?
                  </div>
                  <h3 className="mt-4 text-sm font-semibold">
                    {hasSearched ? "No businesses found" : "No discovery results yet"}
                  </h3>
                  <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-zinc-500">
                    {hasSearched
                      ? "Try another industry or location. The availability of public business listings varies by area."
                      : "Configure your industry and location above, then start your first business discovery."}
                  </p>
                </div>
              )}

              <div className="flex flex-col gap-2 border-t border-[#252530] px-5 py-4 text-[11px] text-zinc-600 sm:flex-row sm:items-center sm:justify-between sm:px-7">
                <span>
                  Showing {filteredResults.length} of {results.length} businesses
                </span>
                <span>LeadForge · Public directory discovery</span>
              </div>
            </div>

            <footer className="py-8 text-center text-[11px] text-zinc-700">
              LeadForge Business Intelligence · Built for smarter prospecting
            </footer>
          </div>
        </section>
      </div>
    </main>
  );
}
