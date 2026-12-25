// Menyusun skills/*/SKILL.md menjadi public/data/skills.json yang dibaca kantor.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
const ID = { "01-ceo-orchestrator": "ceo", "02-product-researcher": "riset", "03-builder-creator": "build", "04-ui-visual-designer": "desain", "05-qa-reviewer": "qa", "06-growth-copywriter": "copy" };
const dir = new URL("../skills/", import.meta.url);
const rows = readdirSync(dir).filter((d) => ID[d]).sort().map((d) => JSON.stringify({ id: ID[d], file: d, text: readFileSync(new URL(`${d}/SKILL.md`, dir), "utf8") }));
if (rows.length !== 6) throw new Error(`Butuh 6 SKILL.md, ditemukan ${rows.length}`);
writeFileSync(new URL("../public/data/skills.json", import.meta.url), `[\n${rows.join(",\n")}\n]\n`);
console.log("6 karyawan disusun");
