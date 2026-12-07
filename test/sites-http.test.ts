import assert from "node:assert/strict";
import test from "node:test";
import { HTTP_SITES, collectSite } from "../src/sites/collect.js";
import { parseListingBody } from "../src/sites/listing.js";

const NOW = new Date("2026-12-07T12:00:00Z");

function body(date: string): string {
  return JSON.stringify({
    jobs: [
      {
        title: "Graphiste",
        company: "Atelier",
        location: "Paris",
        url: "https://example.test/1",
        date,
        remote: "aucun",
      },
    ],
  });
}

for (const site of HTTP_SITES) {
  test(`${site.source} : offre dans les 24 h`, () => {
    const result = parseListingBody(body("2026-12-07T08:00:00Z"), site.source, NOW);
    assert.equal(result.offers.length, 1);
    assert.equal(result.offers[0].sources[0], site.source);
    assert.equal(result.status.remark, "");
  });

  test(`${site.source} : offre trop vieille écartée`, () => {
    const result = parseListingBody(body("2026-12-05T08:00:00Z"), site.source, NOW);
    assert.equal(result.offers.length, 0);
    assert.equal(result.status.remark, "aucune offre");
  });

  test(`${site.source} : réponse vide illisible`, async () => {
    const result = await collectSite(site, async () => "", NOW);
    assert.equal(result.offers.length, 0);
    assert.equal(result.status.remark, "illisible");
  });
}
