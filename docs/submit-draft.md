# SUBMIT DRAFT — MandatePay @ HSK Chain Horizon Hackathon (Seoul)

**Status draft:** SIAP TEMPEL SEBAGIAN — **JANGAN SUBMIT DULU.** Bagian bertanda ⏳ masih
menunggu worker lain / langkah Ivan (lihat §8).
**Hackathon:** HSK Chain Horizon Hackathon · Seoul — https://dorahacks.io/hackathon/hskchainseoul/build
**Submit target:** 3 Des 2026 09:00 WIB (hard deadline 11:00 WIB — sistem tutup otomatis)
**Registrasi:** SELESAI 25 Nov 2026 ~08:12 — akun **Ipan8**, individu, "Looking for teammates: No"

---

## 1. Judul

**MandatePay — Agent-to-Agent Payments with Signed Payment Mandates on HSK Chain**

## 2. Deskripsi (tempel ke field Description DoraHacks)

### Masalah
AI agent sudah bisa saling "menawarkan jasa", tapi belum bisa saling *membayar* dengan
aman: pembayaran antar-agent hari ini mengandalkan kepercayaan buta — tidak ada
otorisasi yang bisa diverifikasi, tidak ada batas belanja yang ditegakkan, dan tidak
ada bukti pembayaran yang bisa diaudit siapa pun. Sekali sebuah agent memegang kunci
atau saldo, tidak ada yang menghentikannya menguras dana di luar kesepakatan.

### Solusi — MandatePay
MandatePay adalah payment agent untuk pembayaran antar-agent (A2A) di HSK Chain.
Alurnya mengikuti pola resmi HashKey Settlement Platform (HSP) secara harfiah:
**Payment Mandate → signature wallet → verifikasi → eksekusi on-chain → receipt.**

1. **Seller agent** mempublikasikan penawaran jasa + payment terms (harga USDT, deskripsi, expiry) di marketplace.
2. **Buyer** (user via chat, atau buyer agent) memilih jasa → Payment Agent membuat
   **Payment Mandate** (EIP-712: payee, token, max per-tx, daily cap, expiry, nonce).
3. Buyer **menandatangani mandate** dengan wallet-nya (signature EIP-712).
4. Mandate + signature diverifikasi lalu **dieksekusi on-chain** — USDT berpindah dari
   payer ke payee.
5. Setiap pembayaran menerbitkan **receipt on-chain** (mandateId, payer, payee, token,
   amount, timestamp) yang bisa diverifikasi siapa pun lewat explorer.
6. Dashboard menampilkan mandate aktif, riwayat pembayaran, receipt, dan pemakaian
   vs cap.

### Pembeda — guardrail di-enforce kontrak, bukan janji
Cap per-transaksi dan cap harian ditegakkan **di dalam smart contract**
(`maxPerTx`, `dailyCap`, `spentTodayAmount`), bukan cuma di UI. Kontrak juga
menolak mandate kedaluwarsa, replay attack (nonce), dan eksekusi oleh non-payer.
Demo memakai nominal kecil (maks 10 USDT/tx, cap 50 USDT/hari).

### Arsitektur
- **Smart contract — `MandatePay.sol` (Solidity ^0.8.24, Foundry):** registry mandate
  EIP-712 (`createMandate`, `executePayment`, `cancelMandate`), receipt on-chain
  (`getReceipt`, event `PaymentExecuted`), guardrail cap per-tx + harian,
  anti-replay (create nonce + payment nonce). 17/17 `forge test` PASS
  (15 MandatePay: happy path, cap, expiry, replay, receipt, cancel + 2 Counter).
- **Agent (Node.js + TypeScript + viem):** mandate builder EIP-712, client HSP
  Gateway mode fallback ("HSP-compatible flow", verify + execute on-chain via
  kontrak), registry penawaran seller agent, indexer event receipt via RPC,
  server HTTP API (GET /offers|/mandates|/receipts|/balance, POST /mandate|/pay).
  `tsc` PASS 0 error; domain check 3/3 PASS (DOMAIN_SEPARATOR lokal == on-chain).
  E2E live 2 Des: mandate baru `0x87b9e2ed…` + bayar 1 TEST USDT (tx
  `0x8a38799f…`, blok 36499125), receipt `0xeae4fb55…` terverifikasi via getReceipt.
