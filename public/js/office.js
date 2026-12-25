// Mesin kerja kantor: tiket → riset → desain → produksi → QA (maks 3 putaran) → promosi → Approval Inbox.
export const STEPS = [
  {k: 'plan', who: 'ceo', label: 'Rencana & tiket', col: 0}, {k: 'prd', who: 'riset', label: 'Riset & PRD', col: 0}, {k: 'design', who: 'desain', label: 'Design token', col: 1},
  {k: 'build', who: 'build', label: 'Produksi', col: 1}, {k: 'qa', who: 'qa', label: 'Uji kualitas', col: 2}, {k: 'market', who: 'copy', label: 'Paket promosi', col: 3}, {k: 'final', who: 'ceo', label: 'Laporan akhir', col: 4}];
export const BRAIN_FIELDS = [
  ['brand', 'Nama brand / studio', 'Wirdan Office AI'], ['owner', 'Nama pemilik', 'Pemilik'], ['focus', 'Fokus produk digital', 'Aplikasi web kecil dan template siap pakai'], ['market', 'Target pasar', 'UMKM Indonesia, guru, dan freelancer'], ['lang', 'Bahasa produk', 'Bahasa Indonesia, formal santai'],
  ['tone', 'Nada bicara', 'Profesional, hangat, langsung ke inti'], ['palette', 'Palet warna', 'Biru tua #0F172A, aksen #06B6D4, netral putih'], ['style', 'Gaya visual', 'Bersih, modern, mudah dibaca di HP'], ['ban', 'Hal yang dilarang', 'Klaim berlebihan, tampilan penuh sesak, menyalin pesaing']];
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'produk';
export const FENCE = /```html\s*\n?([\s\S]*?)(?:\n```|$)/i;
const getHtml = t => { const m = t.match(FENCE); let h = m ? m[1] : t; const i = h.search(/<!doctype|<html/i); if (i > 0) h = h.slice(i); const e = h.toLowerCase().lastIndexOf('</html>'); return e > 0 ? h.slice(0, e + 7) : h; };
const strip = t => t.trim().replace(/^```(?:markdown|md)?\s*\n([\s\S]*?)\n```$/i, '$1').trim();
const wait = (ms, sig) => new Promise((ok, no) => { const t = setTimeout(ok, ms); sig?.addEventListener('abort', () => { clearTimeout(t); no({code: 'aborted'}); }, {once: true}); });

