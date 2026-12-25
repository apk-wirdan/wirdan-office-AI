// Menyusun skills/*/SKILL.md menjadi public/data/skills.json yang dibaca kantor.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
const ID = { "01-ceo-orchestrator": "ceo", "02-product-researcher": "riset", "03-builder-creator": "build", "04-ui-visual-designer": "desain", "05-qa-reviewer": "qa", "06-growth-copywriter": "copy", "07-office-secretary": "ratna", "08-document-analyst": "nadia", "09-spreadsheet-specialist": "hendra", "10-graphic-designer": "putri", "11-video-producer": "mei", "12-motion-animator": "galih", "13-voice-narrator": "melati", "14-ads-strategist": "fajar" };
const dir = new URL("../skills/", import.meta.url);
const rows = readdirSync(dir).filter((d) => ID[d]).sort().map((d) => JSON.stringify({ id: ID[d], file: d, text: readFileSync(new URL(`${d}/SKILL.md`, dir), "utf8") }));
if (rows.length !== Object.keys(ID).length) throw new Error(`Butuh ${Object.keys(ID).length} SKILL.md, ditemukan ${rows.length}`);
writeFileSync(new URL("../public/data/skills.json", import.meta.url), `[\n${rows.join(",\n")}\n]\n`);
console.log(`${rows.length} karyawan disusun`);