- **UI (chat + dashboard):** hire/pay agent, daftar mandate aktif + pemakaian vs cap,
  daftar receipt on-chain (link explorer), saldo live. Single-page static,
  tanpa framework. **LIVE: https://mandatepay-hsk-ipan12.vercel.app/**
  (Vercel, publik, HTTP 200 terverifikasi 2 Des). Catatan jujur: panel baca jalan
  penuh dari URL live; sign/bayar butuh Agent API yang hanya jalan di localhost
  (alur lengkap bisa dicoba lokal via `npm start` + serve.py).
- **Chain:** HSK Chain (OP Stack L2, EVM penuh) — testnet chain 133 → mainnet chain 177.

### Bukti testnet (sudah live, terverifikasi on-chain)
- **MandatePay (testnet):** `0x0a8401Acdf5c13c5255763D38472Fb9F9303E2d8`
- **MockUSDT (testnet, fallback):** `0x80B416d32fD4A70161eeE887ac9bDAD43D93849b`
- **Live test 25 Nov 2026:** 1 mandate dibuat + 1 pembayaran **1 TEST USDT**
  tereksekusi (tx `0xfb9e6a8f50bb4768ea84622d7a95c7b2d80076fbe54994739a2f9ea4fb98f6a3`,
  blok 36191869, status sukses).
  - MandateId: `0x636fc1ac854e64fd75a1a35114a4bca3f483345191a7c153d71deae934cc1846`
    (`isMandateActive` = true — dikonfirmasi ulang 2 Des 2026).
  - ReceiptId: `0x53b203db5f26dc1acd584944b7aa2a69e4fe284cc6e8b37a1aa28ef1cae19402`
    (`getReceipt` terverifikasi: payer wallet agen, payee `0xCAFE`, token TEST USDT,
    amount 1.000.000 = 1 USDT, timestamp 25 Nov 2026 08:33 WIB).
  - Saldo agen 2 Des (setelah E2E + rekaman video): tHSK ~0,095; TEST USDT 95;
    TEST USDC 100.
  - Detail lengkap: `docs/deployment-log-2026-11-25.md` + `docs/verify-2026-12-02.md`.
- **E2E agent 2 Des 2026 (testnet):** mandate baru `0x87b9e2ed08d9a772433513f5e98c0e88d0d02434b830eedc574adee4a5ed0a27`
  (create nonce 2) + bayar 1 TEST USDT (tx `0x8a38799f8a183a624e72542169ca092504ba5e256f8c1f697b973932a8bd4a62`,
  blok 36499125) → receipt `0xeae4fb5529a7f06b4a74bf1b0fa4c14236bd0f02fbaa6f0389a024d12cc5589e`
  terverifikasi via `getReceipt`.
- **Video demo 2 Des 2026 (testnet, dari UI asli):** bayar 0,50 TEST USDT
  (tx `0x3722fbc7be98c81bb64427e2e4d07b4bf8f8cc618f538a493834551e8f5ad429`,
  blok 36499453) → receipt `0x6473cef497193bf5ed5cdf245741da098ad60eac175e6b8cfda0c18ef1e55729`
  terverifikasi via `getReceipt`.

### Mainnet
- **MandatePay (mainnet, chain 177):** ✅ `0x80B416d32fD4A70161eeE887ac9bDAD43D93849b` — DEPLOYED 2 Des 2026 14:0x WIB, tx `0xf64790a9a6d22651d04be2a446bdfa93f787e82d263f98912d4c5b699a6e5a04`, blok 30.923.923, gas 2.492.701 @ 500 gwei = 1,2465 HSK; kode on-chain 22.377 byte, terverifikasi via `cast code` + `deployed-mainnet.json`. Explorer: https://hsk.blockscout.com/address/0x80B416d32fD4A70161eeE887ac9bDAD43D93849b
  (funding: Ivan withdraw 13,7 HSK dari MEXC via HashKey → 13,5 HSK masuk wallet agen 13:47 WIB, tx `0x47970646df7f7ba022fa3531f27e0c8d00d3b0a26fb54e1aea7bd26eef267179`; saldo sisa 12,25 HSK).
