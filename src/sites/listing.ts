import { offerId } from "../normalize.js";
import type { JobOffer, ObligatorySource, RemoteKind, SourceStatus } from "../types.js";

const WINDOW_MS = 24 * 60 * 60 * 1000;

export interface ListingJob {
  title?: string;
  company?: string;
  location?: string;
  url?: string;
  date?: string;
  ageHours?: number;
  remote?: RemoteKind;
  summary?: string;
}

export interface SiteCollect {
  offers: JobOffer[];
  status: SourceStatus;
}

export function within24h(job: ListingJob, now: Date): boolean {
  if (typeof job.ageHours === "number") return job.ageHours >= 0 && job.ageHours <= 24;
  if (!job.date) return false;
  const t = Date.parse(job.date);
  if (Number.isNaN(t)) return false;
  const age = now.getTime() - t;
  return age >= 0 && age <= WINDOW_MS;
}

export function listingToOffer(job: ListingJob, source: ObligatorySource, now: Date): JobOffer | null {
  if (!within24h(job, now)) return null;
  const company = job.company?.trim() || "non précisé";
  const title = job.title?.trim() || "non précisé";
  const location = job.location?.trim() || "non précisé";
  const remote = job.remote ?? "non précisé";
  let date = "non précisé";
  if (job.date && !Number.isNaN(Date.parse(job.date))) date = job.date.slice(0, 10);
  else if (typeof job.ageHours === "number") date = now.toISOString().slice(0, 10);
  return {
    id: offerId(company, title, location),
    company,
    title,
    summary: job.summary?.trim() || "non précisé",
    location,
    remote,
    languages: "non précisé",
    date,
    sources: [source],
    urls: job.url ? [job.url] : [],
  };
}

export function parseListingBody(body: string, source: ObligatorySource, now = new Date()): SiteCollect {
  const trimmed = body.trim();
  if (!trimmed) {
    return { offers: [], status: { source, count: 0, remark: "illisible" } };
  }
  let jobs: ListingJob[] = [];
  try {
    const parsed = JSON.parse(trimmed) as { jobs?: ListingJob[] };
    if (!Array.isArray(parsed.jobs)) {
      return { offers: [], status: { source, count: 0, remark: "illisible" } };
    }
    jobs = parsed.jobs;
  } catch {
    return { offers: [], status: { source, count: 0, remark: "illisible" } };
  }
  const offers = jobs
    .map((job) => listingToOffer(job, source, now))
    .filter((o): o is JobOffer => o !== null);
  return {
    offers,
    status: {
      source,
      count: offers.length,
      remark: offers.length === 0 ? "aucune offre" : "",
    },
  };
}