export class Office {
  constructor(o) { Object.assign(this, o); this.projects = []; this.brain = Object.fromEntries(BRAIN_FIELDS.map(f => [f[0], f[2]])); this.live = null; this.running = null; this.ctl = null; }
  brainText() { return BRAIN_FIELDS.map(f => `- ${f[1]}: ${this.brain[f[0]]}`).join('\n') + `\n- Produk yang sudah ada: ${this.projects.filter(p => p.status === 'disetujui' && !p.demo).map(p => p.title).join(', ') || 'belum ada'}\n- Batas revisi otomatis: maksimal 3 putaran Produksi dan QA sebelum eskalasi ke Pemilik.\n- Wajib persetujuan Pemilik: publikasi, pengiriman pesan ke luar, pengeluaran uang, penghapusan permanen.`; }
  sys(who) { return `${this.skills[who].replace(/^---[\s\S]*?---\s*/, '')}\n\n=== COMPANY BRAIN ===\n${this.brainText()}\n\nAnda bekerja di dalam halaman web: Anda tidak bisa membuka berkas atau internet. Semua bahan ada di pesan ini. Tulis dalam bahasa produk pada Company Brain. Jangan menulis pembuka atau penutup di luar format.`; }
  file(p, name) { return p.files.find(f => f.name === name); }
  last(p, re) { return [...p.files].reverse().find(f => re.test(f.name))?.content || ''; }
  put(p, by, name, content) { const f = this.file(p, name); if (f) { f.content = content; f.by = by; } else p.files.push({by, name, content}); }
  async ask(prompt, tier, sig, onText) { // sambung otomatis bila jawaban terpotong
    let msgs = [{role: 'user', content: prompt}], all = '';
    for (let i = 0; i < 4; i++) { const r = await this.sample(msgs, {modelTier: tier, cache: false, signal: sig, onText: ({text}) => onText(all + text)}); all += r.text; if (!r.truncated) return all; msgs = [{role: 'user', content: prompt}, {role: 'assistant', content: all}, {role: 'user', content: 'Jawaban terpotong. Lanjutkan persis dari karakter terakhir, tanpa mengulang dan tanpa pembuka.'}]; }
    throw {code: 'terlalu_panjang', message: 'Hasil terlalu panjang untuk diselesaikan. Coba target yang lebih kecil.'}; }
  prompt(p) { const s = p.step, prd = this.last(p, /^PRD_/), tok = this.last(p, /^design-tokens/), html = this.last(p, /^index\.html/), goal = `TARGET PEMILIK:\n${p.goal}`, note = p.note ? `\n\nCATATAN REVISI DARI PEMILIK (wajib dipenuhi):\n${p.note}` : '';
    const T = {
      plan: `${goal}\n\nTugas: tulis rencana proyek dengan Format Output Standar Anda, ditambah daftar tiket per divisi. Maksimal 18 baris. Baris pertama persis: "## Ringkasan Proyek: [Nama Produk singkat]". Hasil akhirnya satu aplikasi atau dokumen web dalam satu berkas HTML mandiri.`,
      prd: `${goal}\n\nRENCANA CEO:\n${this.last(p, /^RENCANA_/)}\n\nTugas: tulis PRD dengan Format Output Standar. Maksimal 4 fitur inti yang bisa selesai dalam satu berkas HTML tanpa server. Tandai asumsi sebagai asumsi.`,
      design: `${goal}\n\nPRD:\n${prd}\n\nTugas: tulis design-tokens.md yang ringkas (maksimal 35 baris): warna dengan kode hex, huruf, jarak, tombol, tata letak HP 360px dan desktop, serta kontras minimal 4.5:1.`,
      build: `${goal}\n\nPRD:\n${prd}\n\nDESIGN TOKEN:\n${tok}${html ? `\n\nVERSI SAAT INI:\n\`\`\`html\n${html}\n\`\`\`\n\nLAPORAN QA TERAKHIR:\n${this.last(p, /^QA_REPORT/)}` : ''}${note}\n\nTugas: ${html ? 'perbaiki versi saat ini sesuai semua temuan dan catatan, lalu tulis ulang berkas lengkapnya' : 'bangun produknya'} sebagai SATU berkas HTML mandiri (CSS dan JavaScript di dalamnya). Semua fitur PRD harus berfungsi. Tanpa sumber luar, tanpa alert/confirm/prompt; localStorage hanya di dalam try/catch. Kode ringkas, maksimal sekitar 350 baris. Jawab HANYA dengan satu blok \`\`\`html.`,
      qa: `PRD:\n${prd}\n\nPRODUK (index.html):\n\`\`\`html\n${html}\n\`\`\`${note}\n\nTugas: audit produk dengan menelusuri kodenya baris demi baris terhadap tiap kriteria PRD, kasus tepi, dan tampilan 360px. Ini putaran ke-${p.round} dari 3. Pakai Format Output Standar. Baris kedua persis "- **Status Akhir**: PASS" atau "- **Status Akhir**: FAIL". FAIL hanya bila ada temuan Kritis yang nyata dan bisa ditunjukkan lokasinya di kode.`,
      market: `PRD:\n${prd}\n\nPRODUK FINAL (index.html):\n\`\`\`html\n${html}\n\`\`\`\n\nTugas: tulis MARKETING_KIT lengkap dengan Format Output Standar. Klaim hanya fitur yang benar-benar ada di kode.`,
      final: `${goal}\n\nBERKAS SELESAI: ${p.files.map(f => f.name).join(', ')}\n\nLAPORAN QA TERAKHIR:\n${this.last(p, /^QA_REPORT/)}\n\n${p.escalated ? 'QA gagal 3 kali. Ini laporan eskalasi: jelaskan hambatannya dan pilihan yang tersedia bagi Pemilik.' : 'Produk lolos QA dan paket promosi siap.'}\n\nTugas: tulis laporan akhir untuk Pemilik, maksimal 10 baris, dengan Format Output Standar.`};
    return this.sys(STEPS.find(x => x.k === s).who) + '\n\n=== TUGAS ===\n' + T[s]; }
  demoText(p) { const S = this.samples, by = n => S.find(f => n.test(f.name)).content, s = p.step; if (s === 'plan') return by(/^RENCANA/); if (s === 'prd') return by(/^PRD/); if (s === 'design') return by(/^design/); if (s === 'build') { const h = by(/index/); return p.round > 1 ? h : h.replace(/ {2}if\(m\+p>=\.95\).*\n/, ''); } if (s === 'qa') return by(p.round > 1 ? /putaran-2/ : /putaran-1/); if (s === 'market') return by(/^MARKETING/); return by(/^LAPORAN/); }
  create(goal, demo) { const p = {id: 'p' + Date.now(), title: demo ? 'Kalkulator Harga Jual' : goal.split(/\s+/).slice(0, 6).join(' '), goal, demo: !!demo, step: 'plan', round: 1, files: [], status: 'berjalan', created: Date.now(), log: []}; this.projects.unshift(p); return p; }
  stop() { this.ctl?.abort(); }
  async run(p) { if (this.running) return; this.running = p; this.ctl = new AbortController(); const sig = this.ctl.signal; p.status = 'berjalan'; p.error = ''; this.changed(p); let prev = null;
    try { while (p.step) { const st = STEPS.find(s => s.k === p.step), who = st.who;
        this.live = {p, who, st, text: '', phase: 'jalan'}; this.changed(p); if (prev && prev !== who) await this.handoff(prev, who, st); else await this.start(who, st); if (sig.aborted) throw {code: 'aborted'};
        this.live.phase = 'kerja'; this.changed(p); let text; const on = t => { this.live.text = t; this.stream(this.live); };
        if (p.demo) { text = this.demoText(p); const n = 46; for (let i = 1; i <= n; i++) { await wait(105, sig); on(text.slice(0, text.length * i / n | 0)); } } else text = await this.ask(this.prompt(p), ['ceo', 'build'].includes(who) ? 'complex' : 'default', sig, on);
        this.finish(p, st, text); prev = who; await this.save(p); this.changed(p); await wait(500, sig); }
      p.status = p.escalated ? 'eskalasi' : 'menunggu'; await this.save(p); this.done(p, prev);
    } catch (e) { p.status = 'jeda'; p.error = e?.code === 'aborted' || sig.aborted ? 'Dihentikan oleh Anda. Pekerjaan yang sudah selesai tetap tersimpan.' : e?.code === 'rate_limited' ? 'Batas pemakaian Claude tercapai. Tunggu sebentar, lalu lanjutkan.' : e?.code === 'not_granted' ? 'Izin memakai Claude belum diberikan. Lanjutkan untuk meminta izin lagi.' : 'Pekerjaan terhenti: ' + (e?.message || 'gangguan sambungan') + '.'; await this.save(p); this.failed(p); }
    this.live = null; this.running = null; this.changed(p); }
  finish(p, st, text) { const s = p.step, t = strip(text), sl = () => slug(p.title);
    if (s === 'plan') { const m = t.match(/Ringkasan Proyek:\s*\**\[?([^\n\]*]+)/i); if (m && !p.demo) p.title = m[1].trim().slice(0, 60); this.put(p, 'ceo', `RENCANA_${sl()}.md`, t); p.step = 'prd'; }
    else if (s === 'prd') { this.put(p, 'riset', `PRD_${sl()}.md`, t); p.step = 'design'; } else if (s === 'design') { this.put(p, 'desain', 'design-tokens.md', t); p.step = 'build'; }
    else if (s === 'build') { const h = p.demo ? text : getHtml(text); if (!/<\/html>/i.test(h)) throw {message: 'berkas HTML dari Produksi tidak lengkap'}; this.put(p, 'build', 'index.html', h); p.step = 'qa'; }
    else if (s === 'qa') { this.put(p, 'qa', `QA_REPORT_putaran-${p.round}${p.rev ? '-revisi-' + p.rev : ''}.md`, t); const pass = /Status Akhir[*\s:]*\[?PASS/i.test(t); this.verdict(pass, p.round); if (pass) { p.escalated = false; p.step = 'market'; } else if (p.round >= 3) { p.escalated = true; p.step = 'final'; } else { p.round++; p.step = 'build'; } }
    else if (s === 'market') { this.put(p, 'copy', `MARKETING_KIT_${sl()}.md`, t); p.step = 'final'; } else { this.put(p, 'ceo', 'LAPORAN_PEMILIK.md', t); p.step = null; } }
  async decide(p, d, note) { if (d === 'revisi') { p.note = note; p.rev = (p.rev || 0) + 1; p.round = 1; p.escalated = false; p.step = 'build'; await this.save(p); return this.run(p); } p.status = d; await this.save(p); this.changed(p); }
  chat(who, hist, onText, sig) { const p = this.running || this.projects[0], ctx = p ? `Proyek terakhir: ${p.title} (${p.status}${p.demo ? ', contoh' : ''}). Berkas: ${p.files.map(f => f.name).join(', ') || 'belum ada'}.\n${p.files.filter(f => f.by === who).slice(-1).map(f => `Hasil kerja terakhir Anda (${f.name}):\n${f.content.slice(0, 5000)}`).join('')}` : 'Belum ada proyek.';
    const sys = this.sys(who) + `\n\n${ctx}\n\nSekarang Pemilik mengobrol langsung dengan Anda di kantor. Jawab sebagai karyawan ini, singkat (maksimal 120 kata), konkret, teks biasa tanpa format dokumen. Jangan mengaku sudah melakukan hal yang tidak tercatat di atas.`;
    return this.sample([{role: 'user', content: sys + '\n\nPemilik: ' + hist[0].text}, ...hist.slice(1).map(h => ({role: h.me ? 'user' : 'assistant', content: h.text}))], {cache: false, signal: sig, onText}); }
}