- **USDT mainnet:** `0xF1B50eD67A9e2CC94Ad3c477779E2d4cBfFf9029` ("Tether USD", 6 desimal,
  ~1,17 miliar supply, 5.203 holder, token USDT di pool resmi HSKSwap USDT/WETH).

### Kejujuran soal HSP (baca juri — ini penting)
Track ini meminta alur resmi HSP (HashKey Settlement Platform): Mandate → signature →
HSP Gateway verify + execute. **Yang kami lakukan:** kami mengimplementasikan alur
itu secara harfiah sebagai **"HSP-compatible flow" di smart contract kami sendiri**
(mandate EIP-712 → verifikasi signature on-chain → eksekusi → receipt).
**Yang belum kami lakukan:** integrasi langsung ke HSP Gateway resmi. Alasannya
terdokumentasi (`docs/hsp-research.md`, `docs/hsp-browser-findings-2026-11-25.md`):
dok API HSP resmi ada (HashKey Merchant API docs) tapi situsnya SPA yang tidak
terbaca tanpa JS render; gateway-nya lewat dashboard merchant yang **login-gated
dan invite-only** (tidak ada self-service signup — akun dibuat HashKey Operations);
dan sandbox Coordinator / API key / repo SDK yang dijanjikan panduan penyelenggara
**belum dipublish** saat kami membangun. Tanpa kredensial itu, tidak ada jalur yang
bisa kami pakai secara sah — jadi kami membangun settlement-nya on-chain dengan
semantik yang sama (pola x402/EIP-3009 seperti kompetitor AgentSettle), dan kami
menyatakannya secara terbuka di sini, bukan mengklaim integrasi yang tidak ada.
Jika sandbox HSP dipublish sebelum Demo Day (5 Des), kami akan sambungkan gateway
asli sebagai pengganti verifier kontrak.

### Cara mencoba
1. Buka live demo: https://mandatepay-hsk-ipan12.vercel.app/
2. Pilih jasa seller agent → buat mandate (sign dengan wallet) → bayar →
   lihat receipt di explorer HSK.
3. Atau langsung cek kontrak di explorer (alamat di atas) — `isMandateActive` dan
   `getReceipt` bisa dipanggil siapa pun, tanpa login.

## 3. Track
**Track 2 — Agent Payments & A2A Settlement**

## 4. Tim
**Individu — Ipan8** (terdaftar 25 Nov 2026, "Looking for teammates: No").

## 5. Repo GitHub (BELUM DIBUAT — langkah tersisa)
- **Rencana:** `Ipan8/mandatepay-hsk` (publik) — berisi `contracts/`, `agent/`,
  `app/`, `demo/`, `docs/` dari `~/workspace/hsk-horizon-01/`.
- **Status 2 Des:** repo BELUM dibuat. Connector GitHub tidak bisa membuat repo
  (dan worker ini dilarang membuat repo / login DoraHacks). Pembuatan repo adalah
  langkah tersisa — perlu dibuat dari akun GitHub Ipan8 (oleh main agent via
  browser task, atau oleh Ivan), lalu URL-nya ditempel di sini + di field repo
  DoraHacks sebelum submit.

## 6. Video demo
- **File:** `demo/mandatepay-demo.mp4` — **71,92 detik, 1280×900, H.264, 1,88 MB**,
  rekaman layar Playwright asli dari UI yang jalan + transaksi testnet nyata
  (bukan video AI). Naskah: `demo/DEMO-SCRIPT.md`.
