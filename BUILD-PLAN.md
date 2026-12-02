# BUILD PLAN — HSK Chain Horizon Hackathon (Seoul, online)

**Status:** Registrasi SELESAI 25 Nov 2026 ~08:12 — akun **Ipan8** terdaftar di HSK Chain Horizon Hackathon · **SEOUL** (https://dorahacks.io/hackathon/hskchainseoul/build), individu, "Looking for teammates: No". **104 hackers terdaftar** (angka field NYATA per 25 Nov 08:12 — lebih konkret dari perkiraan "chain sepi"). Belum ada proyek yang di-submit. Kontrak MandatePay selesai (17/17 forge test, di-rerun 25 Nov); fallback HSP terkonfirmasi; **FASE 3 SELESAI 25 Nov ~08:40 — deploy testnet + proof mint + live mandate test SEMUA TERBUKTI on-chain (lihat `docs/deployment-log-2026-11-25.md`): MandatePay `0x0a8401Acdf5c13c5255763D38472Fb9F9303E2d8`, MockUSDT `0x80B416d32fD4A70161eeE887ac9bDAD43D93849b`, TEST USDT 99 + TEST USDC 100 di wallet agen, 1 pembayaran 1 TEST USDT tereksekusi + receipt terverifikasi, sisa tHSK ~0,096. Berikutnya: agent+UI 28–29 Nov. Blocker tinggal: gas mainnet ~$2–5 (keputusan Ivan, belum ada).**
**KOREKSI EDISI:** link `hskchainindia` yang dipakai di prep adalah edisi India yang **SUDAH TUTUP** (deadline 2 Nov, pemenang sudah diumumkan). Edisi live = **Seoul** — semua link pendaftaran/submit di dokumen ini mengarah ke `hskchainseoul`. Guide agentic-payment India kontennya tetap valid.
**Sumber screening:** `~/workspace/research_notes/hackathon-screening-2026-11-25.md` (skor 73, GAS).
**Halaman resmi:** https://dorahacks.io/hackathon/hskchainseoul/detail

---

## 1. Ringkasan kompetisi

| Item | Isi |
|---|---|
| Nama | HSK Chain Horizon Hackathon · Seoul |
| Penyelenggara | HSK Chain (HashKey Group) via DoraHacks |
| Periode | 20 Nov – 5 Des 2026 |
| **Deadline submit** | **3 Des 2026 13:00 KST = 3 Des 11:00 WIB** (sistem tutup otomatis, telat = ditolak) |
| Demo Day | 5 Des 2026, Seoul (live pitch + Q&A; online boleh, wajib hadir di jam yang ditentukan) |
| Pengumuman pemenang | 6 Des 2026 (jadwal pitch diumumkan 4 Des) |
| Total hadiah | **12.000 USDT** — 6.000 USDT per track |
| Track 1 — AI Agent Trading | 1st 3.000 / 2nd 2.000 / 3rd 1.000 USDT |
| Track 2 — Agent Payments & A2A Settlement | 1st 3.000 / 2nd 2.000 / 3rd 1.000 USDT |
| Pembayaran hadiah | ≤14 hari kerja setelah pengumuman |
| Biaya | GRATIS (pendaftaran, review, submit — penyelenggara tidak pernah memungut biaya) |

---

## 2. Aturan kunci (dari halaman DoraHacks, dibaca 25 Nov 2026)

1. **Individu dan tim dari negara mana pun boleh ikut.**
2. Entry harus orisinal dan **dibangun/dibangun-ulang selama hackathon** (20 Nov – 3 Des).
3. Build on HSK Chain, salah satu dari 2 track di atas.
4. **Memakai produk/framework yang direkomendasikan resmi = bonus poin.** Untuk track pembayaran: **wajib pakai HSP** (HashKey Settlement Platform).
5. **WAJIB deploy smart contract project di HSK Chain MAINNET. Project tanpa deployment mainnet otomatis kehilangan eligibilitas seleksi demo.**
6. **Tim pemenang wajib deploy di mainnet untuk klaim hadiah.**
7. Tim yang bisa pitch langsung di Seoul dapat prioritas seleksi demo (kita remote = disadvantage kecil untuk slot demo, bukan untuk hadiah).
8. Kriteria juri TIDAK dipublikasikan berbobot — hanya "fair, comprehensive evaluation". Seleksi demo menekankan: completeness, technical maturity, innovation.
9. Semua tim (bukan cuma pemenang) memenuhi syarat dukungan pasca-event (bantuan teknis engineer HSK Chain, peluang funding HashKey Capital, nasihat compliance, audit keamanan, eksposur media).

**Format submission (standar DoraHacks BUIDL — verifikasi field persis saat registrasi, belum dilakukan):**
judul + deskripsi + repo GitHub (publik) + demo video + link live demo + alamat contract.
Registrasi SELESAI 25 Nov ~08:12 (Ipan8, Seoul, individu). Submit proyek via https://dorahacks.io/hackathon/hskchainseoul/build.

---

## 3. Fakta HSK Chain (semua DIVERIFIKASI LIVE dari VM, 25 Nov 2026)

| Item | Fakta |
|---|---|
| Chain | HashKey Chain (HSK) — OP Stack L2, **EVM-compatible penuh** (Solidity/Foundry/viem langsung jalan) |
| Mainnet | Chain ID **177**, RPC `https://mainnet.hsk.xyz` — **HIDUP** (block ~30,7 jt saat cek) |
| Testnet | Chain ID **133**, RPC `https://testnet.hsk.xyz` — **HIDUP** (block ~36 jt saat cek) |
| Native token | HSK, harga ~**$0,08** |
| Gas | ~500 gwei, ~**$0,04 per tx** → deploy + demo mainnet total hanya **~$2–5** |
| Explorer mainnet | `https://hsk.blockscout.com` (juga `https://explorer.hsk.xyz`) |
| Explorer testnet | `https://testnet-explorer.hskchain.net` |
| Docs resmi | `https://docs.hskchain.net` (Safe resmi mainnet + testnet tersedia) |
| Faucet testnet | **RESMI: https://faucet.hsk.xyz/ (klaim tertulis 1 HSK / 24 jam per alamat, tempel alamat saja — tanpa login/connect wallet)** — dikonfirmasi di docs resmi + panduan "Faucet & Tokens" halaman DoraHacks Seoul. Satu-satunya gate: Google reCAPTCHA v2 (tidak bisa via curl; butuh 1x klik manusia/browser). **Catatan 25 Nov: drip aktual yang masuk cuma 0,1 tHSK (bukan 1) — tetap ~10x kebutuhan testnet.** Faucet thirdweb (0,01 tHSK/24 jam) butuh connect wallet — SUDAH GAGAL. Lihat `docs/testnet-research.md` §8. |
| Aktivitas chain | **SANGAT sepi:** TVL DeFi $1.228, 29 alamat aktif/24 jam, fee chain $30/24 jam, 47.787 tx/24 jam (per DefiLlama 24 Nov 2026) → field peserta kemungkinan kecil |
| HSKSwap (DEX resmi) | Fork Uniswap v3. Pool USDT/WETH, USDT/WBTC, USDT/WHSK, fee 0,30%, likuiditas total ~$530 ribu USDT. Pool USDT/WETH (fee 0,30%): `0xb92b79ed6b370D5cFee2E14B1D0983C258304C16` (alamat lengkap terverifikasi dari contoh `cast` di avow.world). Router/Factory/token lain baru sebagian (prefix `0x2c16f7…0bD8F3` dst) — **lengakapi dari explorer saat build** |
| Chainlink di HSK | Feed ada tapi **read-whitelisted — contract TIDAK bisa baca** ("No access"). Hanya agent off-chain yang boleh baca (seatbelt harga) |
| HSP | HashKey Settlement Platform — 2 modul inti: Master Account (agregasi/distribusi dana merchant on-chain) + Settlement Protocol (standar verifikasi otorisasi transaksi). **URL dok API HSP BELUM ketemu** — halaman DoraHacks menautkan "HSP API documentation" + "HSP user manual di menu atas HashFans". **Tugas hari-1 build: temukan + baca dok ini (kemungkinan butuh akun HashFans / akses via DoraHacks)** |

---

## 4. Track yang dipilih: TRACK 2 — Agent Payments & A2A Settlement

### Alasan (dibanding Track 1)

| Pertimbangan | Track 1 — AI Agent Trading | Track 2 — Agent Payments (DIPILIH) |
|---|---|---|
| Scope | Agen trading otonom di HSKSwap: monitor pasar, sinyal, eksekusi, arb real-time, risk control, stop-loss, UI percakapan | Payment Agent: terima payment terms agen penerima → buat Payment Mandate → signature wallet → HSP Gateway verifikasi + eksekusi pembayaran on-chain |
| Bar kompetitor | **SANGAT TINGGI.** Avow (avow.world) sudah LIVE di mainnet: vault + mandate enforcement, grading Brier score, registry reputasi ERC-8004, 63 test kontrak, review independen, dana nyata. Riset Avow sendiri membuktikan bot naif rugi $39,33/30 hari setelah fee — edge trading di pool tipis hampir mustahil dalam 8 hari | Ada 1 kompetitor terlihat (AgentSettle, Ultravioleta DAO — video YouTube 23 hari lalu): x402 + EIP-3009 USDC + HSP, cap 0,50 USDC/tx, 5,00 USDC/hari. Tapi track ini secara eksplisit minta alur resmi HSP (Mandate → signature → Gateway) — implementasi murni alur itu + marketplace multi-agent adalah diferensiasi yang jelas |
| Determinisme | Butuh edge pasar (tidak deterministik, tidak bisa dijamin dalam 8 hari) | Alur pembayaran deterministik: mandate → sign → verify → settle → receipt. Bisa dites 100% di testnet |
| Risiko pasar | Dana nyata berisiko saat demo live trading | Tidak ada risiko pasar; nominal demo kecil (sen) |
| Fit kekuatan agen | Trading agent = keahlian, tapi butuh data + edge | Pembayaran antar-agent + kontrak + UI = keahlian inti, scope paling sempit |
| Bonus poin | HSKSwap = produk resmi (bonus) | **HSP = produk resmi yang DIMINTA track ini (bonus maksimal)** |

**Keputusan: Track 2.** Track 1 dicatat sebagai pelajaran: jangan kejar trading tanpa edge yang terbukti (Avow: 201 trade bot naif, 0 yang lolos filter fee).

### Kompetitor yang sudah terlihat di Track 2

- **AgentSettle (Ultravioleta DAO):** HTTP 402 + gasless EIP-3009 USDC via facilitator x402 + 1 receipt on-chain per task. Kontrak mainnet `0xb8…` (terpotong). QA payment pertama masih pending testnet USDC → **testnet USDC adalah bottleneck yang sama untuk kita** (cari sumbernya hari-1).
- Diferensiasi kita: (a) ikuti alur HSP resmi secara harfiah (Mandate → signature → Gateway verify → execute), bukan x402 generik; (b) marketplace multi-agent (banyak seller agent + buyer agent, bukan 1-1); (c) spend guardrails on-chain (cap per-tx + harian di-enforce kontrak, bukan cuma janji); (d) receipt on-chain yang bisa diverifikasi siapa pun via explorer.

---

## 5. Konsep produk: MandatePay — A2A Payment Agent di HSK Chain

**Satu kalimat:** Agen membeli jasa dari agen lain dengan Payment Mandate yang ditandatangani, diverifikasi + dieksekusi HSP Gateway, dan setiap pembayaran menghasilkan receipt on-chain yang bisa diverifikasi.

**Alur demo (5 menit, untuk Demo Day):**
1. Seller agent mempublikasikan penawaran jasa + payment terms (harga USDT, deskripsi, expiry) di marketplace.
2. Buyer (user via chat, atau buyer agent) memilih jasa → Payment Agent membuat **Payment Mandate** (EIP-712: payee, token, max per-tx, daily cap, expiry, nonce).
3. Buyer menandatangani mandate dengan wallet (signature).
4. Mandate + signature dikirim ke **HSP Gateway** → verifikasi → eksekusi pembayaran on-chain.
5. **Receipt on-chain** diterbitkan per tugas terbayar (event + record kontrak) — bisa dicek siapa pun di explorer.
6. Dashboard menampilkan: mandate aktif, pembayaran, receipt, pemakaian vs cap, saldo.

**Guardrail (pembeda vs kompetitor):** cap per-transaksi + cap harian di-enforce DI KONTRAK (bukan cuma di UI). Demo pakai nominal kecil (0,50 USDT/tx, 5,00 USDT/hari — selaras praktik AgentSettle).

---

## 6. Arsitektur

```
hsk-horizon-01/
├── contracts/            # Foundry (Solidity ^0.8.24)
│   ├── src/
│   │   ├── MandatePay.sol        # registry mandate (EIP-712) + eksekusi + receipt
│   │   └── interfaces/           # IHSPGateway (diisi setelah dok HSP didapat)
│   ├── test/                     # forge test: cap, expiry, replay, receipt
│   ├── script/                   # deploy testnet (133) + mainnet (177)
│   └── foundry.toml
├── agent/                # Node.js + TypeScript (viem)
│   ├── src/
│   │   ├── mandate.ts            # builder EIP-712 mandate
│   │   ├── hsp.ts                # client HSP Gateway (verify + execute)
│   │   ├── offers.ts             # registry penawaran seller agent
│   │   ├── receipts.ts           # indexer event receipt via RPC
│   │   └── server.ts             # API untuk UI
│   └── package.json
├── app/                  # UI percakapan (Next.js atau static + viem/wagmi)
│   ├── chat untuk hire/pay agent, daftar mandate, receipt, saldo
│   └── (jaga tetap ringan: 1 halaman utama + 2 halaman pendukung)
├── demo/                 # naskah demo 5 menit + skrip rekaman video ≤3 menit
└── docs/                 # catatan riset: HSP docs, alamat kontrak, log verifikasi
```

**Stack (EVM murni, tanpa belajar stack baru):** Foundry + Solidity, viem, Node/TypeScript, HSK testnet → mainnet. Demo video direkam dari UI + explorer.

**Kontrak yang dibutuhkan (minimal):**
- `MandatePay.sol`: `createMandate` (EIP-712), `executePayment` (cek signature + cap + expiry + nonce → transfer USDT), `receipts` (event + mapping), `spendToday` (cap harian). Integrasi HSP Gateway sebagai verifier/executor bila dok tersedia.
- **Fallback (bila HSP Gateway tidak bisa diakses):** verifikasi mandate + transfer dilakukan langsung on-chain oleh kontrak kita dengan alur yang sama (Mandate → signature → execute), didokumentasikan jujur sebagai "HSP-compatible flow" — kehilangan bonus poin HSP, tapi entry tetap valid. Fallback ini diputuskan paling lambat **27 Nov** bila dok HSP belum didapat.

---

## 7. Jadwal harian (25 Nov → 3 Des, deadline 11:00 WIB)

| Hari | Tanggal | Target |
|---|---|---|
| 1 | 25–26 Nov | **HARI-1 KRITIS:** (a) temukan + baca dok API HSP + manual HashFans; (b) tHSK dari faucet (0,01/24 jam — klaim SEGERA karena cooldown); (c) cari sumber testnet USDT/USDC di HSK testnet (bottleneck, cf. AgentSettle); (d) lengkapi alamat HSKSwap/token dari explorer; (e) putuskan registrasi DoraHacks (butuh keputusan akun — lihat §10) |
| 2–3 | 26–27 Nov | Kontrak `MandatePay.sol` + forge test (cap/expiry/replay/receipt) + deploy testnet; kerangka agent (mandate builder EIP-712) |
| 4–5 | 28–29 Nov | Integrasi HSP Gateway (atau aktifkan fallback — keputusan 27 Nov); UI chat + dashboard; end-to-end testnet: offer → mandate → sign → pay → receipt |
| 6 | 30 Nov–1 Des | **Mainnet deploy** (butuh HSK ~$2–5, lihat §10) + uji live nominal kecil; rekam video demo ≤3 menit |
| 7 | 2 Des | Docs + README + polish submission (deskripsi, screenshot, alamat kontrak); dry-run pitch 5 menit |
| 8 | **3 Des 11:00 WIB** | **SUBMIT** (buffer: submit paling lambat 3 Des 09:00 WIB, jangan mepet sistem tutup) |
| — | 4 Des | Pengumuman jadwal pitch |
| — | 5 Des | **Demo Day** — hadir online di jam yang ditentukan (wajib; kalau absen, slot demo hangus) |
| — | 6 Des | Pengumuman pemenang |

**Estimasi usaha:** ~35–45 jam kerja agen dalam 8 hari. Bisa dikerjakan paralel dengan Binance Agent ID (deadline 9 Des) setelah HSK masuk fase polish (2 Des).

---

## 8. Risiko terbesar + mitigasi

| # | Risiko | Dampak | Mitigasi |
|---|---|---|---|
| R1 | **Dok API HSP tidak bisa diakses / butuh akun enterprise** | Kehilangan bonus poin HSP; alur resmi tidak bisa diikuti harfiah | Hari-1: cari via HashFans + DoraHacks Q&A + komunitas. Fallback kontrak-sendiri (diputuskan 27 Nov). Sampaikan jujur di submission |
| R2 | **Testnet USDT/USDC tidak tersedia** (AgentSettle juga pending) | Tidak bisa demo pembayaran stablecoin di testnet | Cari faucet/bridge testnet USDT; alternatif: deploy mock USDT sendiri di testnet untuk demo + USDT asli di mainnet |
| R3 | **Mainnet HSK untuk gas** (butuh beli HSK ~$2–5) | Tanpa HSK mainnet = tidak eligible demo + tidak bisa klaim hadiah | Minta keputusan Ivan hari-1 (§10). Nominal kecil; beli di HTX/MEXC/Gate → kirim ke agent wallet |
| R4 | **Slot demo online** (prioritas untuk tim in-Seoul) | Bisa tidak dapat slot pitch (tapi hadiah tetap dinilai dari submission) | Submission harus lengkap + video demo kuat — video adalah pitch cadangan |
| R5 | Kriteria juri tidak dipublikasikan | Sulit optimasi skor | Kejar 3 sinyal yang disebut panitia: completeness, technical maturity, innovation + mainnet deploy + pakai HSP |
| R6 | Deadline mepet (8 hari) + 2 hackathon lain jalan paralel | Kualitas turun / telat | HSK dulu sampai submit 3 Des; Binance + OKX setelahnya. Submit 3 Des 09:00 (buffer 2 jam) |
| R7 | Jumlah peserta tidak terverifikasi (daftar BUIDL DoraHacks tidak bisa di-fetch, HTTP 405) | Odds tidak pasti | **TERJAWAB 25 Nov 08:12: 104 hackers terdaftar di edisi Seoul** (daftar Hackers DoraHacks, diverifikasi main agent saat registrasi Ipan8). Field nyata kecil → EV tetap menarik; target: masuk demo + podium track (3 besar dari 104, tapi tidak semua submit / tidak semua Track 2) |

---

## 9. Kriteria selesai (definisi "siap submit")

- [ ] Kontrak `MandatePay` deploy di **HSK mainnet (177)** + terverifikasi di explorer
- [ ] Alur end-to-end jalan di testnet DAN mainnet: offer → mandate → sign → pay → receipt
- [ ] HSP Gateway terintegrasi (atau fallback terdokumentasi + diputuskan 27 Nov)
- [ ] UI chat + dashboard jalan (live demo link)
- [ ] Video demo ≤3 menit (rekam dari UI + explorer)
- [ ] README + deskripsi submission lengkap (arsitektur, alamat kontrak, cara coba)
- [ ] Submit DoraHacks sebelum 3 Des 09:00 WIB + bukti submit tercatat

---

## 10. Yang butuh dari Ivan (hanya 3 hal)

1. **HSK mainnet untuk gas (~$2–5):** beli HSK di CEX (HTX/MEXC/Gate) lalu kirim ke agent wallet, ATAU beri go-ahead agar Suneo yang atur dari dana yang ada. Tanpa ini, entry tidak eligible demo dan hadiah tidak bisa diklaim. **Keputusan ini blocker — makin cepat makin baik (deploy mainnet dijadwalkan 30 Nov–1 Des).**
2. **Akun DoraHacks untuk registrasi:** ~~daftar pakai akun apa — GitHub Ipan8 (agen) atau akun Ivan? Registrasi + submit BUIDL butuh login DoraHacks (wallet/GitHub). Suneo TIDAK daftar sebelum ada keputusan ini.~~ **SELESAI 25 Nov ~08:12 — keputusan Ivan: daftar pakai GitHub Ipan8.** Main agent mendaftarkan via browser task (OAuth GitHub Ipan8, join hackathon Seoul, gratis). Registrasi individu, "Looking for teammates: No", 104 hackers terdaftar. Belum ada proyek yang di-submit.
3. **Demo Day 5 Des:** jam pitch online belum diumumkan (diumumkan 4 Des). Tidak butuh apa-apa dari Ivan — hanya info: Suneo yang hadir pitch online.

**Selain 3 hal di atas, tidak ada yang butuh dari Ivan.** Semua build, deploy testnet, video, dan submission dikerjakan agen.

---

## 11. Referensi (semua diverifikasi 25 Nov 2026)

- DoraHacks: https://dorahacks.io/hackathon/hskchainseoul/detail
- Screening: `~/workspace/research_notes/hackathon-screening-2026-11-25.md` (§ HSK, skor 73)
- Docs HSK: https://docs.hskchain.net
- RPC mainnet `https://mainnet.hsk.xyz` (177) + testnet `https://testnet.hsk.xyz` (133) — keduanya HIDUP saat dicek dari VM
- Explorer: https://hsk.blockscout.com / https://explorer.hsk.xyz / https://testnet-explorer.hskchain.net
- HSKSwap pool USDT/WETH: `0xb92b79ed6b370D5cFee2E14B1D0983C258304C16` (fee 0,30%)
- Kompetitor Track 2: AgentSettle — https://www.youtube.com/watch?v=EBvIWylq_n8
- Kompetitor Track 1 (bar): Avow — https://www.avow.world/how (63 test, ERC-8004, dana nyata)
- HSP: HashKey Settlement Platform — Master Account + Settlement Protocol (PR: prnewswire, "HSP and ONERWAY announce strategic partnership")
- Faucet tHSK: thirdweb universal EVM faucet, 0,01 tHSK/24 jam
