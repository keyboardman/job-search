import fs from "node:fs";
import { offerId } from "../normalize.js";
import type { JobOffer, SourceStatus } from "../types.js";

const WINDOW_MS = 24 * 60 * 60 * 1000;
const ALERT_HINT =
  /graphiste|directeur(?:[\/·]?rice)?\s+artistique|directrice\s+artistique|direction\s+artistique|art[\s-]?director/i;
const SKIP_LINE =
  /^(voir l|postulez|cette entreprise|bonjour|votre alerte|démarquez|cet e-mail|vous recevez|gérez vos|se désabonner|©)/i;

export interface LinkedInMessage {
  date?: string;
  subject?: string;
  body?: string;
}

/** Titre / société / lieu = les 3 lignes utiles juste avant le lien d’offre. */
function extractCard(block: string): { title: string; company: string; location: string } | null {
  const lines = block
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const linkIdx = lines.findIndex((l) => /linkedin\.com\/(?:comm\/)?jobs\/view\/\d+/.test(l));
  if (linkIdx < 0) return null;
  const meta: string[] = [];
  for (let i = linkIdx - 1; i >= 0 && meta.length < 3; i--) {
    const line = lines[i];
    if (line.startsWith("http") || SKIP_LINE.test(line) || line.length > 120) continue;
    meta.unshift(line);
  }
  if (meta.length === 0) return null;
  return {
    title: meta[0] || "non précisé",
    company: meta[1] || "non précisé",
    location: meta[2] || "non précisé",
  };
}

export function parseLinkedInAlerts(messages: LinkedInMessage[], now = new Date()): {
  offers: JobOffer[];
  status: SourceStatus;
} {
  const offers: JobOffer[] = [];
  const seen = new Set<string>();
  for (const message of messages) {
    const stamp = message.date === "now" ? now.getTime() : message.date ? Date.parse(message.date) : NaN;
    if (Number.isNaN(stamp) || now.getTime() - stamp > WINDOW_MS || stamp > now.getTime()) continue;
    const blob = `${message.subject ?? ""}\n${message.body ?? ""}`;
    if (!ALERT_HINT.test(blob)) continue;
    const blocks = (message.body ?? "").split(/-{5,}/);
    for (const block of blocks) {
      const link = block.match(/https:\/\/www\.linkedin\.com\/(?:comm\/)?jobs\/view\/(\d+)/);
      if (!link) continue;
      const id = link[1];
      if (seen.has(id)) continue;
      const card = extractCard(block);
      if (!card || !ALERT_HINT.test(card.title)) continue;
      seen.add(id);
      offers.push({
        id: offerId(card.company, card.title, card.location),
        company: card.company,
        title: card.title,
        summary: "non précisé",
        location: card.location,
        remote: /t[ée]l[ée]travail|remote|à distance/i.test(block) ? "complet" : "non précisé",
        languages: "non précisé",
        date: new Date(stamp).toISOString().slice(0, 10),
        sources: ["LinkedIn Emplois"],
        urls: [`https://www.linkedin.com/jobs/view/${id}`],
      });
    }
  }
  return {
    offers,
    status: {
      source: "LinkedIn Emplois",
      count: offers.length,
      remark: offers.length === 0 ? "aucune alerte" : "",
    },
  };
}

export function loadLinkedInAlerts(filePath: string, now = new Date()): { offers: JobOffer[]; status: SourceStatus } {
  if (!fs.existsSync(filePath)) {
    return { offers: [], status: { source: "LinkedIn Emplois", count: 0, remark: "illisible" } };
  }
  try {
    const raw = JSON.parse(fs.readFileSync(filePath, "utf8")) as { messages?: LinkedInMessage[] };
    if (!Array.isArray(raw.messages)) {
      return { offers: [], status: { source: "LinkedIn Emplois", count: 0, remark: "illisible" } };
    }
    return parseLinkedInAlerts(raw.messages, now);
  } catch {
    return { offers: [], status: { source: "LinkedIn Emplois", count: 0, remark: "illisible" } };
  }
}
