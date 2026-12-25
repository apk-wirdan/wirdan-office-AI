import { expect, test } from "vitest";
// Mesin berkas berupa JavaScript browser tanpa tipe, jadi diimpor lewat jalur dinamis.
const muat = (n: string): Promise<any> => import(/* @vite-ignore */ new URL(`../public/js/${n}.js`, import.meta.url).href);

test("Excel: rumus dihitung, ditulis, dan terbaca kembali", async () => {
  const x = await muat("excel");
  const b = x.susun({ judul: "Uji", sheets: [{ nama: "Gaji", baris: [["Tarif", 0.1], ["A", 1000], ["B", 3000], ["Total", "=SUM(B2:B3)", '=IF(SUM(C2:C3)=400,"cocok","salah")']], isi_ke_bawah: { "C2:C3": "=B2*$B$1" } }] });
  const lap = String(JSON.stringify(x.laporan(b)));
  expect(lap).toContain("4000");
  expect(lap).toContain("cocok");
  const balik = await x.bacaXlsx(x.tulisXlsx(b));
  expect(balik.sheets[0].nama).toBe("Gaji");
  expect(JSON.stringify(balik)).toContain("SUM(B2:B3)");
});

test("Surat: Word bisa ditulis dan dibaca kembali", async () => {
  const s = await muat("surat");
  const t = await s.bacaDocx(s.tulisDocx("# Undangan\n\n@@ Hal | **Rapat**\n\nDengan hormat & salam <b>", "Undangan"));
  for (const k of ["Undangan", "Rapat", "Dengan hormat & salam <b>"]) expect(t).toContain(k);
  expect(s.htmlDok("Halo <script>alert(1)</script>")).not.toContain("<script>");
});

test("Setiap jenis pekerjaan punya alur dan karyawan ber-skill", async () => {
  const t = await muat("tugas");
  const { readFileSync } = await import("node:fs");
  const skill = JSON.parse(readFileSync("public/data/skills.json", "utf8"));
  expect(t.KERJA.length).toBe(11);
  for (const k of t.KERJA.filter((k: any) => k.id !== "app")) {
    const l = t.langkah({ kind: k.id });
    expect(l.length, k.id).toBeGreaterThan(0);
    for (const s of l) expect(JSON.stringify(skill), `${k.id}: ${s.who}`).toContain(`"${s.who}"`);
  }
});
