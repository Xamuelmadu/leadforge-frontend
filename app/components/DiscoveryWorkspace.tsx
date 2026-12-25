"use client";

import React, { FormEvent, useEffect, useMemo, useState } from "react";

type DiscoveryType = "PHYSICAL" | "ONLINE";

type BusinessEmail = {
  id: string;
  email: string;
  isPublicContact?: boolean;
  type?: string;
  verification?: string;
  isPrimary?: boolean;
};

type LeadAnalysis = {
  status: string;
  category?: string | null;
  subcategory?: string | null;
  confidence?: number | null;
  businessQualityScore?: number | null;
  commercialOpportunityScore?: number | null;
  serviceFitScore?: number | null;
  commercialRelevanceScore?: number | null;
  serviceFitBreakdown?: Record<string, number> | null;
  serviceEvidence?: Record<string, string> | null;
  recommendedServices?: string[] | null;
  qualificationReason?: string | null;
  outreachAngle?: string | null;
  campaignEligible?: boolean;
  campaignEligibilityReason?: string | null;
  audienceSegment?: string | null;
  errorMessage?: string | null;
  analyzedAt?: string | null;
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
  leadAnalysis?: LeadAnalysis | null;
};

type DiscoveryJob = {
  id: string;
  status: string;
  totalDiscovered: number;
  industry: string;
  discoveryType: DiscoveryType;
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
  enrichment?: {
    queued: number;
    skippedWithoutWebsite: number;
  };
};

type EnrichmentProgress = {
  totalTasks: number;
  pending: number;
  processing: number;
  completed: number;
  failed: number;
  skipped: number;
  finished: boolean;
};

type JobResultsResponse = {
  success: boolean;
  job: DiscoveryJob;
  businesses: Business[];
  enrichment?: Partial<EnrichmentProgress> & {
    total?: number;
  };
  progress?: Partial<EnrichmentProgress> & {
    total?: number;
    businessesWithoutWebsites?: number;
  };
};

type AnalysisBatchResponse = {
  success: boolean;
  jobId: string;
  requested: number;
  processed: number;
  successful: number;
  failed: number;
  results?: Array<{
    businessId: string;
    businessName: string;
    success: boolean;
    error?: string;
  }>;
  message?: string;
};

type Props = {
  discoveryType: DiscoveryType;
};

type Campaign = {
  id: string;
  tier?: "STANDARD" | "LOW";
  name: string;
  service: string;
  status: string;
  minLeadScore: number;
  totalRecipients: number;
};

type CampaignsResponse = {
  success: boolean;
  count: number;
  campaigns: Campaign[];
};

type AddCallingResponse = {
  success: boolean;
  requested?: number;
  added?: number;
  skipped?: number;
  requestedBusinesses?: number;
  addedLeads?: number;
  skippedBusinesses?: number;
  message?: string;
};

type AddManualEmailsResponse = {
  success: boolean;
  campaignId: string;
  requestedEmails?: number;
  addedRecipients?: number;
  skippedRecipients?: number;
  requested?: number;
  added?: number;
  skipped?: number;
  skippedReasons?: Record<string, number>;
  message?: string;
};

type AddRecipientsResponse = {
  success: boolean;
  campaignId: string;
  requestedBusinesses: number;
  addedRecipients: number;
  skippedRecipients: number;
  skipped: {
    notEligible: number;
    serviceFitTooLow: number;
    missingPublicEmail: number;
    suppressedEmail: number;
    alreadyAdded: number;
  };
  message: string;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");

const physicalSuggestions = [
  "Cleaning Services",
  "Dentists",
  "Restaurants",
  "Hotels",
  "Pharmacies",
  "Supermarkets",
  "Bakeries",
  "Law Firms",
  "Accounting Firms",
  "Plumbers",
  "Electricians",
  "Real Estate Agencies",
  "Gyms",
  "Beauty Salons",
  "Veterinary Clinics",
  "Solar Companies",
];

const onlineSuggestions = [
  "SaaS",
  "Software Companies",
  "AI Companies",
  "Digital Marketing Agencies",
  "E-commerce Stores",
  "Web Development Agencies",
  "Cybersecurity Companies",
  "Online Education Platforms",
  "Recruitment Agencies",
  "IT Support Companies",
  "Accounting Firms",
  "Consulting Firms",
];

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-blue-300 focus:border-blue-600 focus:ring-4 focus:ring-blue-100";

function getEndpoint() {
  if (!API_URL) return "";

  return `${API_URL}${API_URL.endsWith("/api") ? "" : "/api"}/discovery/search`;
}

function getDiscoveryAnalysisEndpoint(jobId: string) {
  if (!API_URL) return "";

  const base = API_URL.endsWith("/api")
    ? API_URL
    : `${API_URL}/api`;

  return `${base}/ai/discovery/${encodeURIComponent(jobId)}/analyze`;
}

function getJobResultsEndpoint(jobId: string) {
  if (!API_URL) return "";

  const base = API_URL.endsWith("/api")
    ? API_URL
    : `${API_URL}/api`;

  return `${base}/discovery/jobs/${encodeURIComponent(jobId)}`;
}

function getEmail(business: Business) {
  return (
    business.emails?.find((item) => item.isPrimary)?.email ||
    business.emails?.[0]?.email ||
    business.email ||
    ""
  );
}

function getWebsiteLabel(business: Business) {
  if (business.websiteDomain) return business.websiteDomain;

  if (!business.website) return "";

  try {
    return new URL(business.website).hostname.replace(/^www\./, "");
  } catch {
    return business.website;
  }
}

function formatStatus(status?: string) {
  return status?.toLowerCase().replace(/_/g, " ") || "Pending";
}

/**
 * The discovery API has used both `enrichment` and `progress` for task
 * statistics. Normalize either response shape before updating the UI.
 */
function normalizeEnrichmentProgress(
  data: JobResultsResponse
): EnrichmentProgress {
  const source = data.enrichment ?? data.progress ?? {};

  const pending = Number(source.pending ?? 0);
  const processing = Number(source.processing ?? 0);
  const completed = Number(source.completed ?? 0);
  const failed = Number(source.failed ?? 0);
  const skipped = Number(source.skipped ?? 0);
  const totalTasks = Number(
    source.totalTasks ?? source.total ?? pending + processing + completed + failed
  );

  return {
    totalTasks,
    pending,
    processing,
    completed,
    failed,
    skipped,
    finished:
      typeof source.finished === "boolean"
        ? source.finished
        : pending === 0 && processing === 0,
  };
}

export default function DiscoveryWorkspace({ discoveryType }: Props) {
  const isPhysical = discoveryType === "PHYSICAL";
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [industry, setIndustry] = useState(
    isPhysical ? "Cleaning Services" : "SaaS"
  );
  const [country, setCountry] = useState("United States");
  const [state, setState] = useState("");
  const [city, setCity] = useState("");
  const [targetLeads, setTargetLeads] = useState(100);

  const [results, setResults] = useState<Business[]>([]);
  const [job, setJob] = useState<DiscoveryJob | null>(null);
  const [enrichmentProgress, setEnrichmentProgress] =
    useState<EnrichmentProgress | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisMessage, setAnalysisMessage] = useState("");
  const [analysisError, setAnalysisError] = useState("");
  const [analysisProgress, setAnalysisProgress] = useState({
    processed: 0,
    successful: 0,
    failed: 0,
  });

  // Campaign handoff state
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedCampaignId, setSelectedCampaignId] = useState("");
  const [selectedBusinessIds, setSelectedBusinessIds] = useState<string[]>([]);
  // Calling handoff is intentionally independent of campaign selection.
  const [selectedCallingBusinessIds, setSelectedCallingBusinessIds] = useState<string[]>([]);
  const [addingToCalling, setAddingToCalling] = useState(false);
  const [callingError, setCallingError] = useState("");
  const [callingMessage, setCallingMessage] = useState("");
  const [callingResult, setCallingResult] = useState<AddCallingResponse | null>(null);
  const [campaignsLoading, setCampaignsLoading] = useState(false);
  const [addingToCampaign, setAddingToCampaign] = useState(false);
  const [campaignError, setCampaignError] = useState("");
  const [campaignMessage, setCampaignMessage] = useState("");
  const [campaignResult, setCampaignResult] =
    useState<AddRecipientsResponse | null>(null);
  // Manual assignment is a separate path for AI-ineligible public email records.
  const [selectedManualCampaignId, setSelectedManualCampaignId] = useState("");
  const [selectedManualEmailIds, setSelectedManualEmailIds] = useState<string[]>([]);
  const [addingManualEmails, setAddingManualEmails] = useState(false);
  const [manualEmailError, setManualEmailError] = useState("");
  const [manualEmailMessage, setManualEmailMessage] = useState("");
  const [manualEmailResult, setManualEmailResult] =
    useState<AddManualEmailsResponse | null>(null);

  const filteredResults = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    if (!term) return results;

    return results.filter((business) =>
      [
        business.name,
        business.website,
        business.websiteDomain,
        business.phone,
        business.address,
        business.city,
        business.state,
        business.country,
        getEmail(business),
        ...(business.emails?.map((item) => item.email) ?? []),
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term))
    );
  }, [results, searchTerm]);

  const eligibleFilteredResults = filteredResults.filter(
    (business) =>
      Boolean(business.id) &&
      business.leadAnalysis?.status === "COMPLETED" &&
      business.leadAnalysis.campaignEligible === true
  );

  const manualEmailOptions = filteredResults.flatMap((business) => {
    if (
      !business.id ||
      business.leadAnalysis?.status !== "COMPLETED" ||
      business.leadAnalysis.campaignEligible === true
    ) {
      return [];
    }

    return (business.emails ?? [])
      .filter((email) => Boolean(email.id) && email.isPublicContact === true)
      .map((email) => ({
        id: email.id,
        email: email.email,
        type: email.type,
        verification: email.verification,
        isPrimary: email.isPrimary,
        businessId: business.id!,
        businessName: business.name,
        website: business.website,
        reason:
          business.leadAnalysis?.campaignEligibilityReason ||
          business.leadAnalysis?.qualificationReason ||
          "Not qualified by AI campaign rules.",
      }));
  });

  const lowTierCampaigns = campaigns.filter(
    (campaign) =>
      campaign.tier === "LOW" &&
      !["COMPLETED", "CANCELLED"].includes(campaign.status)
  );

  useEffect(() => {
    if (!API_URL) {
      setCampaignError("The backend URL is missing. Campaigns cannot be loaded.");
      return;
    }

    let active = true;

    async function loadCampaigns() {
      setCampaignsLoading(true);

      try {
        const base = API_URL!.endsWith("/api") ? API_URL! : `${API_URL}/api`;
        const response = await fetch(`${base}/campaigns`, {
          method: "GET",
          cache: "no-store",
        });
        const data = (await response.json()) as CampaignsResponse;

        if (!response.ok || !data.success) {
          throw new Error("Unable to load campaigns.");
        }

        if (active) {
          setCampaigns(Array.isArray(data.campaigns) ? data.campaigns : []);
        }
      } catch (err) {
        if (active) {
          setCampaignError(
            err instanceof Error ? err.message : "Unable to load campaigns."
          );
        }
      } finally {
        if (active) setCampaignsLoading(false);
      }
    }

    void loadCampaigns();

    return () => {
      active = false;
    };
  }, []);

  const websiteCount = results.filter(
    (business) => business.website || business.websiteDomain
  ).length;

  const emailCount = results.filter(
    (business) =>
      Boolean(getEmail(business)) ||
      Boolean(business.emails?.length)
  ).length;

  const completedCount = results.filter(
    (business) => business.enrichmentStatus === "COMPLETED"
  ).length;

  const analyzedCount = results.filter(
    (business) => business.leadAnalysis?.status === "COMPLETED"
  ).length;
  const eligibleCount = results.filter(
    (business) =>
      business.leadAnalysis?.status === "COMPLETED" &&
      business.leadAnalysis.campaignEligible
  ).length;
  const failedAnalysisCount = results.filter(
    (business) => business.leadAnalysis?.status === "FAILED"
  ).length;
  const canAnalyze = Boolean(
    job?.id && enrichmentProgress?.finished && results.length > 0
  );


