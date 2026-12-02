# STRATEGI GATE — MandatePay · HSK Chain Horizon Hackathon Seoul

**Proyek:** MandatePay — Track 2 Agent Payments & A2A Settlement (HSP)
**Hackathon:** HSK Chain Horizon Hackathon · Seoul, via DoraHacks
**Status strategi:** ditulis 2 Des 2026, sebelum build agent + UI (kontrak + deploy testnet sudah selesai 25 Nov 2026)
**Submit target:** 3 Des 2026 09:00 WIB · **Hard deadline:** 3 Des 2026 11:00 WIB (13:00 KST)

---

## Rules

**Sumber resmi:** https://dorahacks.io/hackathon/hskchainseoul/detail — **Dibaca 2 Des 2026** (fetch teks mengembalikan salinan crawl 27 Nov 2026 07:45 UTC; isi halaman tidak berubah vs bacaan 25 Nov 2026 — deadline, hadiah, dan aturan identik).

**Ringkasan rules resmi:**

- Individu dan tim dari negara mana pun boleh ikut; entry harus orisinal dan dibangun/dibangun-ulang selama hackathon (20 Nov – 3 Des 2026).
- Build on HSK Chain, salah satu dari 2 track: Track 1 AI Agent Trading, Track 2 Agent Payments & A2A Settlement (HSP).
- Memakai produk/framework yang direkomendasikan resmi = bonus poin. Untuk Track 2: **wajib pakai HSP** (HashKey Settlement Platform) — alur resmi: Payment Agent terima payment terms agen penerima → buat Payment Mandate → wallet signature → HSP Gateway verifikasi + eksekusi pembayaran on-chain.
- **WAJIB deploy smart contract di HSK Chain MAINNET (chain ID 177).** Tim yang terpilih demo tanpa deployment mainnet otomatis kehilangan eligibilitas seleksi demo. Tim pemenang wajib mainnet untuk klaim hadiah.
- Tim yang bisa pitch langsung di Seoul dapat prioritas seleksi demo (kita remote = disadvantage kecil untuk slot demo, bukan untuk hadiah).
- Demo Day 5 Des 2026 (Seoul, online boleh, wajib hadir di jam yang ditentukan); pengumuman pemenang 6 Des 2026; hadiah dibayar ≤14 hari kerja setelah pengumuman.
- Penyelenggara tidak pernah memungut biaya apa pun (registrasi, review, submit gratis).

**Yang mendiskualifikasi:** telat submit (sistem tutup otomatis 3 Des 13:00 KST, telat = ditolak), tidak ada deploy mainnet (gugur seleksi demo + tidak bisa klaim hadiah), entry bukan orisinal / tidak dibangun selama hackathon, tidak build on HSK Chain.

**Format submit (standar DoraHacks BUIDL):** judul + deskripsi + repo GitHub publik + demo video + link live demo + alamat contract. Submit via https://dorahacks.io/hackathon/hskchainseoul/build.

**Deadline:** 3 Des 2026 13:00 KST = **3 Des 2026 11:00 WIB**. Submit target internal: 3 Des 2026 09:00 WIB (buffer 2 jam).

**Kriteria juri (resmi):** bobot TIDAK dipublikasikan — halaman resmi hanya menulis "Judges will review projects for a fair, comprehensive evaluation." Seleksi demo menekankan 3 sinyal: **completeness, technical maturity, innovation**. Lihat ## Juri Bayangan untuk asumsi kerja berbobot yang dipakai shadow judge.

---

## Pemenang

**Konteks penting:** edisi Seoul adalah edisi pertama HSK Chain Horizon Hackathon — **belum ada pemenang edisi sebelumnya yang bisa ditiru**. Pola pemenang di bawah ini dibangun dari (a) sinyal juri resmi, (b) kompetitor Track 2 yang sudah terlihat, dan (c) bar kualitas Track 1.

