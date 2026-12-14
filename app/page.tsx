
import Link from "next/link";

const discoveryOptions = [
  {
    title: "Physical Business Discovery",
    description:
      "Find real-world businesses by industry and location. Discover local companies, their websites, phone numbers and business details.",
    href: "/physical",
    label: "Explore physical businesses",
    icon: "⌖",
    tag: "LOCATION-BASED DISCOVERY",
    features: [
      "Google Places and OpenStreetMap",
      "City, state and country targeting",
      "Business websites and phone numbers",
    ],
    accent: "blue",
  },
  {
    title: "Online Business Discovery",
    description:
      "Discover companies with an online presence using web search. Identify potential prospects and their official business websites.",
    href: "/online",
    label: "Explore online businesses",
    icon: "◎",
    tag: "WEB-BASED DISCOVERY",
    features: [
      "Web search discovery",
      "Industry-based company targeting",
      "Official website identification",
    ],
    accent: "indigo",
  },
];

const workspaceFeatures = [
  {
    icon: "▤",
    title: "Lead Database",
    description:
      "Build and manage a centralized database of discovered businesses.",
    status: "Coming next",
  },
  {
    icon: "◷",
    title: "Search History",
    description:
      "Review previous discovery jobs and track their progress.",
    status: "Coming next",
  },
  {
    icon: "✉",
    title: "Email Enrichment",
    description:
      "Extract business contact emails from discovered websites.",
    status: "Background processing",
  },
];

