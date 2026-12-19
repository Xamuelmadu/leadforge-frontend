"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");

function getApiBase() {
  if (!API_URL) return "";
  return `${API_URL}${API_URL.endsWith("/api") ? "" : "/api"}`;
}

const services = [
  {
    value: "BUSINESS_OS",
    label: "Business OS",
    description:
      "Operational management, workflow automation, CRM and business visibility.",
  },
  {
    value: "AI_AUTOMATION",
    label: "AI Automation",
    description:
      "Automate repetitive administrative tasks, follow-ups and customer processes.",
  },
  {
    value: "WEBSITE_DEVELOPMENT",
    label: "Website Development",
    description:
      "Find businesses that could benefit from a stronger website or digital presence.",
  },
  {
    value: "DIGITAL_MARKETING",
    label: "Digital Marketing",
    description:
      "Find businesses that could benefit from improved marketing and customer acquisition.",
  },
];

const segments = [
  { value: "", label: "All eligible segments" },
  { value: "BUSINESS_OS", label: "Business OS opportunities" },
  { value: "AI_AUTOMATION", label: "AI Automation opportunities" },
  { value: "WEBSITE_DEVELOPMENT", label: "Website Development opportunities" },
  { value: "DIGITAL_MARKETING", label: "Digital Marketing opportunities" },
  { value: "MULTI_SERVICE_OPPORTUNITY", label: "Multi-service opportunities" },
  { value: "NURTURE", label: "Nurture" },
];

type CreateCampaignResponse = {
  success?: boolean;
  message?: string;
  campaign?: {
    id: string;
    name: string;
    totalRecipients: number;
    status: string;
  };
};

export default function NewCampaignPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [service, setService] = useState("BUSINESS_OS");
  const [targetSegment, setTargetSegment] = useState("");
  const [minLeadScore, setMinLeadScore] = useState(65);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");

    if (!API_URL) {
      setError("NEXT_PUBLIC_API_URL is not configured.");
      return;
    }

    if (!name.trim()) {
      setError("Please enter a campaign name.");
      return;
    }

    if (minLeadScore < 0 || minLeadScore > 100) {
      setError("Lead score must be between 0 and 100.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${getApiBase()}/campaigns`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || undefined,
          service,
          targetSegment: targetSegment || undefined,
          minLeadScore,
        }),
      });

      const data = (await response.json()) as CreateCampaignResponse;

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to create campaign. Please try again."
        );
      }

      if (!data.campaign?.id) {
        throw new Error(
          "Campaign creation response did not contain a campaign ID."
        );
      }

      router.push(`/campaigns/${data.campaign.id}`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while creating the campaign."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-900">
      <div className="flex min-h-screen">
        <aside className="hidden w-[250px] shrink-0 flex-col bg-[#102c62] px-5 py-7 text-white lg:flex">
          <div className="mb-12">
            <h1 className="text-2xl font-bold tracking-tight">LeadForge</h1>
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
          </nav>

          <div className="mt-auto rounded-xl border border-white/10 bg-white/5 p-4">
            <p className="text-xs font-semibold text-white">
              Outreach control
            </p>
            <p className="mt-2 text-xs leading-5 text-blue-200">
              Campaigns require manual review and recipient approval before
              emails can be sent.
            </p>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-5 py-7 sm:px-8 lg:px-10">
          <div className="mx-auto max-w-4xl">
            <div className="mb-8">
              <a
                href="/campaigns"
                className="text-sm font-medium text-blue-700 hover:underline"
              >
                ← Back to campaigns
              </a>

              <div className="mt-6">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">
                  Campaign management
                </p>
                <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                  Create campaign
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                  Define your outreach campaign. LeadForge will identify
                  qualified prospects from your existing analyzed leads.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                <div className="mb-6">
                  <h3 className="text-lg font-bold text-slate-900">
                    Campaign details
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Give your campaign a clear name and description.
                  </p>
                </div>

                <div className="space-y-5">
                  <div>
                    <label
                      htmlFor="campaignName"
                      className="mb-2 block text-sm font-semibold text-slate-700"
                    >
                      Campaign name
                    </label>
                    <input
                      id="campaignName"
                      type="text"
                      required
                      maxLength={120}
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      placeholder="e.g. Business OS - US Service Businesses"
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="campaignDescription"
                      className="mb-2 block text-sm font-semibold text-slate-700"
                    >
                      Description
                      <span className="ml-2 font-normal text-slate-400">
                        Optional
                      </span>
                    </label>
                    <textarea
                      id="campaignDescription"
                      rows={4}
                      maxLength={1000}
                      value={description}
                      onChange={(event) => setDescription(event.target.value)}
                      placeholder="Describe the purpose and target audience of this campaign..."
                      className="w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                    />
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                <div className="mb-6">
                  <h3 className="text-lg font-bold text-slate-900">
                    Outreach service
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Choose the service this campaign will promote.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {services.map((item) => {
                    const selected = service === item.value;

                    return (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => setService(item.value)}
                        className={`rounded-xl border p-4 text-left transition ${
                          selected
                            ? "border-blue-600 bg-blue-50 ring-2 ring-blue-100"
                            : "border-slate-200 bg-white hover:border-blue-300"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-sm font-bold text-slate-900">
                            {item.label}
                          </span>
                          <span
                            className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                              selected
                                ? "border-blue-600 bg-blue-600 text-white"
                                : "border-slate-300"
                            }`}
                          >
                            {selected && <span className="text-xs">✓</span>}
                          </span>
                        </div>
                        <p className="mt-2 text-xs leading-5 text-slate-500">
                          {item.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                <div className="mb-6">
                  <h3 className="text-lg font-bold text-slate-900">
                    Lead targeting
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Control which analyzed leads qualify for this campaign.
                  </p>
                </div>

                <div className="grid gap-6 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="minLeadScore"
                      className="mb-2 block text-sm font-semibold text-slate-700"
                    >
                      Minimum lead score
                    </label>

                    <div className="flex items-center gap-3">
                      <input
                        id="minLeadScore"
                        type="number"
                        min={0}
                        max={100}
                        value={minLeadScore}
                        onChange={(event) =>
                          setMinLeadScore(Number(event.target.value))
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                      />
                      <span className="font-semibold text-slate-500">/100</span>
                    </div>

                    <p className="mt-2 text-xs leading-5 text-slate-400">
                      Only leads meeting or exceeding this score will qualify.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="targetSegment"
                      className="mb-2 block text-sm font-semibold text-slate-700"
                    >
                      Audience segment
                    </label>

                    <select
                      id="targetSegment"
                      value={targetSegment}
                      onChange={(event) => setTargetSegment(event.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                    >
                      {segments.map((segment) => (
                        <option key={segment.value} value={segment.value}>
                          {segment.label}
                        </option>
                      ))}
                    </select>

                    <p className="mt-2 text-xs leading-5 text-slate-400">
                      Leave this set to all eligible segments to avoid
                      restricting the audience by segment.
                    </p>
                  </div>
                </div>
              </section>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  {error}
                </div>
              )}

              <div className="flex flex-col-reverse justify-between gap-3 sm:flex-row sm:items-center">
                <a
                  href="/campaigns"
                  className="rounded-xl border border-slate-200 bg-white px-6 py-3 text-center text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  Cancel
                </a>

                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-xl bg-blue-700 px-7 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? "Creating campaign..." : "Create campaign"}
                </button>
              </div>
            </form>

            <p className="mt-8 text-center text-xs text-slate-400">
              Creating a campaign does not send emails. Recipients must be
              reviewed and approved separately.
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}