useEffect(() => {
 if (!job || !job.id) return;

const jobId: string = job.id;

  let active = true;
  let inFlight = false;
  let interval: ReturnType<typeof setInterval> | undefined;

  async function refreshResults() {
    if (inFlight || !active) return;

    inFlight = true;

    try {
      const response = await fetch(
        getJobResultsEndpoint(jobId),
        {
          method: "GET",
          cache: "no-store",
        }
      );

      if (!response.ok) {
        throw new Error(
          `Unable to refresh discovery results (${response.status}).`
        );
      }

      const data =
        (await response.json()) as JobResultsResponse;

      if (!active || !data.success) return;

      setResults(
        Array.isArray(data.businesses)
          ? data.businesses
          : []
      );

      setJob(data.job);

      const normalizedProgress = normalizeEnrichmentProgress(data);
      setEnrichmentProgress(normalizedProgress);

      if (normalizedProgress.finished && interval) {
        clearInterval(interval);
      }
    } catch (error) {
      console.error(
        "[LeadForge] Failed to refresh enrichment results:",
        error
      );
    } finally {
      inFlight = false;
    }
  }

  void refreshResults();

  interval = setInterval(() => {
    void refreshResults();
  }, 3000);

  return () => {
    active = false;
    if (interval) clearInterval(interval);
  };
}, [job?.id]);


  async function handleDiscovery(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setMessage("");
    setResults([]);
    setJob(null);
    setEnrichmentProgress(null);
    setHasSearched(false);
    setSearchTerm("");
    setAnalysisMessage("");
    setAnalysisError("");
    setAnalysisProgress({ processed: 0, successful: 0, failed: 0 });
    setSelectedBusinessIds([]);
    setSelectedManualEmailIds([]);
    setManualEmailError("");
    setManualEmailMessage("");
    setManualEmailResult(null);
    setSelectedCallingBusinessIds([]);
    setCallingError("");
    setCallingMessage("");
    setCallingResult(null);
    setCampaignError("");
    setCampaignMessage("");
    setCampaignResult(null);

    if (!API_URL) {
      setError(
        "The backend URL is missing. Check NEXT_PUBLIC_API_URL in your frontend environment."
      );
      return;
    }

    if (!industry.trim()) {
      setError("Enter an industry or business category.");
      return;
    }

    if (isPhysical && !city.trim() && !state.trim()) {
      setError("Physical discovery requires a city or state.");
      return;
    }

    if (targetLeads < 1 || targetLeads > 500) {
      setError("Target businesses must be between 1 and 500.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(getEndpoint(), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          discoveryType,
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
          data?.message ||
            `Discovery request failed (${response.status}).`
        );
      }

      const discovery = data as DiscoveryResponse;

      setResults(
        Array.isArray(discovery.businesses)
          ? discovery.businesses
          : []
      );

      setJob(discovery.job ?? null);

      const queuedTasks = discovery.enrichment?.queued ?? 0;

      setEnrichmentProgress({
        totalTasks: queuedTasks,
        pending: queuedTasks,
        processing: 0,
        completed: 0,
        failed: 0,
        skipped: discovery.enrichment?.skippedWithoutWebsite ?? 0,
        finished: queuedTasks === 0,
      });

      setMessage(
        discovery.message || "Discovery completed successfully."
      );
      setHasSearched(true);
    } catch (err) {
      const description =
        err instanceof Error
          ? err.message
          : "An unexpected error occurred.";

      if (description.includes("Failed to fetch")) {
        setError(
          "Unable to connect to the LeadForge backend. Check the API URL and backend CORS configuration."
        );
      } else {
        setError(description);
      }
    } finally {
      setLoading(false);
    }
  }

  async function refreshDiscoveryJob(jobId: string) {
    const response = await fetch(getJobResultsEndpoint(jobId), {
      method: "GET",
      cache: "no-store",
    });

    const data = (await response.json()) as JobResultsResponse & {
      message?: string;
    };

    if (!response.ok || !data.success) {
      throw new Error(
        data.message || `Unable to refresh discovery results (${response.status}).`
      );
    }

    setResults(Array.isArray(data.businesses) ? data.businesses : []);
    setJob(data.job);
    setEnrichmentProgress(normalizeEnrichmentProgress(data));
  }

  async function handleAnalyzeDiscovery() {
    if (!job?.id || !canAnalyze || analysisLoading) return;

    if (!API_URL) {
      setAnalysisError("The backend URL is missing. Check NEXT_PUBLIC_API_URL.");
      return;
    }

    setAnalysisLoading(true);
    setAnalysisError("");
    setAnalysisMessage("Preparing discovered businesses for AI analysis...");
    setAnalysisProgress({ processed: 0, successful: 0, failed: 0 });

    let processed = 0;
    let successful = 0;
    let failed = 0;
    let batches = 0;

    try {
      // Normal analysis always requests offset 0. Analysed records are excluded
      // by the backend, so each subsequent batch picks up the next unanalysed set.
      while (batches < 50) {
        const response = await fetch(getDiscoveryAnalysisEndpoint(job.id), {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            limit: 10,
            forceRefresh: false,
            offset: 0,
          }),
        });

        const data = (await response.json()) as AnalysisBatchResponse;

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || `AI analysis failed (${response.status}).`
          );
        }

        batches += 1;
        processed += data.processed ?? 0;
        successful += data.successful ?? 0;
        failed += data.failed ?? 0;

        setAnalysisProgress({ processed, successful, failed });
        setAnalysisMessage(
          `Analysed ${processed} businesses so far. ${successful} completed successfully; ${failed} failed.`
        );

        await refreshDiscoveryJob(job.id);

        if ((data.processed ?? 0) < 10) break;
      }

      if (batches >= 50 && processed >= 500) {
        setAnalysisMessage(
          `Analysis reached the 500-business batch limit. ${successful} completed successfully; ${failed} failed. Run analysis again if unanalysed businesses remain.`
        );
      } else if (processed === 0) {
        setAnalysisMessage(
          "There are no new businesses awaiting analysis in this discovery job."
        );
      } else {
        setAnalysisMessage(
          `AI analysis finished. ${processed} businesses processed: ${successful} successful and ${failed} failed.`
        );
      }

      await refreshDiscoveryJob(job.id);
    } catch (err) {
      const description =
        err instanceof Error ? err.message : "An unexpected AI analysis error occurred.";
      setAnalysisError(description);
      setAnalysisMessage(
        `Analysis stopped after ${processed} businesses. ${successful} successful; ${failed} failed.`
      );
    } finally {
      setAnalysisLoading(false);
    }
  }

  function toggleBusinessSelection(businessId: string) {
    setSelectedBusinessIds((current) =>
      current.includes(businessId)
        ? current.filter((id) => id !== businessId)
        : [...current, businessId]
    );
  }

  const phoneAvailableResults = filteredResults.filter(
    (business) => Boolean(business.id && business.phone?.trim())
  );

  function toggleCallingBusinessSelection(businessId: string) {
    setSelectedCallingBusinessIds((current) =>
      current.includes(businessId)
        ? current.filter((id) => id !== businessId)
        : [...current, businessId]
    );
  }

  function toggleAllCallingBusinesses() {
    const callingIds = phoneAvailableResults
      .map((business) => business.id)
      .filter((id): id is string => Boolean(id));

    const allSelected =
      callingIds.length > 0 &&
      callingIds.every((id) => selectedCallingBusinessIds.includes(id));

    setSelectedCallingBusinessIds((current) =>
      allSelected
        ? current.filter((id) => !callingIds.includes(id))
        : [...new Set([...current, ...callingIds])]
    );
  }

  async function handleAddToCalling() {
    if (selectedCallingBusinessIds.length === 0) {
      setCallingError("Select at least one business with a phone number.");
      return;
    }

    if (!API_URL) {
      setCallingError("The backend URL is missing. Check NEXT_PUBLIC_API_URL.");
      return;
    }

    setAddingToCalling(true);
    setCallingError("");
    setCallingMessage("");
    setCallingResult(null);

    try {
      const base = API_URL.endsWith("/api") ? API_URL : `${API_URL}/api`;
      const response = await fetch(`${base}/calling`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessIds: selectedCallingBusinessIds }),
      });

      const data = (await response.json()) as AddCallingResponse & {
        data?: AddCallingResponse;
        message?: string;
      };
      const result = data.data ?? data;

      if (!response.ok || result.success === false) {
        throw new Error(
          result.message || data.message || "Unable to add businesses to the Calling list."
        );
      }

      setCallingResult(result);
      setCallingMessage(
        result.message ||
          `Calling list updated. ${result.added ?? result.addedLeads ?? 0} businesses added.`
      );
      setSelectedCallingBusinessIds([]);
    } catch (err) {
      setCallingError(
        err instanceof Error
          ? err.message
          : "Unable to add businesses to the Calling list."
      );
    } finally {
      setAddingToCalling(false);
    }
  }

  function toggleAllEligibleBusinesses() {
    const eligibleIds = eligibleFilteredResults
      .map((business) => business.id)
      .filter((id): id is string => Boolean(id));

    const allSelected =
      eligibleIds.length > 0 &&
      eligibleIds.every((id) => selectedBusinessIds.includes(id));

    setSelectedBusinessIds((current) =>
      allSelected
        ? current.filter((id) => !eligibleIds.includes(id))
        : [...new Set([...current, ...eligibleIds])]
    );
  }

  function toggleManualEmailSelection(emailId: string) {
    setSelectedManualEmailIds((current) =>
      current.includes(emailId)
        ? current.filter((id) => id !== emailId)
        : [...current, emailId]
    );
  }

  function toggleAllManualEmails() {
    const availableIds = manualEmailOptions.map((item) => item.id);
    const allSelected =
      availableIds.length > 0 &&
      availableIds.every((id) => selectedManualEmailIds.includes(id));

    setSelectedManualEmailIds((current) =>
      allSelected
        ? current.filter((id) => !availableIds.includes(id))
        : [...new Set([...current, ...availableIds])]
    );
  }

  async function handleAddManualEmailsToCampaign() {
    if (!selectedManualCampaignId) {
      setManualEmailError("Select a LOW-tier campaign first.");
      return;
    }

    if (selectedManualEmailIds.length === 0) {
      setManualEmailError("Select at least one public email address.");
      return;
    }

    if (!API_URL) {
      setManualEmailError("The backend URL is missing.");
      return;
    }

    setAddingManualEmails(true);
    setManualEmailError("");
    setManualEmailMessage("");
    setManualEmailResult(null);

    try {
      const base = API_URL.endsWith("/api") ? API_URL : `${API_URL}/api`;
      const response = await fetch(
        `${base}/campaigns/${encodeURIComponent(selectedManualCampaignId)}/manual-emails`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ emailIds: selectedManualEmailIds }),
        }
      );

      const data = (await response.json()) as AddManualEmailsResponse & {
        data?: AddManualEmailsResponse;
        message?: string;
      };
      const result = data.data ?? data;

      if (!response.ok || result.success === false) {
        throw new Error(
          result.message || data.message || "Unable to manually add selected emails."
        );
      }

      setManualEmailResult(result);
      setManualEmailMessage(
        result.message ||
          `${result.addedRecipients ?? result.added ?? 0} email(s) added to the LOW-tier campaign.`
      );
      setSelectedManualEmailIds([]);

      const campaignResponse = await fetch(`${base}/campaigns`, {
        method: "GET",
        cache: "no-store",
      });
      const campaignData = (await campaignResponse.json()) as CampaignsResponse;
      if (campaignResponse.ok && campaignData.success) {
        setCampaigns(Array.isArray(campaignData.campaigns) ? campaignData.campaigns : []);
      }
    } catch (err) {
      setManualEmailError(
        err instanceof Error ? err.message : "Unable to manually add selected emails."
      );
    } finally {
      setAddingManualEmails(false);
    }
  }

  async function handleAddToCampaign() {
    if (!selectedCampaignId) {
      setCampaignError("Select an existing campaign first.");
      return;
    }

    if (selectedBusinessIds.length === 0) {
      setCampaignError("Select at least one AI-eligible business.");
      return;
    }

    if (!API_URL) {
      setCampaignError("The backend URL is missing.");
      return;
    }

    setAddingToCampaign(true);
    setCampaignError("");
    setCampaignMessage("");
    setCampaignResult(null);

    try {
      const base = API_URL.endsWith("/api") ? API_URL : `${API_URL}/api`;
      const response = await fetch(
        `${base}/campaigns/${encodeURIComponent(selectedCampaignId)}/recipients`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ businessIds: selectedBusinessIds }),
        }
      );

      const data = (await response.json()) as AddRecipientsResponse & {
        message?: string;
      };

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to add prospects to campaign.");
      }

      setCampaignResult(data);
      setCampaignMessage(data.message);
      setSelectedBusinessIds([]);

      // Refresh campaign recipient totals after the handoff.
      const campaignResponse = await fetch(`${base}/campaigns`, {
        method: "GET",
        cache: "no-store",
      });
      const campaignData = (await campaignResponse.json()) as CampaignsResponse;

      if (campaignResponse.ok && campaignData.success) {
        setCampaigns(
          Array.isArray(campaignData.campaigns) ? campaignData.campaigns : []
        );
      }
    } catch (err) {
      setCampaignError(
        err instanceof Error
          ? err.message
          : "Unable to add prospects to campaign."
      );
    } finally {
      setAddingToCampaign(false);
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
      "Discovery Type",
      "Source",
      "Source URL",
    ];

    const rows = filteredResults.map((business) => [
      business.name,
      business.website || "",
      business.emails?.map((item) => item.email).join("; ") ||
        getEmail(business),
      business.phone ||
      business.address || "",
      business.city || "",
      business.state || "",
      business.country || "",
      String(business.leadScore ?? ""),
      business.enrichmentStatus || "",
      discoveryType,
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
    link.download = `leadforge-${discoveryType.toLowerCase()}-leads-${Date.now()}.csv`;
    link.click();

    URL.revokeObjectURL(url);
  }

  const suggestions = isPhysical
    ? physicalSuggestions
    : onlineSuggestions;

  return (
    <main className="min-h-screen bg-[#f5f8ff] text-slate-900">
      <div className="flex min-h-screen">
        {/* SIDEBAR */}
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
              Discovery
            </p>

            <a
              href="/"
              className="mb-2 flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm text-blue-100/70 transition hover:bg-white/10 hover:text-white"
            >
              <UiIcon name="dashboard" />
              Overview
            </a>

            <a
              href="/physical"
              className={`mb-2 flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm transition ${
                isPhysical
                  ? "border border-white/10 bg-white/15 font-semibold text-white"
                  : "text-blue-100/70 hover:bg-white/10 hover:text-white"
              }`}
            >
              <UiIcon name="map" />
              Physical businesses
            </a>

            <a
              href="/online"
              className={`mb-2 flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm transition ${
                !isPhysical
                  ? "border border-white/10 bg-white/15 font-semibold text-white"
                  : "text-blue-100/70 hover:bg-white/10 hover:text-white"
              }`}
            >
              <UiIcon name="globe" />
              Online businesses
            </a>

            <p className="mb-4 mt-10 px-3 text-[10px] font-bold uppercase tracking-[2px] text-blue-200/50">
              Workspace
            </p>

            <a
              href="/campaigns"
              className="mb-2 flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm text-blue-100/70 transition hover:bg-white/10 hover:text-white"
            >
              <UiIcon name="mail" />
              Campaigns
            </a>

            <a
              href="/calling"
              className="mb-2 flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm text-blue-100/70 transition hover:bg-white/10 hover:text-white"
            >
              <UiIcon name="phone" />
              Calling
            </a>

            <div className="flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm text-blue-100/50">
              <UiIcon name="database" />
              Lead database
              <span className="ml-auto text-[9px]">Soon</span>
            </div>

            <div className="mt-2 flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm text-blue-100/50">
              <UiIcon name="history" />
              Search history
              <span className="ml-auto text-[9px]">Soon</span>
            </div>
          </div>

          <div className="mt-auto border-t border-white/10 p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-400/20 text-sm font-bold">                LF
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

        {/* MOBILE NAVIGATION DRAWER */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Main navigation">
            <button
              type="button"
              aria-label="Close navigation menu"
              className="absolute inset-0 bg-slate-950/55"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative z-10 flex h-full w-[min(82vw,300px)] flex-col bg-[#102c62] text-white shadow-2xl">
              <div className="flex h-[82px] items-center justify-between border-b border-white/10 px-5">
                <a href="/" className="flex items-center gap-3" onClick={() => setMobileMenuOpen(false)}>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-xl font-black text-[#1555bd]">L</span>
                  <span>
                    <span className="block text-xl font-bold tracking-tight">LeadForge</span>
                    <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-[2px] text-blue-200/70">Business intelligence</span>
                  </span>
                </a>
                <button type="button" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu" className="rounded-lg p-2 text-blue-100 hover:bg-white/10">
                  <UiIcon name="close" />
                </button>
              </div>

              <nav className="flex-1 overflow-y-auto px-4 py-7">
                <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[2px] text-blue-200/50">Discovery</p>
                <a href="/" onClick={() => setMobileMenuOpen(false)} className="mb-2 flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm text-blue-100/80 transition hover:bg-white/10 hover:text-white"><UiIcon name="dashboard" />Overview</a>
                <a href="/physical" onClick={() => setMobileMenuOpen(false)} className={`mb-2 flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm transition ${isPhysical ? "border border-white/10 bg-white/15 font-semibold text-white" : "text-blue-100/80 hover:bg-white/10 hover:text-white"}`}><UiIcon name="map" />Physical businesses</a>
                <a href="/online" onClick={() => setMobileMenuOpen(false)} className={`mb-2 flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm transition ${!isPhysical ? "border border-white/10 bg-white/15 font-semibold text-white" : "text-blue-100/80 hover:bg-white/10 hover:text-white"}`}><UiIcon name="globe" />Online businesses</a>
                <p className="mb-4 mt-10 px-3 text-[10px] font-bold uppercase tracking-[2px] text-blue-200/50">Workspace</p>
                <a href="/campaigns" onClick={() => setMobileMenuOpen(false)} className="mb-2 flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm text-blue-100/80 transition hover:bg-white/10 hover:text-white"><UiIcon name="mail" />Campaigns</a>
                <a href="/calling" onClick={() => setMobileMenuOpen(false)} className="mb-2 flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm text-blue-100/80 transition hover:bg-white/10 hover:text-white"><UiIcon name="phone" />Calling</a>
                <div className="flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm text-blue-100/50"><UiIcon name="database" />Lead database<span className="ml-auto text-[9px]">Soon</span></div>
                <div className="mt-2 flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm text-blue-100/50"><UiIcon name="history" />Search history<span className="ml-auto text-[9px]">Soon</span></div>
              </nav>

              <div className="border-t border-white/10 p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-400/20 text-sm font-bold">LF</div>
                  <div><div className="text-sm font-semibold">LeadForge Workspace</div><div className="mt-0.5 text-xs text-blue-200/60">Lead intelligence</div></div>
                </div>
                <div className="mt-5 flex items-center gap-2 text-xs text-blue-100/75"><span className="h-2 w-2 rounded-full bg-emerald-400" />Connected workspace</div>
              </div>
            </aside>
          </div>
        )}

        {/* MAIN */}
        <section className="min-w-0 flex-1">
          <header className="flex min-h-[82px] items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                aria-label="Open navigation menu"
                aria-expanded={mobileMenuOpen}
                onClick={() => setMobileMenuOpen(true)}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 lg:hidden"
              >
                <UiIcon name="menu" />
              </button>
              <div>
              <div className="text-sm font-bold text-slate-900">
                {isPhysical
                  ? "Physical Business Discovery"
                  : "Online Business Discovery"}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {isPhysical
                  ? "Find businesses with real-world locations."
                  : "Find companies through their online presence."}
              </div>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Live workspace
            </div>
          </header>

          <div className="mx-auto max-w-[1500px] px-5 py-8 sm:px-8 lg:px-10">
            {/* INTRO */}
            <div className="mb-8">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-[1.5px] text-blue-700">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                {isPhysical
                  ? "Location-based intelligence"
                  : "Web-based business intelligence"}
              </div>

              <h1 className="mt-5 text-3xl font-bold tracking-tight text-[#102c62] sm:text-[38px]">
                {isPhysical
                  ? "Find businesses in your target locations."
                  : "Discover companies across the web."}
              </h1>

              <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-500">
                {isPhysical
                  ? "Search real-world businesses by industry and location. Discover their addresses, phone numbers, websites and available contact information."
                  : "Discover companies through their online presence. Identify business websites and build a targeted list of digital prospects for enrichment."}
              </p>
            </div>

            {/* PROVIDER STRIP */}
            <div className="mb-7 flex flex-wrap items-center gap-3 rounded-xl border border-blue-100 bg-white px-5 py-4">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Discovery sources
              </span>

              {isPhysical ? (
                <>
                  <ProviderPill label="Google Places" />
                  <ProviderPill label="OpenStreetMap fallback" />
                </>
              ) : (
                <ProviderPill label="Tavily Web Search" />
              )}

              <span className="ml-auto text-[10px] text-slate-400">
                {isPhysical
                  ? "Physical locations only"
                  : "Online business discovery"}
              </span>
            </div>

            {/* METRICS */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard
                label="Businesses discovered"
                value={results.length}
                detail="Current search results"
                icon="building"
              />
              <MetricCard
                label="Websites found"
                value={websiteCount}
                detail="Businesses with websites"
                icon="globe"
              />
              <MetricCard
                label="Emails identified"
                value={emailCount}
                detail="Emails currently available"
                icon="mail"
              />
              <MetricCard
                label="Enrichment completed"
                value={completedCount}
                detail="Completed enrichment records"
                icon="check"
              />
            </div>

            {/* FORM */}
            <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_8px_35px_rgba(15,44,98,0.045)]">
              <div className="border-b border-slate-100 px-6 py-6 sm:px-8">
                <h2 className="text-base font-bold text-slate-900">
                  Configure your search
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {isPhysical
                    ? "Specify the industry and geographical area you want to target."
                    : "Specify the type of company and market you want to discover."}
                </p>
              </div>

              <form onSubmit={handleDiscovery} className="px-6 py-7 sm:px-8">
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                  <label className="block">
                    <span className="mb-2 block text-xs font-bold text-slate-700">
                      Industry / Business type
                    </span>
                    <input
                      list="industry-options"
                      value={industry}
                      onChange={(event) => setIndustry(event.target.value)}
                      required
                      minLength={2}
                      maxLength={100}
                      placeholder={
                        isPhysical
                          ? "e.g. Commercial cleaning"
                          : "e.g. SaaS companies"
                      }
                      className={inputClass}
                    />
                    <datalist id="industry-options">
                      {suggestions.map((item) => (
                        <option key={item} value={item} />
                      ))}
                    </datalist>
                    <span className="mt-2 block text-[11px] text-slate-400">
                      Use a registered industry from the LeadForge taxonomy.
                    </span>
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-xs font-bold text-slate-700">
                      Country / Market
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
                      {!isPhysical && (
                        <span className="ml-2 font-normal text-slate-400">
                          Optional
                        </span>
                      )}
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
                      {isPhysical ? "City" : "Target city"}
                      {!isPhysical && (
                        <span className="ml-2 font-normal text-slate-400">
                          Optional
                        </span>
                      )}
                    </span>
                    <input
                      value={city}
                      onChange={(event) => setCity(event.target.value)}
                      placeholder={
                        isPhysical ? "e.g. Houston" : "e.g. New York"
                      }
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
                      Between 1 and 500 businesses per search.
                    </span>
                  </label>
                </div>

                <div className="mt-7 flex flex-col gap-4 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
                  <div className="max-w-xl text-xs leading-5 text-slate-400">
                    {isPhysical
                      ? "This search uses physical business discovery providers. Web-only directory results are excluded."
                      : "This search uses online web discovery. Physical map-based providers are excluded."}
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex min-h-[48px] items-center justify-center gap-3 rounded-xl bg-[#1555bd] px-7 text-sm font-bold text-white shadow-lg shadow-blue-900/15 transition hover:bg-[#10479f] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? (
                      <>
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                        Searching...
                      </>
                    ) : (
                      <>
                        Start{" "}
                        {isPhysical ? "physical" : "online"} discovery
                        <UiIcon name="spark" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>

            {/* FEEDBACK */}
            {error && (
              <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {error}
              </div>
            )}

            {message && !error && (
              <div className="mt-6 rounded-xl border border-blue-100 bg-blue-50 px-5 py-4 text-sm text-blue-800">
                {message}
                {job?.id && (
                  <div className="mt-1 text-xs text-blue-600">
                    Job ID: {job.id}
                  </div>
                )}
              </div>
            )}

            {/* ENRICHMENT PROGRESS */}
            {enrichmentProgress && (
              <div className="mt-6 rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Website and email enrichment
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                      {enrichmentProgress.finished
                        ? "All enrichment tasks have finished."
                        : "LeadForge is visiting business websites and extracting publicly listed contact emails."}
                    </p>
                  </div>

                  <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
                    {enrichmentProgress.finished
                      ? "Finished"
                      : "Processing"}
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
                  <ProgressMetric label="Queued" value={enrichmentProgress.pending} />
                  <ProgressMetric label="Processing" value={enrichmentProgress.processing} />
                  <ProgressMetric label="Completed" value={enrichmentProgress.completed} />
                  <ProgressMetric label="Failed" value={enrichmentProgress.failed} />
                  <ProgressMetric label="Skipped" value={enrichmentProgress.skipped} />
                  <ProgressMetric label="Total tasks" value={enrichmentProgress.totalTasks} />
                </div>
              </div>
            )}

            {/* AI ANALYSIS */}
            {job && hasSearched && (
              <div className="mt-6 rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="max-w-2xl">
                    <div className="text-[10px] font-bold uppercase tracking-[1.5px] text-indigo-600">
                      Lead intelligence
                    </div>
                    <h3 className="mt-2 text-base font-bold text-slate-900">
                      AI business analysis
                    </h3>
                    <p className="mt-1 text-xs leading-6 text-slate-500">
                      Evaluate each discovered business against Business OS, AI Automation, Website Development and Digital Marketing. Analysis uses the enriched business details and publicly listed contact emails.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleAnalyzeDiscovery}
                    disabled={!canAnalyze || analysisLoading}
                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-xs font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {analysisLoading ? (
                      <>
                        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                        Analysing leads...
                      </>
                    ) : analyzedCount > 0 ? (
                      "Analyze remaining leads"
                    ) : (
                      "Analyze discovered leads"
                    )}
                  </button>
                </div>

                {!enrichmentProgress?.finished && (
                  <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2.5 text-xs text-amber-800">
                    AI analysis becomes available when website and email enrichment has finished.
                  </p>
                )}

                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <ProgressMetric label="AI analysed" value={analyzedCount} />
                  <ProgressMetric label="Campaign eligible" value={eligibleCount} />
                  <ProgressMetric label="Analysis failed" value={failedAnalysisCount} />
                  <ProgressMetric label="Awaiting analysis" value={Math.max(results.length - analyzedCount - failedAnalysisCount, 0)} />
                </div>

                {(analysisLoading || analysisMessage) && (
                  <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3">
                    <div className="text-xs font-semibold text-indigo-900">
                      {analysisMessage || "AI analysis is running..."}
                    </div>
                    {analysisLoading && (
                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-indigo-100">
                        <div className="h-full w-1/3 animate-pulse rounded-full bg-indigo-600" />
                      </div>
                    )}
                    {analysisProgress.processed > 0 && (
                      <div className="mt-2 text-[10px] text-indigo-700">
                        Current run: {analysisProgress.processed} processed | {analysisProgress.successful} successful | {analysisProgress.failed} failed
                      </div>
                    )}
                  </div>
                )}

                {analysisError && (
                  <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                    {analysisError}
                  </div>
                )}

                {failedAnalysisCount > 0 && !analysisLoading && (
                  <p className="mt-3 text-[11px] leading-5 text-slate-500">
                    Failed analyses are not automatically retried, to prevent a failed record from blocking the remaining batch. We will add a dedicated retry action separately.
                  </p>
                )}
              </div>
            )}

            {/* RESULTS */}
            <div className="mt-9 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_8px_35px_rgba(15,44,98,0.035)]">
              <div className="flex flex-col gap-4 border-b border-slate-100 px-6 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-7">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    {isPhysical
                      ? "Physical business results"
                      : "Online business results"}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Review discovered businesses and export your prospects.
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <input
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    placeholder="Filter results..."
                    className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:w-56"
                  />

                  <button
                    type="button"
                    onClick={exportCSV}
                    disabled={!filteredResults.length}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-blue-200 bg-white px-4 text-xs font-bold text-blue-700 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Export CSV
                  </button>
                </div>
              </div>

              {hasSearched && (
                <div className="border-b border-slate-100 bg-slate-50/70 px-6 py-5">
                  <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        Add qualified prospects to a campaign
                      </div>
                      <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500">
                        Select businesses marked campaign-eligible by AI, then assign them to an existing campaign. LeadForge will not send emails during this step.
                      </p>
                      <div className="mt-2 text-xs font-semibold text-indigo-700">
                        {eligibleFilteredResults.length} eligible in the current filtered results | {selectedBusinessIds.length} selected
                      </div>
                    </div>

                    <div className="flex w-full flex-col gap-2 sm:flex-row xl:w-auto">
                      <select
                        value={selectedCampaignId}
                        onChange={(event) => setSelectedCampaignId(event.target.value)}
                        disabled={campaignsLoading || addingToCampaign}
                        className="h-11 min-w-0 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:min-w-[260px]"
                      >
                        <option value="">
                          {campaignsLoading ? "Loading campaigns..." : "Select an existing campaign"}
                        </option>
                        {campaigns
                          .filter((campaign) => !["COMPLETED", "CANCELLED"].includes(campaign.status))
                          .map((campaign) => (
                            <option key={campaign.id} value={campaign.id}>
                              {campaign.name} | {campaign.status} | {campaign.totalRecipients} recipients
                            </option>
                          ))}
                      </select>

                      <button
                        type="button"
                        onClick={handleAddToCampaign}
                        disabled={
                          addingToCampaign ||
                          !selectedCampaignId ||
                          selectedBusinessIds.length === 0
                        }
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#1555bd] px-5 text-xs font-bold text-white transition hover:bg-[#10479f] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {addingToCampaign ? "Adding prospects..." : `Add ${selectedBusinessIds.length || ""} to campaign`}
                      </button>
                    </div>
                  </div>

                  {campaigns.length === 0 && !campaignsLoading && (
                    <p className="mt-3 text-xs text-amber-700">
                      No available campaigns were returned. Create a campaign from the Campaigns page, then return here.                    </p>
                  )}
                  {campaignError && (
                    <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                      {campaignError}
                    </p>
                  )}
                  {campaignMessage && (
                    <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-3 text-xs text-emerald-800">
                      <div className="font-bold">{campaignMessage}</div>
                      {campaignResult && (
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
                          <span>Requested: {campaignResult.requestedBusinesses}</span>
                          <span>Added: {campaignResult.addedRecipients}</span>
                          <span>Skipped: {campaignResult.skippedRecipients}</span>
                          {campaignResult.skipped.notEligible > 0 && <span>Not eligible: {campaignResult.skipped.notEligible}</span>}
                          {campaignResult.skipped.serviceFitTooLow > 0 && <span>Service fit too low: {campaignResult.skipped.serviceFitTooLow}</span>}
                          {campaignResult.skipped.missingPublicEmail > 0 && <span>Missing public email: {campaignResult.skipped.missingPublicEmail}</span>}
                          {campaignResult.skipped.suppressedEmail > 0 && <span>Suppressed: {campaignResult.skipped.suppressedEmail}</span>}
                          {campaignResult.skipped.alreadyAdded > 0 && <span>Already added: {campaignResult.skipped.alreadyAdded}</span>}
                        </div>
                      )}
                      <p className="mt-2 font-semibold">No emails were sent. Review and approve recipients from the Campaigns page.</p>
                    </div>
                  )}
                </div>
              )}

              {hasSearched && (
                <div className="border-b border-slate-100 bg-amber-50/40 px-6 py-6">
                  <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                    <div className="max-w-2xl">
                      <div className="text-sm font-bold text-slate-900">
                        Manually add AI-ineligible emails
                      </div>
                      <p className="mt-1 text-xs leading-5 text-slate-600">
                        Select public email records from businesses that completed AI analysis but were not marked campaign-eligible. This bypasses AI qualification only; LeadForge still checks public-contact status, email validity, suppression and duplicates on the backend.
                      </p>
                      <div className="mt-2 text-xs font-semibold text-amber-800">
                        {manualEmailOptions.length} available public emails | {selectedManualEmailIds.length} selected
                      </div>
                    </div>

                    <div className="flex w-full flex-col gap-2 sm:flex-row xl:w-auto">
                      <select
                        value={selectedManualCampaignId}
                        onChange={(event) => setSelectedManualCampaignId(event.target.value)}
                        disabled={campaignsLoading || addingManualEmails}
                        className="h-11 min-w-0 rounded-lg border border-amber-200 bg-white px-3 text-xs text-slate-700 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100 sm:min-w-[260px]"
                      >
                        <option value="">
                          {campaignsLoading ? "Loading campaigns..." : "Select a LOW-tier campaign"}
                        </option>
                        {lowTierCampaigns.map((campaign) => (
                          <option key={campaign.id} value={campaign.id}>
                            {campaign.name} | LOW | {campaign.status} | {campaign.totalRecipients} recipients
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={handleAddManualEmailsToCampaign}
                        disabled={addingManualEmails || !selectedManualCampaignId || selectedManualEmailIds.length === 0}
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-amber-700 px-5 text-xs font-bold text-white transition hover:bg-amber-800 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {addingManualEmails ? "Adding emails..." : `Add ${selectedManualEmailIds.length || ""} manually`}
                      </button>
                    </div>
                  </div>

                  {lowTierCampaigns.length === 0 && !campaignsLoading && (
                    <p className="mt-3 text-xs text-amber-800">
                      No active LOW-tier campaigns are available. Create a LOW-tier campaign first.
                    </p>
                  )}

                  {manualEmailOptions.length > 0 && (
                    <div className="mt-4 overflow-hidden rounded-xl border border-amber-200 bg-white">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-100 px-4 py-3">
                        <span className="text-xs font-bold text-slate-800">Public email records not qualified by AI</span>
                        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-amber-800">
                          <input
                            type="checkbox"
                            checked={manualEmailOptions.length > 0 && manualEmailOptions.every((item) => selectedManualEmailIds.includes(item.id))}
                            onChange={toggleAllManualEmails}
                            disabled={addingManualEmails}
                            className="h-4 w-4 rounded border-slate-300 text-amber-700 focus:ring-amber-500"
                          />
                          Select all ({manualEmailOptions.length})
                        </label>
                      </div>
                      <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                        {manualEmailOptions.map((item) => (
                          <label key={item.id} className="flex cursor-pointer items-start gap-3 px-4 py-3 transition hover:bg-amber-50/50">
                            <input
                              type="checkbox"
                              checked={selectedManualEmailIds.includes(item.id)}
                              onChange={() => toggleManualEmailSelection(item.id)}
                              disabled={addingManualEmails}
                              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-amber-700 focus:ring-amber-500"
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block break-all text-xs font-semibold text-slate-800">{item.email}</span>
                              <span className="mt-1 block text-[11px] text-slate-500">{item.businessName}{item.website ? ` | ${getWebsiteLabel({ name: item.businessName, website: item.website })}` : ""}</span>
                              <span className="mt-1 block text-[10px] text-slate-400">{item.type || "OTHER"} | {item.verification || "UNVERIFIED"}{item.isPrimary ? " | Primary" : ""} | {item.reason}</span>
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}

                  {manualEmailOptions.length === 0 && (
                    <p className="mt-3 rounded-lg border border-amber-200 bg-white px-3 py-3 text-xs text-slate-500">
                      No public email records from AI-ineligible businesses are available in these filtered results. Run enrichment and AI analysis, then check again.
                    </p>
                  )}

                  {manualEmailError && (
                    <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{manualEmailError}</p>
                  )}
                  {manualEmailMessage && (
                    <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-3 text-xs text-emerald-800">
                      <div className="font-bold">{manualEmailMessage}</div>
                      {manualEmailResult && (
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
                          <span>Requested: {manualEmailResult.requestedEmails ?? manualEmailResult.requested ?? selectedManualEmailIds.length}</span>
                          <span>Added: {manualEmailResult.addedRecipients ?? manualEmailResult.added ?? 0}</span>
                          <span>Skipped: {manualEmailResult.skippedRecipients ?? manualEmailResult.skipped ?? 0}</span>
                        </div>
                      )}
                      <p className="mt-2 font-semibold">No emails were sent. Generate drafts, review and approve them from Campaigns.</p>
                    </div>
                  )}
                </div>
              )}

              {hasSearched && (
                <div className="border-b border-slate-100 bg-white px-6 py-5">
                  <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        Add businesses to your Calling list
                      </div>
                      <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500">
                        Select discovered businesses with phone numbers. They will be added to the manual Calling workspace, where you can record call outcomes and follow-ups. This does not place calls.
                      </p>
                      <div className="mt-2 text-xs font-semibold text-blue-700">
                        {phoneAvailableResults.length} businesses with phone numbers in the current filtered results | {selectedCallingBusinessIds.length} selected
                      </div>
                    </div>

                    <div className="flex w-full flex-col gap-2 sm:flex-row xl:w-auto">
                      <button
                        type="button"
                        onClick={handleAddToCalling}
                        disabled={addingToCalling || selectedCallingBusinessIds.length === 0}
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#102c62] px-5 text-xs font-bold text-white transition hover:bg-[#173d80] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {addingToCalling
                          ? "Adding to Calling..."
                          : `Add ${selectedCallingBusinessIds.length || ""} to Calling`}
                      </button>
                    </div>
                  </div>

                  {callingError && (
                    <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                      {callingError}
                    </p>
                  )}

                  {callingMessage && (
                    <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-3 text-xs text-emerald-800">
                      <div className="font-bold">{callingMessage}</div>
                      {callingResult && (
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
                          <span>Requested: {callingResult.requested ?? callingResult.requestedBusinesses ?? selectedCallingBusinessIds.length}</span>
                          <span>Added: {callingResult.added ?? callingResult.addedLeads ?? 0}</span>
                          <span>Skipped: {callingResult.skipped ?? callingResult.skippedBusinesses ?? 0}</span>
                        </div>
                      )}
                      <p className="mt-2 font-semibold">
                        No calls were placed. Open Calling to manage the added businesses.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {!hasSearched && !loading ? (
                <EmptyState
                  title={
                    isPhysical
                      ? "Your physical prospect list starts here"
                      : "Your online prospect list starts here"
                  }
                  description={
                    isPhysical
                      ? "Choose an industry and location to find real-world businesses."
                      : "Choose an industry and target market to discover companies online."
                  }
                />
              ) : loading ? (
                <div className="px-6 py-20 text-center">
                  <div className="mx-auto h-9 w-9 animate-spin rounded-full border-[3px] border-blue-100 border-t-blue-600" />
                  <p className="mt-5 text-sm font-bold text-slate-700">
                    Discovering businesses
                  </p>
                  <p className="mt-2 text-xs text-slate-400">
                    LeadForge is querying the selected discovery sources.
                  </p>
                </div>
              ) : filteredResults.length === 0 ? (
                <EmptyState
                  title="No businesses found"
                  description="Try another industry or target market."
                />
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-6 py-3 text-xs text-slate-500">
                    <div className="flex flex-wrap items-center gap-4">
                      <span>
                        Showing{" "}
                        <strong className="text-slate-800">
                          {filteredResults.length}
                        </strong>{" "}
                        of {results.length} businesses
                      </span>
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-indigo-700">
                        <input
                          type="checkbox"
                          checked={
                            eligibleFilteredResults.length > 0 &&
                            eligibleFilteredResults.every((business) =>
                              selectedBusinessIds.includes(business.id!)
                            )
                          }
                          onChange={toggleAllEligibleBusinesses}
                          disabled={eligibleFilteredResults.length === 0}
                          className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        Select all eligible ({eligibleFilteredResults.length})
                      </label>
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-blue-700">
                        <input
                          type="checkbox"
                          checked={
                            phoneAvailableResults.length > 0 &&
                            phoneAvailableResults.every((business) =>
                              selectedCallingBusinessIds.includes(business.id!)
                            )
                          }
                          onChange={toggleAllCallingBusinesses}
                          disabled={phoneAvailableResults.length === 0 || addingToCalling}
                          className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                        Select all with phone ({phoneAvailableResults.length})
                      </label>
                    </div>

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
                    <table className="w-full min-w-[1060px] border-collapse text-left">
                      <thead>
                        <tr className="border-b border-slate-100 bg-white">
                          {[
                            "Select",
                            "Business",
                            "Contact",
                            "Location",
                            "Enrichment",
                            "AI qualification",
                            "Source",
                          ].map((heading) => (
                            <th
                              key={heading}
                              className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-slate-400 first:pl-6"
                            >
                              {heading}
                            </th>
                          ))}
                        </tr>
                      </thead>

                      <tbody>
                        {filteredResults.map((business, index) => (
                          <tr
                            key={business.id || `${business.name}-${index}`}
                            className="border-b border-slate-100 transition hover:bg-blue-50/40"
                          >
                            <td className="px-5 py-5">
                              <div className="flex flex-col items-start gap-3">
                                {business.id &&
                                business.leadAnalysis?.status === "COMPLETED" &&
                                business.leadAnalysis.campaignEligible === true ? (
                                  <label className="inline-flex items-center gap-1.5 text-[9px] text-indigo-600">
                                    <input
                                      type="checkbox"
                                      checked={selectedBusinessIds.includes(business.id)}
                                      onChange={() => toggleBusinessSelection(business.id!)}
                                      aria-label={`Select ${business.name} for campaign`}
                                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                    />
                                    Campaign
                                  </label>
                                ) : (
                                  <span className="text-[9px] text-slate-300">Campaign —</span>
                                )}
                                {business.id && business.phone?.trim() ? (
                                  <label className="inline-flex items-center gap-1.5 text-[9px] text-blue-700">
                                    <input
                                      type="checkbox"
                                      checked={selectedCallingBusinessIds.includes(business.id)}
                                      onChange={() => toggleCallingBusinessSelection(business.id!)}
                                      aria-label={`Select ${business.name} for Calling`}
                                      className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                    />
                                    Calling
                                  </label>
                                ) : (
                                  <span className="text-[9px] text-slate-300">No phone</span>
                                )}
                              </div>
                            </td>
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
                                  {getWebsiteLabel(business)}
                                </a>
                              ) : (
                                <span className="mt-1 block text-xs text-slate-400">
                                  No website found
                                </span>
                              )}
                            </td>

                            <td className="px-5 py-5">
                              {business.emails?.length ? (
                                <div className="max-w-[280px] space-y-2">
                                  {business.emails.map((item) => (
                                    <div key={item.email}>
                                      <a
                                        href={`mailto:${item.email}`}
                                        className="block break-all text-xs font-medium text-blue-700 hover:underline"
                                      >
                                        {item.email}
                                      </a>

                                      <div className="mt-0.5 text-[10px] text-slate-400">
                                        {item.type || "OTHER"}
                                        {" | "}
                                        {item.verification || "UNVERIFIED"}
                                        {item.isPrimary ? " | Primary" : ""}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              ) : getEmail(business) ? (
                                <div className="max-w-[230px] break-all text-xs font-medium text-slate-700">
                                  {getEmail(business)}
                                </div>
                              ) : (
                                <span className="text-xs text-slate-400">
                                  No email found yet
                                </span>
                              )}

                              {business.phone && (
                                <div className="mt-2 text-xs text-slate-500">
                                  {business.phone}
                                </div>
                              )}
                            </td>

                            <td className="px-5 py-5">
                              <div className="text-xs text-slate-700">
                                {[business.city, business.state]
                                  .filter(Boolean)
                                  .join(", ") ||
                                  business.address ||
                                  "â€”"}
                              </div>
                              <div className="mt-1 text-xs text-slate-400">
                                {business.country || ""}
                              </div>
                            </td>

                            <td className="px-5 py-5">
                              <div className="flex flex-col items-start gap-2">
                                <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold capitalize text-blue-700">
                                  {formatStatus(
                                    business.enrichmentStatus
                                  )}
                                </span>

                                {typeof business.leadScore === "number" && (
                                  <span className="text-[10px] text-slate-500">
                                    Score: {business.leadScore}
                                  </span>
                                )}
                              </div>
                            </td>

                            <td className="px-5 py-5">
                              {business.leadAnalysis?.status === "COMPLETED" ? (
                                <div className="max-w-[230px] space-y-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-bold text-indigo-700">
                                      Relevance {business.leadAnalysis.commercialRelevanceScore ?? "â€”"}/100
                                    </span>
                                    {business.leadAnalysis.campaignEligible ? (
                                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                                        Eligible
                                      </span>
                                    ) : (
                                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600">
                                        Not eligible
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[10px] leading-5 text-slate-600">
                                    {business.leadAnalysis.recommendedServices?.length
                                      ? business.leadAnalysis.recommendedServices.join(" | ")
                                      : "No service recommendation"}
                                  </div>
                                  {business.leadAnalysis.campaignEligibilityReason && (
                                    <div className="text-[10px] leading-4 text-slate-400">
                                      {business.leadAnalysis.campaignEligibilityReason}
                                    </div>
                                  )}
                                </div>
                              ) : business.leadAnalysis?.status === "FAILED" ? (
                                <div className="max-w-[220px]">
                                  <span className="rounded-full bg-red-50 px-2.5 py-1 text-[10px] font-bold text-red-700">
                                    Analysis failed
                                  </span>
                                  {business.leadAnalysis.errorMessage && (
                                    <p className="mt-2 text-[10px] leading-4 text-red-500">
                                      {business.leadAnalysis.errorMessage}
                                    </p>
                                  )}
                                </div>
                              ) : business.leadAnalysis?.status === "PROCESSING" ? (
                                <span className="text-xs text-indigo-600">Processing...</span>
                              ) : (
                                <span className="text-xs text-slate-400">Not analysed</span>
                              )}
                            </td>

                            <td className="px-5 py-5">
                              {business.sourceUrl ? (
                                <a
                                  href={business.sourceUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-xs font-medium text-blue-600 hover:underline"
                                >
                                  {business.sourceName || "View source"} â€”
                                </a>
                              ) : (
                                <span className="text-xs text-slate-400">
                                  {business.sourceName || "â€”"}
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
                <span>LeadForge | {discoveryType} discovery</span>
                <span>
                  {job ? `Job ID: ${job.id}` : "No active discovery job"}
                </span>
              </div>
            </div>

            <footer className="py-8 text-center text-[10px] text-slate-400">
              LeadForge â€” Discover smarter. Build stronger pipelines.
            </footer>
          </div>
        </section>
      </div>
    </main>
  );
}

function UiIcon({ name }: { name: string }) {
  const common = {
    className: "h-5 w-5 shrink-0",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  const paths: Record<string, React.ReactNode> = {
    menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    dashboard: <><rect x="3" y="3" width="8" height="8" rx="1.5" /><rect x="13" y="3" width="8" height="5" rx="1.5" /><rect x="13" y="10" width="8" height="11" rx="1.5" /><rect x="3" y="13" width="8" height="8" rx="1.5" /></>,
    map: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" /></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></>,
    phone: <><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 3.2 2 2 0 0 1 4.1 1h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8 9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.7 2Z" /></>,
    database: <><ellipse cx="12" cy="5" rx="8" ry="3" /><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" /></>,
    history: <><path d="M3 12a9 9 0 1 0 2.6-6.4L3 8" /><path d="M3 3v5h5M12 7v5l3 2" /></>,
    building: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M9 21v-4h6v4M8 7h2m4 0h2M8 11h2m4 0h2" /></>,    check: <><circle cx="12" cy="12" r="9" /><path d="m8 12 2.5 2.5L16 9" /></>,
    spark: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" /><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></>,
  };

  return <svg {...common}>{paths[name] ?? paths.search}</svg>;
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
  icon: "building" | "globe" | "mail" | "check";
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_5px_20px_rgba(15,44,98,0.025)]">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-500">
          {label}
        </span>
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
          <UiIcon name={icon} />
        </span>
      </div>

      <div className="mt-4 text-3xl font-bold tracking-tight text-[#102c62]">
        {value.toLocaleString()}
      </div>

      <div className="mt-2 text-[11px] text-slate-400">
        {detail}
      </div>
    </div>
  );
}

function ProviderPill({ label }: { label: string }) {
  return (
    <span className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-[10px] font-bold text-blue-700">
      {label}
    </span>
  );
}

function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="px-6 py-20 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
        <UiIcon name="search" />
      </div>
      <h3 className="mt-5 text-sm font-bold text-slate-800">
        {title}
      </h3>
      <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-slate-400">
        {description}
      </p>
    </div>
  );
}

function ProgressMetric({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-xl bg-slate-50 p-3">
      <div className="text-xl font-bold text-[#102c62]">
        {value.toLocaleString()}
      </div>

      <div className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </div>
    </div>
  );
}
