import type { ObligatorySource } from "../types.js";
import { parseListingBody, type SiteCollect } from "./listing.js";

const TIMEOUT_MS = 15_000;

export interface SiteDef {
  source: ObligatorySource;
  url: string;
}

export const HTTP_SITES: SiteDef[] = [
  {
    source: "Welcome to the Jungle",
    url: "https://api.welcometothejungle.com/api/v1/jobs?query=graphiste&per_page=20",
  },
  {
    source: "France Travail",
    url: "https://candidat.francetravail.fr/offres/recherche?motsCles=graphiste&range=0-19",
  },
  {
    source: "Hellowork",
    url: "https://www.hellowork.com/fr-fr/emploi/recherche.html?k=graphiste&k_autocomplete=&l=France&l_autocomplete=",
  },
  {
    source: "ProfilCulture",
    url: "https://www.profilculture.com/emploi/recherche?motcle=graphiste",
  },
  {
    source: "JobCulture",
    url: "https://www.jobculture.fr/emploi?q=graphiste",
  },
];

export type FetchText = (url: string) => Promise<string>;

export async function fetchText(url: string): Promise<string> {
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(String(res.status));
  return res.text();
}

export async function collectSite(site: SiteDef, getText: FetchText = fetchText, now = new Date()): Promise<SiteCollect> {
  try {
    const body = await getText(site.url);
    return parseListingBody(body, site.source, now);
  } catch {
    return { offers: [], status: { source: site.source, count: 0, remark: "illisible" } };
  }
}

export async function collectHttpSites(getText: FetchText = fetchText, now = new Date()): Promise<SiteCollect[]> {
  const settled = await Promise.allSettled(HTTP_SITES.map((site) => collectSite(site, getText, now)));
  return settled.map((result, i) => {
    if (result.status === "fulfilled") return result.value;
    const source = HTTP_SITES[i].source;
    return { offers: [], status: { source, count: 0, remark: "illisible" } };
  });
}
