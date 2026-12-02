# app/ — MandatePay UI

UI statis satu halaman (HTML + CSS + JS vanilla, tanpa framework / build step).
Tidak ada dependency eksternal: RPC dibaca langsung via `fetch` JSON-RPC,
tanpa viem di browser.

## Yang ditampilkan (semua dari HSK testnet, chain 133 — LIVE)

- **Saldo wallet agen (read-only):** tHSK, TEST USDT, TEST USDC, allowance
  TEST USDT → MandatePay. Alamat agen
  `0xa9cB01C54930511202fd75734bcdDe8FbE9B2453`.
- **Hire & pay agent (chat):** pilih offer → preview mandate (payee, token,
  maxPerTx, dailyCap 5 USDT, expiry 7 hari) → sign (via Agent API) → bayar →
  receipt muncul.
- **Mandate aktif:** dibaca dari kontrak (`getMandate` + `spentTodayAmount`)
  + dari Agent API (`GET /mandates`). Pemakaian vs cap per-tx + harian
  (bar pemakaian, hari UTC).
- **Receipt on-chain:** event `PaymentExecuted` via `eth_getLogs` (chunk
  90.000 blok — RPC membatasi 100.000 blok/query), fallback ke Agent API
  (`GET /receipts?fromBlock=`), fallback terakhir `getReceipt` untuk
  receipt yang sudah diketahui. Semua baris link ke explorer.

## Kontrak (testnet)

| Item | Alamat |
|---|---|
| MandatePay | `0x0a8401Acdf5c13c5255763D38472Fb9F9303E2d8` |
| TEST USDT | `0x60EFCa24B785391C6063ba37fF917Ff0edEb9f4a` |
| TEST USDC | `0x47725537961326e4b906558BD208012c6C11aCa2` |
| RPC | `https://testnet.hsk.xyz` (chain 133) |
| Explorer | `https://testnet-explorer.hskchain.net` |

## Live demo

**https://mandatepay-hsk-ipan12.vercel.app/** (Vercel, production, deploy
2 Des 2026 — project `mandatepay-hsk`, deployment `dpl_AcocADNMQwLrzapMq7iRPziWWJTm`,
status READY; SSO Deployment Protection dimatikan via `update_project`
agar publik — verifikasi curl: HTTP 200 + HTML MandatePay).

Mode baca penuh dari URL live (saldo/mandate/receipt via RPC testnet
langsung). Alur sign/bayar butuh Agent API yang hanya jalan di
localhost:3100 — dari URL live, tombol sign/bayar menampilkan
"API offline" dengan jujur; untuk alur lengkap jalankan lokal
(lihat bawah) atau arahkan kolom API ke server agent yang reachable.

## Cara jalanin (lokal, alur lengkap)

Alur sign + bayar butuh Agent API (yang memegang agent key dan
menandatangani EIP-712). Tanpa API, UI tetap jalan dalam **mode baca**
(RPC langsung) — tombol sign/bayar akan bilang API offline.

```bash
# 1. Agent API (di terminal lain; sudah di-build: agent/dist/)
cd ~/workspace/hsk-horizon-01/agent
npm run build && npm start        # http://localhost:3100/health

# 2. UI + proxy /api/* -> :3100 (proxy dibutuhkan karena Agent API tidak
#    mengirim header CORS; panel baca tetap langsung ke RPC testnet)
cd ~/workspace/hsk-horizon-01/app
python3 serve.py 8080             # http://localhost:8080/
```

Buka `http://localhost:8080/`, klik satu offer → **Sign mandate** →
**Bayar sekarang**. Setiap klik membuat transaksi testnet nyata
(createMandate + executePayment, nominal 0,50–2,00 TEST USDT + gas tHSK
kecil). Jangan ulangi berkali-kali tanpa perlu — saldo TEST USDT agen
terbatas (95 USDT per 2 Des 2026 setelah demo).

## Cara coba (tanpa Agent API)

Serve folder ini dengan server statis apa pun, misal
`python3 -m http.server 8080` di `app/`, lalu buka
`http://localhost:8080/index.html`. Panel saldo/mandate/receipt tetap
jalan (baca RPC langsung). Isi kolom API dengan URL Agent API kalau ada
(default `/api` = proxy `serve.py`).

## Mode HSP — jujur

UI menampilkan badge **"HSP-compatible flow (on-chain fallback)"**.
HSP Gateway resmi **TIDAK** bisa dipakai: dok API-nya JS-rendered dan
portal merchant-nya login-gated (lihat `../docs/hsp-research.md`).
Alur yang dijalankan kontrak + agent adalah alur HSP secara harfiah
(Mandate → signature EIP-712 → verify → execute → receipt), tapi
verifikasi + settlement dilakukan on-chain oleh kontrak MandatePay
sendiri, bukan oleh gateway HashKey. Jangan klaim integrasi HSP di
submission — tulis "HSP-compatible".

## Catatan teknis

- `eth_getLogs` dari browser kadang gagal (`Failed to fetch` — RPC
  testnet mereset koneksi untuk range blok lama; `cast logs` dari
  terminal tidak kena). UI me-retry per chunk (2x) lalu fallback ke
  Agent API dan `getReceipt`. Ini perilaku RPC, bukan bug UI.
- `demo-drive.mjs` — driver Playwright untuk smoke test + rekaman demo
  (butuh Chromium `~/.cache/ms-playwright/chromium-1255` + forwarder
  `:18082`, lihat `~/workspace/playwright-test/README.md`).
- `panels-drive.mjs` — rekam panel Mandate/Receipt saja (tanpa tx baru).
- `serve.py` — server statis + proxy `/api/*` ke Agent API `:3100`.
- `screenshots/` — screenshot tiap layar utama dari smoke test 2 Des 2026.

## Status smoke test (2 Des 2026)

- Alur end-to-end di headless Chromium: offer → mandate → sign →
  bayar → receipt — **2x BERHASIL** (tx nyata, lihat `../demo/`).
- Mandate yang dibuat sesi ini: `0x0c8a0d53…514ffe` (2 USDT, blok
  36499232) dan `0xe1923591…b9a0f1` (0,50 USDT, blok 36499453).
- Receipt terverifikasi via `getReceipt` (cast): 2,00 + 0,50 TEST USDT.
- Panel receipt: tabel tampil (4 receipt 2 Des via fallback Agent API);
  `eth_getLogs` langsung dari browser gagal untuk range lama (lihat
  catatan di atas) — panel menampilkan alasannya dengan jujur.
- Error JS fatal: **tidak ada** (hanya 404 favicon + fetch log yang
  gagal dan sudah di-fallback).
