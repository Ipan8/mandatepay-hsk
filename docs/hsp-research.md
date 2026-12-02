# Riset HSP (HashKey Settlement Platform) + Manual HashFans

**Tanggal riset:** 25 Nov 2026, ~07:50 WIB (00:50 UTC)
**KOREKSI EDISI (25 Nov ~08:12):** link `hskchainindia` di dokumen ini adalah edisi India yang **SUDAH TUTUP** (deadline 2 Nov, pemenang sudah diumumkan). Edisi live = **Seoul** (`hskchainseoul`, deadline 3 Des 11:00 WIB). Guide agentic-payment India **kontennya tetap valid** (alurnya sama), tapi semua pendaftaran/submit HANYA via Seoul: https://dorahacks.io/hackathon/hskchainseoul/detail. Registrasi Ipan8 selesai 25 Nov ~08:12 (104 hackers terdaftar).
**Tujuan:** Alur resmi Track 2 — Payment Mandate → signature wallet → HSP Gateway verifikasi + eksekusi on-chain.
**Metode:** Riset teks saja (fetch halaman + web search). TIDAK ada akun yang dibuat, TIDAK ada login/registrasi.
**Status:** Dok API HSP **ditemukan lokasinya, tapi isinya TIDAK berhasil diekstrak** lewat fetch teks (situs JS-rendered). Lihat verdict di bawah.

---

## 1. Ringkasan eksekutif

| Pertanyaan | Jawaban |
|---|---|
| Apakah dok API HSP ada? | **Ya, ada** — situs resmi "HashKey Merchant — API Documentation" di `https://hashkey-merchant.github.io/` |
| Apakah endpoint/auth bisa dibaca? | **Tidak (lewat riset teks).** Situsnya SPA/Docsify — fetch teks hanya mengembalikan shell kosong + toggle bahasa. Endpoint, base URL API, dan format auth TIDAK terlihat. |
| Apakah HSP Gateway bisa dipakai langsung? | **Belum terbukti.** Satu-satunya akses yang terkonfirmasi adalah dashboard merchant yang **login-gated** (`https://hsp.hashkey.com/` / `https://merchant.hashkey.com/`). Tidak ada bukti API key publik / sandbox terbuka. |
| Apakah manual HashFans ketemu? | **Belum.** `https://hashfans.io/` hidup; halaman `/docs` hanya berisi info network (RPC, chain ID, faucet). Menu atas + manual HSP tidak terekstrak lewat fetch teks — butuh live browser. |
| Apakah ada "HSP Agentic Payment Guide" resmi? | **Ya, ada tautannya** — `https://dorahacks.io/hackathon/hskchainindia/agentic-payment-guide` — tapi fetch teks gagal HTTP 405. Butuh live browser. *(Edisi India, SUDAH TUTUP 2 Nov — konten guide tetap valid; pendaftaran/submit via Seoul.)* |

**Verdict: BUTUH AKUN / AKSES LIVE BROWSER — bukan "tidak ada API publik".**
Dok API resmi itu ADA (bukan fiktif), tapi (a) isinya tidak terbaca tanpa JS render, dan (b) gateway-nya lewat dashboard merchant yang login-gated. Sampai ada yang membuka kedua halaman itu di live browser, **rencana utama tetap fallback kontrak-sendiri** (mandate + settlement kita implementasi on-chain sendiri, pola x402/EIP-3009 seperti yang dipakai kompetitor AgentSettle).

---

## 2. Semua URL yang dicek (hidup/mati)

### 2.1 Halaman hackathon DoraHacks

| URL | Status | Isi relevan |
|---|---|---|
| https://dorahacks.io/hackathon/hskchainseoul/detail | **HIDUP** (crawl 23 Nov 2026) | Track 2: "Use HSP's API for agent-to-agent payments. The Payment Agent takes the receiving agent's payment terms and creates a Payment Mandate. After completing the wallet signature, it uses HSP's existing Gateway to verify and execute the on-chain payment." Baris "b. HSP API documentation" — **teks polos, TIDAK ada hyperlink yang terekstrak**. Juga: "The HSP user manual is in the top menu at HashFans." (Submission Requirements). Deadline: 3 Des 2026 13:00 KST. Prize Track 2: 6.000 USDT. |
| https://dorahacks.io/hackathon/hskchainindia/agentic-payment-guide | **GAGAL via fetch teks — HTTP 405** (25 Nov 2026) | Judul link (dari edisi India, sudah tutup): "HSP Agentic Payment — Setup and Execution Guide". Ini kemungkinan dokumen kunci — **butuh live browser**. Jangan retry fetch teks apa adanya. (Kontennya berhasil diekstrak via browser task 25 Nov 08:03 — lihat `docs/hsp-browser-findings-2026-11-25.md` §2.) |

