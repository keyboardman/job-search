import fs from "node:fs";
import { offerId } from "../normalize.js";
import type { JobOffer, SourceStatus } from "../types.js";

const WINDOW_MS = 24 * 60 * 60 * 1000;
const ALERT_HINT = /graphiste|directeur(?:rice)?\s+artistique|directrice\s+artistique|direction\s+artistique/i;

export interface LinkedInMessage {
  date?: string;
  subject?: string;
  body?: string;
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
      seen.add(id);
      const lines = block
        .split("\n")
        .map((l) => l.trim())
        .filter((l) => l && !l.startsWith("http") && !/^voir l/i.test(l) && !/^postulez/i.test(l) && !/^votre alerte/i.test(l));
      const title = lines.at(-3) || lines[0] || "non précisé";
      const company = lines.at(-2) || "non précisé";
      const location = lines.at(-1) || "non précisé";
      if (!ALERT_HINT.test(title)) continue;
      offers.push({
        id: offerId(company, title, location),
        company,
        title,
        summary: "non précisé",
        location,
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
