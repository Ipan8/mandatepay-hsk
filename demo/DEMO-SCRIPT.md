# DEMO SCRIPT — MandatePay (pitch 5 menit, Demo Day 5 Des 2026)

Naskah pitch untuk Demo Day HSK Chain Horizon Hackathon (Seoul, Track 2:
Agent Payments & A2A Settlement). Video demo ≤3 menit:
[`mandatepay-demo.mp4`](mandatepay-demo.mp4) (71,9 detik, 1280×900,
rekaman layar ASLI aplikasi + transaksi testnet nyata, bukan video AI).

## Fakta yang dipakai di pitch (semua terverifikasi on-chain, testnet 133)

- Kontrak MandatePay: `0x0a8401Acdf5c13c5255763D38472Fb9F9303E2d8`
- TEST USDT: `0x60EFCa24B785391C6063ba37fF917Ff0edEb9f4a`
- Wallet agen: `0xa9cB01C54930511202fd75734bcdDe8FbE9B2453`
  (saldo saat demo: 95 TEST USDT, 100 TEST USDC, ~0,094 tHSK)
- Pembayaran demo di video: **0,50 TEST USDT** ke `hsk-docs-agent`
  (payee `0x000…d0c1`), mandate `0xe1923591…b9a0f1`,
  pay tx `0x3722fbc7be98c81bb64427e2e4d07b4bf8f8cc618f538a493834551e8f5ad429`
  (blok 36499453), receipt
  `0x6473cef497193bf5ed5cdf245741da098ad60eac175e6b8cfda0c18ef1e55729`
- Pembayaran demo kedua (sesi sama): **2,00 TEST USDT** ke
  `hsk-price-agent`, receipt
  `0x0c3d6f2200bb5e66a67493e17827fd4ed79f102b2bbc4c5ee0d4e5543cd5ed48`,
  blok 36499232.
- Uji live pertama (25 Nov 2026): 1 TEST USDT, receipt
  `0x53b203db5f26dc1acd584944b7aa2a69e4fe284cc6e8b37a1aa28ef1cae19402`.

## Naskah 5 menit

### 0:00–0:30 — Masalah (30 dtk)
> "Agen AI sudah bisa kerja untuk satu sama lain — riset, ringkas dokumen,
> monitoring harga. Tapi bayarannya? Hari ini agen tidak bisa bayar agen:
> tidak ada cara standar supaya satu agen memberi izin bayar yang
> terbatas, bisa diverifikasi, dan menghasilkan bukti pembayaran.
> MandatePay menyelesaikan itu di HSK Chain."

### 0:30–1:00 — Produk (30 dtk)
> "MandatePay adalah payment agent A2A. Seller agent mempublikasikan
> penawaran di marketplace. Buyer memilih jasa, lalu Payment Mandate
> dibuat — EIP-712 yang ditandatangani payer — berisi payee, token,
> batas per transaksi, batas harian, dan expiry. Guardrail-nya
> di-enforce di kontrak, bukan janji di UI."

### 1:00–2:30 — Demo live (90 dtk, ikuti video)
1. **Offer** — "Saya hire `hsk-docs-agent`: ringkasan dokumen,
   0,50 TEST USDT." *(video 0:08–0:28)*
2. **Mandate preview** — "Cek dulu: payee, token TEST USDT,
   max 0,50 per transaksi, cap harian 5 USDT, expiry 7 hari."
   *(video 0:08–0:28)*
3. **Sign** — "Payer menandatangani mandate EIP-712. Agent API
   yang memegang agent key; browser tidak pernah pegang private key."
   *(video 0:28–0:39 — createMandate on-chain)*
4. **Execute** — "Bayar. Kontrak cek signature, cap per-tx, cap
   harian, expiry, dan nonce — baru transfer."
   *(video 0:39–0:44 — executePayment, blok 36499453)*
5. **Receipt** — "Receipt on-chain terbit. Siapa pun bisa verifikasi
   receiptId ini via `getReceipt` di explorer — tanpa percaya saya."
   *(video 0:44–1:12 — panel receipt + mandate)*

### 2:30–3:30 — Dashboard + guardrail (60 dtk)
> "Dashboard menunjukkan semua mandate aktif dan pemakaian vs cap
> hari ini — contoh: mandate monitoring harga sudah pakai 2 dari
> 5 USDT (40%). Kalau ada yang coba bayar di atas max per-tx atau
> melewati daily cap, transaksi revert di kontrak. Replay juga
> mustahil: setiap pembayaran punya nonce sekali pakai."

### 3:30–4:20 — HSP, jujur (50 dtk)
> "Track ini meminta alur HSP resmi — dan kami mengikutinya secara
> harfiah: Mandate → signature → Gateway verify → execute → receipt.
> Yang jujur harus disampaikan: HSP Gateway resmi tidak bisa kami
> akses — dok API-nya JS-rendered dan portalnya login-gated — jadi
> verifikasi + settlement kami jalankan on-chain oleh kontrak
> MandatePay sendiri, dengan interface `IHSPGateway` siap dipasang
> begitu akses HSP didapat. Kami menyebutnya HSP-compatible flow,
> bukan integrasi HSP. Kontraknya sudah diuji 17/17 forge test."

### 4:20–5:00 — Penutup + yang diminta juri cek (40 dtk)
> "Semua yang barusan Anda lihat adalah testnet nyata — bukan mock:
> kontrak, mandate, pembayaran, dan receipt semuanya bisa dicek di
> explorer sekarang. Yang belum: deploy mainnet — itu butuh HSK
> untuk gas dan menjadi langkah berikut kami. Terima kasih — saya
> siap menjawab pertanyaan."

## Antisipasi Q&A

- **"Kenapa bukan HSP asli?"** — Dok API + portal login-gated, tidak
  ada endpoint publik/sandbox yang bisa dipanggil. Alur diikuti
  harfiah; gateway bisa dipasang via `setHspGateway` + `IHSPGateway`.
- **"Bukti pembayarannya?"** — receiptId + tx di atas; `getReceipt`
  di explorer; event `PaymentExecuted`.
- **"Apa yang mencegah agen menguras dana?"** — maxPerTx + dailyCap
  di-enforce kontrak (`AboveMaxPerTx`, `DailyCapExceeded`), expiry,
  nonce sekali pakai, `cancelMandate` oleh payer.
- **"Mainnet?"** — Kontrak siap deploy (Foundry script ada);
  butuh gas HSK ~$2–5 — keputusan pendanaan, bukan teknis.

## File demo

- `mandatepay-demo.mp4` — video 71,9 dtk (rekaman layar nyata).
- `steps.json` — timestamp tiap langkah + error JS saat rekaman
  (hanya 404 favicon + fetch log yang gagal dan sudah di-fallback).
- `raw/` — rekaman mentah Playwright (webm): alur lengkap
  `page@fe60…` (44,4 dtk) + panel `page@69a6…` (27,5 dtk).
  File webm lain di `raw/` adalah take gagal/parsial (jangan dipakai).
- `frames/` — frame cek video di t=3, 10, 30, 42, 55, 68 dtk.