### 2.2 Dokumentasi HSP (HashKey Merchant)

| URL | Status | Isi relevan |
|---|---|---|
| https://hashkey-merchant.github.io/#/ | **HIDUP** (crawl 9 Nov 2026) | Judul: "HashKey Merchant — API Documentation". **Hanya shell:** "繁体中文 · English" — tidak ada satu pun endpoint/teks dok yang terekstrak. Situs SPA (Docsify, terlihat dari hash routing `#/`). Isi butuh JS render (live browser) atau sumber markdown repo-nya. |
| https://merchant.hashkey.com/zh-TW/dashboard/login | **HIDUP** (crawl 25 Nov 2026) | "HashKey Merchant — 商戶後台 (Merchant Dashboard)". Aset gambar di-load dari `hsp.hashkey.com` (logo-hsp.svg, background-big.png) → domain ini adalah front-end HSP. Hanya halaman login. |
| https://hsp.hashkey.com/ | **HIDUP** (crawl 25 Nov 2026) | "HashKey Merchant — Merchant Dashboard" + toggle English/繁體中文. **Ini portal HSP.** Tidak ada konten publik di luar login. |

### 2.3 HashFans

| URL | Status | Isi relevan |
|---|---|---|
| https://hashfans.io/ | **HIDUP** (crawl 25 Nov 2026) | "Hash Fans: Developer Community — A modern, open community for builders. Explore docs, hackathons, ecosystem apps, and tools." Klaim "Trusted by 2000+ Devs". Tombol: Start Building / Explore Ecosystem. Menu atas tidak terekstrak. |
| https://hashfans.io/docs | **HIDUP** (crawl 25 Nov 2026) | **Hanya Network Infos:** Mainnet — RPC `https://mainnet.hsk.xyz`, ChainID 177, token HSK, explorer `https://hashkey.blockscout.com`. Testnet — RPC `https://testnet.hsk.xyz`, ChainID 133, explorer `https://testnet-explorer.hsk.xyz`, + link Faucets. **Tidak ada manual HSP di halaman ini.** |
| https://hashfans.io/ecosystem | **HIDUP** (crawl 25 Nov 2026) | Daftar proyek ekosistem (6 RWA?/7 DeFi — teks terpotong). Tidak ada manual HSP. |
| https://hashfans.com | **TIDAK DICOBA LANGSUNG** | Hasil search mengarah ke `hashfans.io` sebagai domain resmi (tertaut dari edisi India yang sudah tutup). `.com` tidak ditemukan di hasil search — anggap bukan domain resmi. |

### 2.4 Sumber pendukung (HSP itu sendiri)

| URL | Status | Isi relevan |
|---|---|---|
| https://www.prnewswire.com/news-releases/hashkey-settlement-platform-hsp-and-onerway-announce-strategic-partnership-to-shape-the-future-of-on-chain-payments-and-support-cross-border-commerce-development-302868883.html | **HIDUP** (PR, 3 Sep 2026) | Konfirmasi resmi 2 modul inti HSP: **Master Account** (agregasi + distribusi dana merchant on-chain) dan **Settlement Protocol** (standar verifikasi otorisasi transaksi). HSP terintegrasi AML on-chain; custody + OTC via entitas berlisensi HashKey Group. ONERWAY = mitra Web2 pertama (2.000+ merchant, lisensi UK EMI, EU PI, HK MSO, US MSB, SG MPI). **Tidak ada detail API/endpoint.** |
| https://group.hashkey.com/en/hashkey-on-chain-and-rd-technologies-form-deep-partnership-to-support-on-chain-testing-for-rdusd/ | **HIDUP** (2 Nov 2026) | RDUSD akan diintegrasikan ke HSP; disebut "reserve capacity for emerging scenarios such as automated AI agent payments". Konfirmasi HSP memang disiapkan untuk pembayaran agen AI. Tanpa detail teknis. |
| https://forum.conflux.fun/t/grant-proposal-for-hashkey-hsp-rwa-tokenization-platform/23645 | **HIDUP** | Proposal grant Conflux: "HSP … Equipped with open SDK/API interfaces" untuk merchant acquiring, cross-border settlement, micro-payments, DApp clearing. **TAPI** milestone-nya berbunyi "AI Agent API and official SDK documentation" sebagai deliverable masa depan (M1) — indikasi dok API agen mungkin masih dalam pengembangan/belum final. Link kunci di proposal: HSP Merchant Backend = `https://merchant.hashkey.com/zh-TW/dashboard/login`. |
| https://www.youtube.com/watch?v=EBvIWylq_n8 | **HIDUP** | Video kompetitor Track 2 **AgentSettle (Ultravioleta DAO)**: "HSP Agentic Payment integration is built and tested. Its first QA payment is pending HashKey testnet USDC." Spend caps 0,50 USDC/tx, 5,00 USDC/hari. Repo GitHub terpotong di hasil search (`https://github.com/0xultravioleta/age...`) — URL lengkap TIDAK berhasil dipulihkan. Bukti penting: bahkan tim yang sudah integrasi HSP pun **masih blocked menunggu testnet USDC HashKey**. |
| https://docs.hashkey.com/sg/en/ | **HIDUP** | Dok API **HashKey Exchange (SG)** — trading spot/futures, auth `X-HK-APIKEY` + HMAC SHA256. **BUKAN HSP.** Jangan tertukar: ini API exchange, bukan settlement platform. Sandbox: `https://api-glb.sim.hashkeydev.com`. |
| https://hashkeyglobal-apidoc.readme.io/reference/authentication-1 | **HIDUP** | Dok API HashKey Global (exchange). Juga **BUKAN HSP**. |