**Sinyal juri resmi (sumber: halaman DoraHacks, dibaca 2 Des 2026):**

- Seleksi demo menekankan completeness, technical maturity, innovation.
- Bonus poin untuk produk resmi yang direkomendasikan — Track 2 eksplisit minta HSP.
- Mainnet deploy adalah gate eligibilitas demo (bukan sekadar nilai tambah).

**Kompetitor Track 2 yang sudah terlihat — AgentSettle (Ultravioleta DAO):**

- Video YouTube 23 hari lalu (https://www.youtube.com/watch?v=EBvIWylq_n8): integrasi HSP Agentic Payment "built and tested", spend cap 0,50 USDC/tx dan 5,00 USDC/hari, x402 + EIP-3009 USDC + HSP, 1 receipt on-chain per task.
- Kelemahan mereka yang tercatat: **QA payment pertama masih pending testnet USDC HashKey** — bottleneck yang sama sudah kita pecahkan (open-mint TEST USDT/USDC terbukti tx nyata 25 Nov 2026, lihat docs/deployment-log-2026-11-25.md).
- Kontrak mainnet mereka terpotong di riset (`0xb8…`) — tidak ada bukti deploy mainnet lengkap yang bisa diverifikasi publik saat riset.

**Bar kualitas Track 1 (pelajaran, bukan kompetitor langsung) — Avow (https://www.avow.world/how):**

- Vault + mandate enforcement, grading Brier score, registry reputasi ERC-8004, 63 test kontrak, review independen, dana nyata.
- Riset mereka sendiri membuktikan bot naif rugi $39,33/30 hari setelah fee — standar "technical maturity" di hackathon ini tinggi; entry yang menang harus menunjukkan bukti kerja nyata, bukan klaim.

**Pola yang disimpulkan untuk menang di Track 2:**

1. Alur HSP diikuti harfiah (Mandate → signature → Gateway verify → execute) — atau, kalau gateway tidak bisa diakses, fallback kontrak-sendiri yang didokumentasikan jujur sebagai "HSP-compatible flow" (dok API HSP + merchant docs sudah diekstrak via browser 25 Nov 2026; akun merchant invite-only, sandbox Coordinator belum dipublish penyelenggara — lihat docs/hsp-browser-findings-2026-11-25.md).
2. Bukti on-chain yang bisa dicek juri di explorer (tx hash + receipt), bukan screenshot saja.
3. Guardrail on-chain (cap per-tx + harian di-enforce kontrak) sebagai differentiator teknis vs kompetitor yang cap-nya hanya janji.
4. Demo video yang menunjukkan produk jalan end-to-end, karena juri menilai completeness dari video + live demo.

---

## Frekuensi

**Angka field (hackathon):**

- Pendaftar terdaftar: **104 hackers** (angka field NYATA, terverifikasi saat registrasi Ipan8, 25 Nov 2026 ~08:12 WIB — lihat BUILD-PLAN.md §8 R7). **Angka terkini 2 Des 2026 BELUM TERVERIFIKASI** — fetch teks halaman DoraHacks hari ini tidak menampilkan jumlah hackers maupun jumlah submission (lihat ## Verifikasi Fakta).
- Jumlah pemenang dibayar per track: **3** (1st 3.000 / 2nd 2.000 / 3rd 1.000 USDT). Total hadiah Track 2: **6.000 USDT**.
- Submission efektif: pendaftar yang benar-benar submit biasanya 0,3 sampai 0,5 kali jumlah pendaftar (survei Devpost 700 builder: 38% builder kehabisan waktu — dipakai sebagai fraksi 0,38, bukan persen). Estimasi submission efektif Track 2 + Track 1 gabungan: 104 × 0,3 = **31** sampai 104 × 0,5 = **52** submission. Titik tengah: **40** submission.
- EV per entri: 6.000 USDT ÷ 40 submission = **150 USDT per entri** (rentang 6.000 ÷ 52 = 115 USDT sampai 6.000 ÷ 31 = 194 USDT). Ini EV atas hadiah Track 2 saja, sebelum dibagi 2 track — per track EV-nya tetap 6.000 ÷ submission track tersebut; kalau submission terbagi rata antar track (20 per track), EV per entri Track 2 = 6.000 ÷ 20 = **300 USDT**.
- Peluang dibayar (3 tempat dibayar dari 40 submission efektif): 3 ÷ 40 = 7,5% — di atas ambang lotere, dan field-nya kecil dibanding hackathon umum (104 pendaftar vs ratusan–ribuan di hackathon besar).
- Kepadatan angle: hanya **1 kompetitor Track 2 yang terlihat** (AgentSettle) dari 104 pendaftar — angle "payment mandate + receipt on-chain" praktis sepi. Track 1 jauh lebih padat (Avow sudah live di mainnet dengan dana nyata) — alasan Track 2 diambil.

**Kesimpulan frekuensi:** field kecil (104), pemenang dibayar 3 per track, EV per entri 150 USDT (titik tengah) — arena layak digas. Risiko utama bukan kepadatan field, melainkan gate mainnet (butuh gas ~$2–5, keputusan Ivan) dan HSP Gateway yang invite-only.

---

## Referensi

Referensi yang sudah dipelajari (minimal 3 terpenuhi — 6 di bawah):

1. **Halaman resmi hackathon:** https://dorahacks.io/hackathon/hskchainseoul/detail — rules, deadline, hadiah, kriteria juri (dibaca 2 Des 2026).
2. **Rencana build lengkap:** ~/workspace/hsk-horizon-01/BUILD-PLAN.md — aturan, fakta chain terverifikasi live, arsitektur, jadwal, risiko.
3. **Riset HSP + temuan browser:** ~/workspace/hsk-horizon-01/docs/hsp-browser-findings-2026-11-25.md — dok API HSP (base https://hsp-qa.hashkey.com, auth HMAC + JWT ES256K), merchant docs, HashFans developer guide, verdict fallback kontrak-sendiri.
4. **Log deploy testnet + proof mint:** ~/workspace/hsk-horizon-01/docs/deployment-log-2026-11-25.md — MandatePay 0x0a8401Acdf5c13c5255763D38472Fb9F9303E2d8, MockUSDT 0x80B416d32fD4A70161eeE887ac9bDAD43D93849b, 1 pembayaran 1 TEST USDT + receipt terverifikasi.
5. **Skill yang sudah ada — hackathon-submit-checklist:** ~/workspace/custom-skills/hackathon-submit-checklist/SKILL.md — jadwal kemasan bertahap T-72j → T-48j → T-24j, aturan langkah Ivan ≥24 jam sebelum deadline, Cek 5 COMPLETENESS + Cek 6 IVAN-STEPS di submit-gate.py. Dipakai untuk ## Kemasan di bawah.
6. **Skill yang sudah ada — audit kontrak Foundry:** ~/workspace/custom-skills/auditing-foundry-smart-contract-security/SKILL.md — dipakai untuk review MandatePay.sol sebelum mainnet deploy (cap, expiry, replay, receipt). Pendukung: ~/workspace/custom-skills/foundry-solidity/SKILL.md.
7. **Kompetitor Track 2:** https://www.youtube.com/watch?v=EBvIWylq_n8 — AgentSettle, HSP Agentic Payment integration, cap 0,50 USDC/tx, 5,00 USDC/hari.

---

## Strategi

**Differentiator konkret (bukan klaim umum):**

1. **Alur HSP harfiah + fallback jujur.** MandatePay mengikuti alur resmi persis: payment terms → Payment Mandate (EIP-712: payee, token, max per-tx, daily cap, expiry, nonce) → wallet signature → verifikasi + eksekusi on-chain → receipt. Karena HSP Gateway asli invite-only (akun merchant di-provision HashKey Operations, sandbox Coordinator belum dipublish), verifikasi + eksekusi dilakukan kontrak MandatePay sendiri — didokumentasikan eksplisit di submission sebagai "HSP-compatible flow", dengan arsitektur HSP (Master Account + Settlement Protocol) sebagai referensi desain. Kejujuran ini lebih kuat dari klaim integrasi palsu.
2. **Guardrail on-chain, bukan janji UI.** Cap per-transaksi (10 USDT) + cap harian (50 USDT) di-enforce DI KONTRAK — `executePayment` revert kalau lewat cap. Kompetitor AgentSettle memakai cap yang sama (0,50/5,00 USDC) tapi tidak ada bukti cap-nya on-chain.
3. **Receipt on-chain yang bisa diverifikasi siapa pun.** Setiap pembayaran menerbitkan receipt (event `PaymentExecuted` + record `getReceipt`) — juri bisa cek tx hash di explorer tanpa percaya screenshot. Sudah TERBUKTI di testnet 25 Nov 2026: receiptId 0x53b203db5f26dc1acd584944b7aa2a69e4fe284cc6e8b37a1aa28ef1cae19402, pembayaran 1 TEST USDT ke 0xCAFE, blok 36191869.
4. **Marketplace multi-agent, bukan 1-1.** Banyak seller agent mempublikasikan penawaran + payment terms; buyer agent memilih, mandate dibuat, dibayar, receipt diterbitkan. AgentSettle demo-nya 1-1.
5. **Bukti testnet lengkap sebelum mainnet.** 17/17 forge test PASS, deploy testnet + proof mint TEST USDT/USDC (open-mint terbukti tx nyata, bukan simulasi) + 1 live mandate test — semua tercatat dengan tx hash di docs/deployment-log-2026-11-25.md. Mainnet deploy adalah langkah yang sama persis (script sudah ada), hanya butuh gas ~$2–5.

**Kenapa entry ini menang:** field kecil (104 pendaftar), hanya 1 kompetitor Track 2 terlihat dan dia masih blocked QA payment, entry kita sudah punya bukti on-chain lengkap di testnet + guardrail on-chain + receipt terverifikasi. Yang kelihatan di hasil akhir: dashboard mandate aktif + pembayaran + receipt + pemakaian vs cap, video demo end-to-end (offer → mandate → sign → pay → receipt di explorer), repo publik dengan kontrak terverifikasi.

**Yang TIDAK diklaim:** integrasi HSP Gateway asli (tidak ada akses), mainnet deploy (menunggu gas Ivan — lihat ## Kemasan), dan "agen otonom penuh" (buyer agent demo via chat UI + skrip agent, bukan agen yang hidup 24/7).

---

## Juri Bayangan

**Model juri:** vision GLM-5.3-Flash via Runcrate (model yang sama dengan juri asli di arena MakeFun — dipakai di sini sebagai shadow judge karena juri HSK menilai dari video demo + screenshot UI + repo, semuanya visual). Mock teks HANYA cek kewarasan, BUKAN gate.

**Apa yang dinilai (vision):** screenshot UI (dashboard mandate, pembayaran, receipt, saldo vs cap) + video demo (rekaman 2 Des dari demo testnet yang jalan) + README + alamat kontrak di explorer. Shadow judge membandingkan entry kita vs kompetitor Track 2 (AgentSettle: video YouTube + klaim integrasi HSP, QA payment pending) dan vs sinyal juri resmi (completeness, technical maturity, innovation).

**Bobot rubrik — JUJUR: bobot juri HSK TIDAK dipublikasikan.** Halaman resmi hanya menulis "fair, comprehensive evaluation" + 3 sinyal seleksi demo (completeness, technical maturity, innovation). Tidak ada angka resmi seperti 35% di halaman mana pun. Supaya shadow judge bisa menimbang, dipakai **asumsi kerja eksplisit berlabel ASUMSI (bukan resmi)** — tiap sinyal 33%:

- **ASUMSI — Completeness 33%:** alur end-to-end jalan (offer → mandate → sign → pay → receipt), UI + dashboard + video + README lengkap.
- **ASUMSI — Technical maturity 33%:** kontrak dites (17/17 forge test), deploy testnet terbukti on-chain, guardrail on-chain, receipt terverifikasi di explorer.
- **ASUMSI — Innovation 33%:** marketplace multi-agent + receipt on-chain terverifikasi + fallback HSP-compatible yang jujur (bukan klaim integrasi palsu).
- **Gate eligibilitas (bukan bobot, tapi gugur):** mainnet deploy + pakai HSP / HSP-compatible flow. Tanpa mainnet = 0 di seleksi demo apa pun skornya.

**Catatan tambahan dari guide resmi HSP (edisi India, konten tetap valid):** kriteria HSP integration depth, agent autonomy, UX, innovation, technical quality — dipakai sebagai cek silang kualitatif, bukan bobot (tidak ada angka resmi di guide itu juga).

**Ambang gate (disetujui Ivan):** skor vision ≥60% = SUBMIT; 40–60% = REVISE sekali (perbaiki skor rubrik TERENDAH dulu sampai benar, baru submit); <40% = gratis tetap submit (entry ini gratis — tidak ada fee submit). Rencana: shadow judge vision jalan 2 Des 2026 setelah video demo direkam, SEBELUM submit 3 Des 09:00 WIB. Polish loop: perbaiki rubrik terendah dulu.

---

## Arena

**Angka EV arena (hackathon) — Dibaca 2 Des 2026:**

- Field/pendaftar: **104 hackers** terdaftar (terverifikasi 25 Nov 2026 saat registrasi; angka terkini 2 Des 2026 BELUM TERVERIFIKASI — halaman DoraHacks tidak menampilkan jumlah hackers/submission di fetch teks hari ini).
- Jumlah pemenang dibayar: **3 per track** (Track 2: 1st 3.000 / 2nd 2.000 / 3rd 1.000 USDT).
- Total hadiah track: **6.000 USDT** (total hackathon 12.000 USDT, 2 track).
- Submission efektif (estimasi): 104 × 0,3–0,5 = **31–52** submission; titik tengah **40**.
- **EV per entri: 6.000 ÷ 40 = 150 USDT** (rentang 115–194 USDT; kalau submission terbagi rata antar track, EV Track 2 = 300 USDT).
- Peluang dibayar: 3 ÷ 40 = 7,5% — jauh di atas arena lotere (<0,5%) dan field-nya kecil.
- Biaya masuk: **GRATIS** (registrasi + submit); satu-satunya biaya adalah gas mainnet ~$2–5 (keputusan Ivan, belum ada) — tanpa itu entry tidak eligible demo dan hadiah tidak bisa diklaim.

**Verdict arena:** layak digas. EV 150 USDT/entry dengan biaya $0–5 dan peluang dibayar 7,5% adalah arena terbaik di board hackathon minggu ini. Risiko utama bukan EV, melainkan gate mainnet (gas Ivan) — dimitigasi dengan submit tetap jalan 3 Des 09:00 WIB dan mainnet deploy segera setelah gas ada.

---

## Verifikasi Fakta

Tabel kwitansi klaim — tiap klaim tanggal/jadwal/status/quote punya baris sendiri. Tanggal baca: 2 Des 2026 (kecuali dinyatakan lain).

| Klaim | Sumber primer | Tanggal baca | Cakupan | Status |
|---|---|---|---|---|
| Deadline submit 3 Des 2026 13:00 KST = 11:00 WIB; sistem tutup otomatis, telat ditolak | https://dorahacks.io/hackathon/hskchainseoul/detail | Dibaca 2 Des 2026 (salinan crawl 27 Nov 2026) | Halaman detail resmi edisi Seoul saja | Terkonfirmasi, konsisten dengan bacaan 25 Nov 2026 |
| Total hadiah 12.000 USDT; Track 2 6.000 USDT (1st 3.000 / 2nd 2.000 / 3rd 1.000) | https://dorahacks.io/hackathon/hskchainseoul/detail | Dibaca 2 Des 2026 (salinan crawl 27 Nov 2026) | Halaman detail resmi edisi Seoul saja | Terkonfirmasi, konsisten dengan bacaan 25 Nov 2026 |
| Demo Day 5 Des 2026; pengumuman pemenang 6 Des 2026; jadwal pitch diumumkan 4 Des 2026 | https://dorahacks.io/hackathon/hskchainseoul/detail | Dibaca 2 Des 2026 (salinan crawl 27 Nov 2026) | Halaman detail resmi edisi Seoul saja | Terkonfirmasi |
| 104 hackers terdaftar | https://dorahacks.io/hackathon/hskchainseoul/build (daftar Hackers, dilihat saat registrasi Ipan8) | Dibaca 25 Nov 2026 ~08:12 WIB | Daftar hackers DoraHacks edisi Seoul saat registrasi | Terverifikasi 25 Nov 2026; **BELUM TERVERIFIKASI ulang 2 Des 2026** — fetch teks 2 Des tidak menampilkan jumlah hackers |
| Jumlah submission/proyek terkini 2 Des 2026 | https://dorahacks.io/hackathon/hskchainseoul/build | Dibaca 2 Des 2026 (salinan crawl 29 Nov 2026) | Halaman build DoraHacks edisi Seoul | **BELUM TERVERIFIKASI** — halaman hanya menulis "The organizer is reviewing Builds", tanpa angka submission |
| Kriteria juri: "fair, comprehensive evaluation"; seleksi demo: completeness, technical maturity, innovation; bobot tidak dipublikasikan | https://dorahacks.io/hackathon/hskchainseoul/detail | Dibaca 2 Des 2026 (salinan crawl 27 Nov 2026) | Halaman detail resmi edisi Seoul saja | Terkonfirmasi (ketiadaan bobot resmi juga terkonfirmasi — tidak ada angka di halaman) |
| Wajib deploy smart contract di HSK Chain mainnet; tanpa itu gugur seleksi demo | https://dorahacks.io/hackathon/hskchainseoul/detail | Dibaca 2 Des 2026 (salinan crawl 27 Nov 2026) | Halaman detail resmi edisi Seoul saja | Terkonfirmasi |
| MandatePay testnet 0x0a8401Acdf5c13c5255763D38472Fb9F9303E2d8; 1 pembayaran 1 TEST USDT + receipt terverifikasi | ~/workspace/hsk-horizon-01/docs/deployment-log-2026-11-25.md (RPC https://testnet.hsk.xyz) | Dibaca 25 Nov 2026 ~08:40 WIB | Testnet HSK chain 133 saja (bukan mainnet) | Terverifikasi on-chain (tx hash + receipt di log) |
| HSP Gateway invite-only; sandbox Coordinator/API key/repo belum dipublish penyelenggara | ~/workspace/hsk-horizon-01/docs/hsp-browser-findings-2026-11-25.md (browser task 25 Nov 2026) | Dibaca 25 Nov 2026 ~08:03–08:07 WIB | Dok merchant HSP + HashFans + portal hsp.hashkey.com | Terverifikasi via live browser 25 Nov 2026; status sandbox bisa berubah — cek ulang sebelum submit bila ada pengumuman |
| AgentSettle: integrasi HSP built and tested, QA payment pertama pending testnet USDC; cap 0,50 USDC/tx, 5,00 USDC/hari | https://www.youtube.com/watch?v=EBvIWylq_n8 | Dibaca 25 Nov 2026 | Video kompetitor Track 2 (Ultravioleta DAO) | Terverifikasi dari video; status QA bisa berubah |

---

## Kemasan

Kemasan (video demo + README + live URL) adalah 15–20% skor dan SELALU menumpuk di hari-H kalau tidak direncanakan — karena itu direncanakan di sini, bukan di checklist T-48j. Skill acuan: ~/workspace/custom-skills/hackathon-submit-checklist/SKILL.md (jadwal bertahap T-72j → T-48j → T-24j).

**Aturan "24 jam":** setiap langkah Ivan WAJIB bertanggal ≥24 jam sebelum deadline (3 Des 2026 11:00 WIB) — artinya paling lambat 2 Des 2026 11:00 WIB. Langkah Ivan yang melewati tenggat itu dicatat sebagai risiko, bukan disembunyikan.

**Jadwal milestone kemasan (deadline 3 Des 2026 11:00 WIB):**

- **Video demo — direkam 2 Des 2026** (dari demo testnet yang jalan: offer → mandate → sign → pay → receipt di explorer). JUJUR: tenggat ideal T-72 jam = 30 Nov 2026 **SUDAH LEWAT** — video tidak bisa direkam 30 Nov karena agent + UI baru selesai 2 Des. Mitigasi: rekam 2 Des dari demo testnet yang SUDAH TERBUKTI jalan (bukan mockup), durasi ≤3 menit, frame pertama = produk jalan. Kalau mainnet deploy menyusul sebelum submit, rekam ulang insert mainnet.
- **README final — 2 Des 2026.** README proyek (~/workspace/hsk-horizon-01/README.md) diperbarui: status testnet → bukti on-chain + alamat kontrak + cara coba + kejujuran fallback HSP-compatible. Tanpa penanda basi ("in progress", "coming soon").
- **Live URL — target 2 Des 2026.** UI chat + dashboard di-deploy publik (atau minimal demo video + repo publik + link explorer testnet sebagai bukti live). Verifikasi HTTP 200 dari VM dan dari luar sebelum submit.
- **Screenshot — 2 Des 2026.** Diambil dari produk live (dashboard + explorer), bukan mockup — dipakai shadow judge vision.
- **Verifikasi kemasan T-48j — 1 Des 2026 sudah lewat; verifikasi dilakukan 2 Des 2026** (cek: video ada di disk + durasi, README bersih, live URL 200, screenshot dari produk live). Keterlambatan vs jadwal ideal dicatat di sini, bukan ditutup-tutupi.

**Daftar langkah Ivan (masing-masing bertanggal, aturan "24 jam" berlaku):**

1. **Keputusan gas mainnet ~$2–5 — tenggat 2 Des 2026 11:00 WIB (24 jam sebelum deadline).** STATUS: tenggat ini SUDAH LEWAT saat strategi ditulis (2 Des ~11:11 WIB) dan keputusan belum ada. Risiko dicatat jujur: tanpa gas, entry tetap bisa di-submit 3 Des 09:00 WIB (submit tidak butuh mainnet), tapi TIDAK eligible seleksi demo dan TIDAK bisa klaim hadiah. Mitigasi: kontrak + script mainnet sudah siap; deploy dilakukan dalam hitungan menit begitu gas ada; video demo memakai testnet yang sudah terbukti.
2. **Demo Day 5 Des 2026 — info saja, bukan langkah.** Jadwal pitch online diumumkan 4 Des 2026; Suneo yang hadir pitch online, Ivan tidak perlu apa-apa (sudah dicatat di BUILD-PLAN.md §10).
3. **Tidak ada langkah Ivan lain.** Repo publik, upload video, submit DoraHacks — semuanya dikerjakan agen.

**Submit:** 3 Des 2026 09:00 WIB (buffer 2 jam sebelum sistem tutup 11:00 WIB), oleh agen via https://dorahacks.io/hackathon/hskchainseoul/build. Shadow judge vision jalan SEBELUM submit (2 Des 2026).
