import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { parseLinkedInAlerts, loadLinkedInAlerts } from "../src/sites/linkedin.js";

const NOW = new Date("2026-12-07T18:00:00Z");
const body = fs.readFileSync(path.join("test", "fixtures", "linkedin-alert.txt"), "utf8");

test("alerte graphiste : lien retenu, développeur ignoré", () => {
  const result = parseLinkedInAlerts(
    [{ date: "2026-12-07T10:00:00Z", subject: "Alerte graphiste", body }],
    NOW,
  );
  assert.equal(result.offers.length, 1);
  assert.equal(result.offers[0].title, "Graphiste print");
  assert.equal(result.offers[0].urls[0], "https://www.linkedin.com/jobs/view/111");
});

test("format digest 2026 : CTA et intro n’écrasent pas le titre", () => {
  const digest = `Bonjour Luc,
Mazarine Group recrute au poste de Directeur/Directrice Artistique Junior. Cette suggestion correspond à votre alerte pour “directeur·rice artistique”.
Directeur/Directrice Artistique Junior
Mazarine Group
Ville de Paris

Cette entreprise recrute activement
Postulez avec un CV et un profil
Voir l’offre d’emploi : https://www.linkedin.com/comm/jobs/view/4500856940/?trk=1

---------------------------------------------------------
`;
  const result = parseLinkedInAlerts(
    [
      {
        date: "2026-12-07T10:00:00Z",
        subject: "Mazarine Group recrute : Directeur/Directrice Artistique Junior",
        body: digest,
      },
    ],
    NOW,
  );
  assert.equal(result.offers.length, 1);
  assert.equal(result.offers[0].title, "Directeur/Directrice Artistique Junior");
  assert.equal(result.offers[0].company, "Mazarine Group");
  assert.equal(result.offers[0].location, "Ville de Paris");
  assert.equal(result.offers[0].urls[0], "https://www.linkedin.com/jobs/view/4500856940");
});

test("message hors fenêtre écarté", () => {
  const result = parseLinkedInAlerts(
    [{ date: "2026-12-01T10:00:00Z", subject: "Alerte graphiste", body }],
    NOW,
  );
  assert.equal(result.offers.length, 0);
  assert.equal(result.status.remark, "aucune alerte");
});

test("liste vide : aucune alerte", () => {
  const result = parseLinkedInAlerts([], NOW);
  assert.equal(result.status.remark, "aucune alerte");
});

test("fichier absent : illisible", () => {
  const result = loadLinkedInAlerts(path.join("test", "fixtures", "absent-linkedin.json"), NOW);
  assert.equal(result.status.remark, "illisible");
});