### 2.5 Domain kandidat yang mati / tidak relevan

| Kandidat | Hasil |
|---|---|
| `site:hashkey-merchant.github.io` (search) | **0 hasil** — dok HSP tidak terindeks mesin pencari. |
| `site:github.com hashkey-merchant` (search) | **0 hasil** — repo sumber dok tidak ditemukan lewat search. |
| `site:hashkey.com HSP` (search) | Hanya 1 hasil (artikel RDUSD di atas). Tidak ada halaman dok HSP di hashkey.com. |
| `docs.hskchain.net` / `docs.hashkeychain.net` | Tercantum sebagai "HSK Chain Token Documentation" di edisi India (sudah tutup) (sudah diverifikasi di `BUILD-PLAN.md` §3 — dok chain, bukan dok HSP). |

---

## 3. Isi dokumen yang berhasil ditemukan

### 3.1 Arsitektur HSP (dari PR Newswire 3 Sep 2026 + BlockchainReporter)

- **Master Account** — agregasi cerdas + distribusi dana on-chain milik merchant.
- **Settlement Protocol** — standar verifikasi otorisasi transaksi; setiap transaksi auditable; mekanisme AML on-chain native.
- **Custody + OTC** — disediakan entitas berlisensi HashKey Group; HSP adalah jalur teknis yang menghubungkan ke channel fiat berlisensi (mitra: ONERWAY).
- **Target pengguna HSP: merchant institusional / enterprise** (2.000+ merchant via ONERWAY; e-commerce lintas negara, gaming, langganan konten digital, SaaS). Bukan API publik self-serve untuk developer retail — ini konsisten dengan dashboard yang login-gated.

### 3.2 Alur Track 2 menurut DoraHacks (satu-satunya spesifikasi resmi alur)

1. Payment Agent menerima payment terms dari receiving agent.
2. Payment Agent membuat **Payment Mandate**.
3. Wallet signature atas mandate.
4. **HSP Gateway** memverifikasi + mengeksekusi pembayaran on-chain.

Tidak ada detail format mandate (EIP-712? JSON? field apa saja), tidak ada alamat gateway/kontrak, tidak ada daftar endpoint — semua itu diduga ada di "HSP API documentation" (hashkey-merchant.github.io) dan "HSP Agentic Payment — Setup and Execution Guide" (DoraHacks) yang keduanya belum terbaca.

### 3.3 Yang TIDAK ditemukan (gap)

- ❌ Base URL API HSP (tidak ada; portal `hsp.hashkey.com` hanya menampilkan login).
- ❌ Endpoint apa pun (verify mandate? execute payment? create settlement? — tidak ada yang terkonfirmasi).
- ❌ Format auth (API key? signature wallet? — tidak ada; analogi terdekat: HashKey Exchange pakai `X-HK-APIKEY` + HMAC SHA256, tapi itu produk lain).
- ❌ Contoh request/response.
- ❌ Syarat akun/registrasi resmi (apakah merchant onboarding butuh KYC institusional? apakah ada jalur khusus hackathon? — tidak ada info; halaman login tidak menjelaskan).
- ❌ Manual HSP di HashFans (lokasi "menu atas" tidak teridentifikasi lewat fetch teks).
- ❌ Repo GitHub lengkap AgentSettle (URL terpotong).

