import { mergeSourceStatuses } from "./agent-offers.js";
import { PATHS } from "./config.js";
import path from "node:path";
import { collectApecOffers } from "./apec/queries.js";
import { dedupeOffers } from "./dedupe.js";
import { passesFilters } from "./filters.js";
import { collectJobs } from "./jsearch/queries.js";
import { collectHttpSites, type FetchText } from "./sites/collect.js";
import { loadLinkedInAlerts } from "./sites/linkedin.js";
import { fromJSearchJob } from "./normalize.js";
import {
  buildApecSourceStatuses,
  buildIndeedJSearchStatuses,
  buildSkippedRapidApiStatuses,
  buildSourceStatuses,
} from "./sources.js";
import type { ApecCollectResult, CollectResult, JobOffer, JSearchJob, SourceStatus } from "./types.js";

const EMPTY_COLLECT: CollectResult = {
  rawJobs: [],
  failedQueries: [],
  retriedQueries: [],
  errors: [],
};

const EMPTY_APEC: ApecCollectResult = {
  offers: [],
  jobsSeen: 0,
  pagesFetched: 0,
  detailsFetched: 0,
  failedSearches: [],
  errors: [],
};

export function processRawJobs(rawJobs: JSearchJob[]): JobOffer[] {
  const mapped = rawJobs.map(fromJSearchJob);
  const filtered = mapped.filter((o, i) =>
    passesFilters(o, {
      employmentType: rawJobs[i]?.job_employment_type,
      country: rawJobs[i]?.job_country,
    }),
  );
  return dedupeOffers(filtered);
}

export function filterAgentOffers(offers: JobOffer[]): JobOffer[] {
  return offers.filter((o) => passesFilters(o));
}

export function recountSourcesForOffers(offers: JobOffer[], base: SourceStatus[]): SourceStatus[] {
  const counts = new Map(base.map((s) => [s.source, 0]));
  for (const o of offers) {
    for (const src of o.sources) {
      if (counts.has(src as never)) {
        counts.set(src as never, (counts.get(src as never) ?? 0) + 1);
      }
    }
  }
  return base.map((s) => {
    const count = counts.get(s.source) ?? 0;
    let remark = s.remark;
    if (count > 0) {
      if (
        remark.startsWith("non couverte") ||
        remark.startsWith("en attente") ||
        remark.includes("absent") ||
        remark.startsWith("aucune offre") ||
        remark.startsWith("illisible")
      ) {
        remark = "";
      }
    }
    return { ...s, count, remark };
  });
}

const LINKEDIN_ALERTS = path.join(path.dirname(PATHS.memory), "linkedin-alerts.json");

async function httpAndLinkedIn(getText?: FetchText, linkedInPath = LINKEDIN_ALERTS): Promise<{
  offers: JobOffer[];
  sources: SourceStatus[];
}> {
  const sites = await collectHttpSites(getText);
  const linkedin = loadLinkedInAlerts(linkedInPath);
  const offers = filterAgentOffers([
    ...sites.flatMap((s) => s.offers),
    ...linkedin.offers,
  ]);
  const sources = recountSourcesForOffers(
    offers,
    mergeSourceStatuses([[...sites.map((s) => s.status), linkedin.status]]),
  );
  return { offers, sources };
}

export async function collectAndFilter(
  options?: Parameters<typeof collectJobs>[0] & { skipRapidApi?: boolean; fetchText?: FetchText; linkedInPath?: string },
): Promise<{
  collect: CollectResult;
  apec: ApecCollectResult;
  offers: JobOffer[];
  sources: SourceStatus[];
}> {
  const { skipRapidApi, fetchText: getText, linkedInPath, ...collectOptions } = options ?? {};
  const local = await httpAndLinkedIn(getText, linkedInPath);

  if (skipRapidApi) {
    const skipped = buildSkippedRapidApiStatuses();
    const sources = recountSourcesForOffers(local.offers, mergeSourceStatuses([local.sources, skipped]));
    return { collect: EMPTY_COLLECT, apec: EMPTY_APEC, offers: local.offers, sources };
  }

  const collect = await collectJobs(collectOptions);
  const jsearchOffers = processRawJobs(collect.rawJobs);
  const indeedStatuses = buildIndeedJSearchStatuses(collect.rawJobs, collect.failedQueries);

  const apec = await collectApecOffers();
  const apecStatuses = buildApecSourceStatuses(apec);

  const offers = dedupeOffers([...local.offers, ...jsearchOffers, ...apec.offers]);
  const sources = recountSourcesForOffers(offers, mergeSourceStatuses([local.sources, indeedStatuses, apecStatuses]));

  return { collect, apec, offers, sources };
}

/** Dry-run / tests : fixtures JSearch + alertes LinkedIn, sans parcours modèle. */
export function mergeFixtureAndAgent(
  rawJobs: JSearchJob[],
  linkedInPath = path.join(PATHS.fixturesDir, "linkedin-alerts.json"),
): { offers: JobOffer[]; sources: SourceStatus[] } {
  const jsearchOffers = processRawJobs(rawJobs);
  const jStatuses = buildSourceStatuses(rawJobs, []);
  const linkedin = loadLinkedInAlerts(linkedInPath);
  const linkedInOffers = filterAgentOffers(linkedin.offers);
  const offers = dedupeOffers([...linkedInOffers, ...jsearchOffers]);
  const sources = recountSourcesForOffers(offers, mergeSourceStatuses([jStatuses, [linkedin.status]]));
  return { offers, sources };
}