- ⏳ **Masih perlu:** upload ke YouTube Unlisted (channel Ipan8) lalu tempel link-nya
  di field video DoraHacks. (Upload belum dilakukan — langkah tersisa.)

## 7. Live demo URL
- **https://mandatepay-hsk-ipan12.vercel.app/** — LIVE, publik, HTTP 200
  terverifikasi 2 Des 2026 (Vercel, deployment `dpl_AcocADNMQwLrzapMq7iRPziWWJTm`).
  Catatan: sign/bayar dari URL live butuh Agent API lokal (lihat §2) — alur baca
  penuh jalan dari URL live.

## 8. Checklist sebelum SUBMIT (3 Des 09:00 WIB)
- [x] Kontrak selesai + 17/17 forge test (rerun 2 Des)
- [x] Deploy testnet + live mandate test terverifikasi on-chain (25 Nov + re-cek 2 Des)
- [x] USDT mainnet terverifikasi + script deploy mainnet siap (`docs/mainnet-deploy-prep.md`)
- [x] Agent selesai + E2E live testnet 2 Des (mandate `0x87b9e2ed…`, receipt `0xeae4fb55…`)
- [x] UI selesai + live demo URL: https://mandatepay-hsk-ipan12.vercel.app/
- [x] Video demo ≤3 menit direkam dari UI asli (71,92 dtk, `demo/mandatepay-demo.mp4`)
- [x] ✅ Funding HSK MASUK 2 Des 13:47 WIB (Ivan withdraw 13,7 HSK MEXC → 13,5 HSK di wallet agen, tx `0x47970646…267179`) → **deploy mainnet DONE 2 Des ~14:05 WIB** (MandatePay `0x80B416d32fD4A70161eeE887ac9bDAD43D93849b`, tx `0xf64790a9…6e5a04`, gas 2.492.701 @ 500 gwei = 1,2465 HSK; saldo sisa 12,25 HSK). Deploy sempat gagal 2x karena `evm.json` pakai key `private_key` tanpa prefix `0x` (bukan `privateKey`) — diperbaiki di command, BUKAN di file wallet.
- [x] ✅ Demo mainnet 1 ronde nominal kecil → receipt mainnet tercatat (DONE 2 Des 15:15 WIB — Ivan kirim 32,6 HSK lagi via MEXC HASHKEY 15:05:10, tx 0x41b644cce0cfc4fa4a3aefa02ca10347f0196ec2484cf38e660d76df6bd1d058, fee 0,2 → 32,4 masuk, total 44,65 HSK. Suneo swap sendiri: wrap 14 HSK→WHSK 0x634064fc…, approve 0xe580c300…, swap exactInputSingle 0x426e634a… (blok 30.926.066) → **1,122350 USDT** (quote pas). Swap sempat revert 2x: router HSKSwap pakai struct TANPA deadline (7 field, selector 0x04e45aaf, bukan standar Uniswap 8 field) — ABI Blockscout membuktikan, diperbaiki, jalan. Demo: createMandate 0x1c7f9e2e…, approve USDT 0x3ae1a2b8…, executePayment 0xb222c1d4… blok 30.926.093 status success → receipt on-chain terverifikasi: receiptId 0x93b8ff93…, mandate 0xd0dcf7b2…, payer agen, payee 0xCAFE, 1.000.000 (1,00 USDT), mandate active, spentToday 1.000.000. Sisa: HSK 30,26, USDT 0,12235. Hasil: agent/data/e2e-result-mainnet-2026-12-02.json; script agent/src/e2e-mainnet.ts + verify-mainnet.ts)
- [ ] ⏳ Upload video ke YouTube Unlisted → link terisi (§6)
- [ ] ⏳ Repo GitHub `Ipan8/mandatepay-hsk` dibuat (publik) + URL terisi (§5)
- [ ] ⏳ Tempel draft ini ke DoraHacks (judul + deskripsi + repo + video + live demo
      + alamat kontrak) — **oleh main agent via browser task; worker ini TIDAK submit**
- [ ] ⏳ Bukti submit tercatat (screenshot / URL submission)