---

## 4. Verdict

### **BUTUH AKUN / AKSES LIVE BROWSER — HSP Gateway TIDAK BISA dipakai langsung dari riset teks ini.**

Alasan:

1. **Dok API resmi ADA** (`hashkey-merchant.github.io`) tapi isinya tidak terbaca tanpa JavaScript — endpoint + auth + contoh request masih terkunci di balik SPA.
2. **Portal HSP (`hsp.hashkey.com`) login-gated** — tidak ada jalur self-serve yang terlihat; HSP adalah produk merchant institusional, jadi akses API hampir pasti butuh akun merchant (kemungkinan + KYC/pendaftaran merchant).
3. **Panduan resmi hackathon ("HSP Agentic Payment — Setup and Execution Guide")** ada di DoraHacks tapi gagal di-fetch (HTTP 405) — dokumen ini kemungkinan berisi jawaban persis (cara daftar testnet, kredensial, endpoint gateway) dan WAJIB dibaca via live browser.
4. **Sinyal kompetitor:** AgentSettle — tim yang mengklaim integrasi HSP sudah jadi — masih menunggu testnet USDC HashKey untuk QA payment pertamanya. Artinya akses HSP testnet pun tidak instan.

### Implikasi untuk build (rekomendasi)

1. **Rencana utama = fallback kontrak-sendiri.** Implementasi Payment Mandate (EIP-712) + kontrak settlement/receipt sendiri di HSK Chain (mainnet chain 177 / testnet 133), pola x402/EIP-3009 seperti AgentSettle. Ini tidak bergantung pada akses HSP sama sekali dan tetap memenuhi narasi Track 2 ("mandate → signature → verifikasi + eksekusi on-chain") — verifikasi dilakukan oleh kontrak kita, bukan gateway HSP.
2. **Langkah berikut (butuh live browser, BUKAN subagent teks):**
   - Buka `https://hashkey-merchant.github.io/` di live browser → ekstrak semua endpoint + auth + contoh request.
   - Buka `https://dorahacks.io/hackathon/hskchainindia/agentic-payment-guide` (edisi India, sudah tutup — kontennya tetap valid, sudah diekstrak via browser task 25 Nov 08:03; dan cek padanan Seoul bila ada) → ekstrak Setup and Execution Guide lengkap.
   - Buka `https://hashfans.io/` → telusuri menu atas → temukan "HSP user manual".
   - Buka `https://hsp.hashkey.com/` → lihat apakah ada tautan registrasi / "request access" / kontak — catat syaratnya, JANGAN daftar sebelum ada go-ahead Ivan.
3. **Jika live browser mengonfirmasi akses HSP butuh akun merchant/KYC institusional** → HSP Gateway resmi DINYATAKAN tidak bisa dipakai dalam tenggat hackathon (deadline 3 Des 2026); fallback kontrak-sendiri menjadi final, dan submission tetap menyebut HSP sebagai inspirasi arsitektur (Master Account + Settlement Protocol) + menjelaskan kenapa gateway diganti kontrak sendiri.
4. **Tanyakan ke panitia (opsional, via channel resmi hackathon):** apakah ada kredensial testnet HSP khusus peserta / contact person HSP. AgentSettle yang blocked testnet USDC menunjukkan ini bottleneck umum — menanyakannya lebih awal lebih baik.

---

## 5. Kueri search yang dijalankan

- "HashKey Settlement Platform HSP API documentation"
- "HSP HashFans user manual HashKey"
- "HashKey HSP developer docs settlement platform"
- "site:hashkey.com HSP settlement"
- "HashFans HashKey HSK Chain fan platform"
- "HSP ONERWAY HashKey strategic partnership settlement"
- "\"hsp.hashkey.com\" HSP"
- "\"HashFans\" HSK Chain forum"
- "\"HSP Agentic Payment\" Setup Execution Guide dorahacks"
- "hashkey-merchant.github.io API documentation HSP"
- "github hashkey-merchant HSP docs repository"
- "\"hashfans.io\" HSP manual"
- "0xultravioleta agentsettle github HSP"
- "site:github.com hashkey-merchant"
- "site:hashkey-merchant.github.io"
- "\"agentic-payment-guide\" dorahacks HSP"
- "\"HashKey Merchant\" API Documentation payment order"
- "HSP \"payment mandate\" HashKey agent gateway verify execute"
- "\"HashKey Settlement Platform\" API merchant integration guide"

Semua pencarian di atas TIDAK menemukan satu pun halaman dok API HSP yang isinya terbaca sebagai teks (selain shell situs Docsify-nya).