export default function Home() {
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

            <Link
              href="/"
              className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/15 px-4 py-3.5 text-sm font-semibold text-white shadow-sm"
            >
              <span className="text-lg">⌂</span>
              Overview
            </Link>

            <Link
              href="/physical"
              className="mt-2 flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm text-blue-100/75 transition hover:bg-white/10 hover:text-white"
            >
              <span className="text-lg">⌖</span>
              Physical Discovery
            </Link>

            <Link
              href="/online"
              className="mt-2 flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm text-blue-100/75 transition hover:bg-white/10 hover:text-white"
            >
              <span className="text-lg">◎</span>
              Online Discovery
            </Link>

            <div className="mt-2 flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm text-blue-100/50">
              <span className="text-lg">▤</span>
              Lead Database
              <span className="ml-auto text-[9px] font-bold uppercase tracking-wider text-blue-200/50">
                Soon
              </span>
            </div>

            <div className="mt-2 flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm text-blue-100/50">
              <span className="text-lg">◷</span>
              Search History
              <span className="ml-auto text-[9px] font-bold uppercase tracking-wider text-blue-200/50">
                Soon
              </span>
            </div>

            <p className="mb-4 mt-10 px-3 text-[10px] font-bold uppercase tracking-[2px] text-blue-200/50">
              Account
            </p>

            <div className="flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm text-blue-100/50">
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
              Workspace available
            </div>
          </div>
        </aside>

        {/* MAIN CONTENT */}
        <section className="min-w-0 flex-1">
          <header className="flex min-h-[82px] items-center justify-between border-b border-slate-200 bg-white px-5 sm:px-8">
            <div>
              <div className="text-sm font-bold text-slate-900">
                Workspace Overview
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Your central hub for business discovery and lead generation.
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              LeadForge Workspace
            </div>
          </header>

          <div className="mx-auto max-w-[1500px] px-5 py-8 sm:px-8 lg:px-10">
            {/* INTRO */}
            <div className="mb-9">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-[1.5px] text-blue-700">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                Business intelligence platform
              </div>

              <h1 className="mt-5 text-3xl font-bold tracking-tight text-[#102c62] sm:text-[40px]">
                Find businesses. Discover opportunities.
              </h1>

              <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-500">
                LeadForge helps you discover businesses across industries,
                identify their online presence, extract contact information
                and build a targeted prospect database.
              </p>
            </div>

            {/* QUICK STATS / CAPABILITIES */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <OverviewCard
                icon="⌖"
                title="Physical Discovery"
                description="Location-based business discovery"
              />

              <OverviewCard
                icon="◎"
                title="Online Discovery"
                description="Web-based company discovery"
              />

              <OverviewCard
                icon="✉"
                title="Email Enrichment"
                description="Website contact extraction"
              />

              <OverviewCard
                icon="▤"
                title="Lead Database"
                description="Centralized prospect management"
              />
            </div>

            {/* DISCOVERY ENGINES */}
            <div className="mt-10">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#102c62]">
                    Start discovering
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Choose the discovery method that matches your target
                    businesses.
                  </p>
                </div>

                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Discovery engines
                </span>
              </div>

              <div className="grid gap-5 xl:grid-cols-2">
                {discoveryOptions.map((option) => (
                  <div
                    key={option.href}
                    className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_8px_35px_rgba(15,44,98,0.035)] transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-[0_15px_40px_rgba(15,44,98,0.08)]"
                  >
                    <div className="p-6 sm:p-8">
                      <div className="flex items-start justify-between gap-4">
                        <div
                          className={`flex h-14 w-14 items-center justify-center rounded-2xl text-2xl font-bold ${
                            option.accent === "blue"
                              ? "bg-blue-50 text-blue-700"
                              : "bg-indigo-50 text-indigo-700"
                          }`}
                        >
                          {option.icon}
                        </div>

                        <span className="rounded-full border border-slate-100 bg-slate-50 px-3 py-1.5 text-[9px] font-bold tracking-[1.2px] text-slate-500">
                          {option.tag}
                        </span>
                      </div>

                      <h3 className="mt-7 text-xl font-bold tracking-tight text-[#102c62]">
                        {option.title}
                      </h3>

                      <p className="mt-3 max-w-xl text-sm leading-7 text-slate-500">
                        {option.description}
                      </p>

                      <div className="mt-6 space-y-3">
                        {option.features.map((feature) => (
                          <div
                            key={feature}
                            className="flex items-center gap-3 text-xs text-slate-600"
                          >
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-50 text-[10px] font-bold text-emerald-600">
                              ✓
                            </span>
                            {feature}
                          </div>
                        ))}
                      </div>

                      <Link
                        href={option.href}
                        className="mt-8 inline-flex min-h-[48px] w-full items-center justify-center gap-3 rounded-xl bg-[#1555bd] px-6 text-sm font-bold text-white shadow-lg shadow-blue-900/10 transition hover:bg-[#10479f] group-hover:shadow-xl"
                      >
                        {option.label}
                        <span className="text-lg">→</span>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* WORKSPACE MODULES */}
            <div className="mt-11">
              <div className="mb-5">
                <h2 className="text-lg font-bold text-[#102c62]">
                  Your workspace
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  The tools that support your lead generation workflow.
                </p>
              </div>

              <div className="grid gap-4 lg:grid-cols-3">
                {workspaceFeatures.map((feature) => (
                  <div
                    key={feature.title}
                    className="rounded-2xl border border-slate-200 bg-white p-6"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-xl text-blue-700">
                        {feature.icon}
                      </div>

                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[9px] font-bold text-slate-500">
                        {feature.status}
                      </span>
                    </div>

                    <h3 className="mt-5 text-sm font-bold text-slate-800">
                      {feature.title}
                    </h3>

                    <p className="mt-2 text-xs leading-6 text-slate-500">
                      {feature.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* WORKFLOW */}
            <div className="mt-10 rounded-2xl border border-blue-100 bg-gradient-to-r from-[#102c62] to-[#174c99] p-6 text-white sm:p-8">
              <div className="max-w-3xl">
                <div className="text-[10px] font-bold uppercase tracking-[2px] text-blue-200">
                  LeadForge workflow
                </div>

                <h2 className="mt-3 text-xl font-bold">
                  From business discovery to actionable leads.
                </h2>

                <p className="mt-2 text-sm leading-7 text-blue-100/75">
                  Discover companies, identify their websites, extract
                  available contact emails and organize the results into a
                  prospect database.
                </p>
              </div>

              <div className="mt-8 grid gap-5 sm:grid-cols-4">
                {[
                  ["01", "Discover", "Find relevant businesses"],
                  ["02", "Identify", "Locate official websites"],
                  ["03", "Enrich", "Extract contact information"],
                  ["04", "Organize", "Build your lead database"],
                ].map(([number, title, description]) => (
                  <div key={number} className="border-l border-white/20 pl-4">
                    <div className="text-xs font-bold text-blue-200">
                      {number}
                    </div>
                    <div className="mt-2 text-sm font-bold">{title}</div>
                    <div className="mt-1 text-xs leading-5 text-blue-100/65">
                      {description}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* FOOTER */}
            <footer className="py-8 text-center text-[10px] text-slate-400">
              LeadForge — Discover smarter. Build stronger pipelines.
            </footer>
          </div>
        </section>
      </div>
    </main>
  );
}

function OverviewCard({
  icon,
  title,
  description,
}: {
  icon: string;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_5px_20px_rgba(15,44,98,0.025)]">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-500">
          {title}
        </span>
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-lg font-bold text-blue-700">
          {icon}
        </span>
      </div>

      <div className="mt-4 text-xs leading-5 text-slate-400">
        {description}
      </div>
    </div>
  );
}
