# agent/ — MandatePay Payment Agent (HSK Chain Horizon, Track 2)

Node.js + TypeScript + viem. Alur: offer → Payment Mandate (EIP-712, signed)
→ verify → `createMandate` → `approve` → `executePayment` → receipt on-chain.

## Status HSP — JUJUR

**HSP Gateway resmi TIDAK dipakai langsung.** Dok API HSP ada
(`hashkey-merchant.github.io`) tapi JS-rendered — fetch teks hanya mengembalikan
shell kosong — dan portal merchant (`hsp.hashkey.com` / `merchant.hashkey.com`)
login-gated. Tidak ada endpoint publik, API key, atau sandbox yang bisa
dipanggil. Lihat `../docs/hsp-research.md`.

Yang diimplementasikan di sini adalah **"HSP-compatible flow"**: alur resmi
Track 2 (Mandate → signature → Gateway verify → execute → receipt) dijalankan
penuh, tapi verifikasi + settlement dilakukan on-chain oleh kontrak
`MandatePay` sendiri, bukan oleh server HashKey. Kelasnya dinamai jujur
`HspCompatibleGateway` (`src/hsp.ts`), bukan `HspGateway`. Kalau akses HSP
didapat belakangan, kelas itu satu-satunya tempat yang diganti — kontrak
sudah punya hook `setHspGateway` / `IHSPGateway`.

## File

| File | Isi |
|---|---|
| `src/config.ts` | Alamat + ABI (sumber: `../docs/deployed-testnet.json`, log 25 Nov) |
| `src/chain.ts` | Definisi chain viem HSK testnet (133) |
| `src/mandate.ts` | Builder mandate EIP-712 + `signMandate` / `signPayment` (viem `signTypedData`) |
| `src/hsp.ts` | `HspCompatibleGateway`: verify mandate, `createMandate`, `approve`, `executePayment`, `payForOffer` |
| `src/offers.ts` | Registry penawaran seller agent (in-memory + `data/offers.json`) — 3 offer demo |
| `src/receipts.ts` | Indexer event `PaymentExecuted` + `getReceipt` + `getReceiptByTxHash` |
| `src/server.ts` | HTTP API untuk UI (tanpa framework) |
| `src/wallet.ts` | Load private key agen dari `/home/hatch/.agent-wallets/evm.json`, in-memory saja |
| `src/domain-check.ts` | Unit test: domain separator lokal vs on-chain |
| `src/e2e.ts` | E2E live test di testnet |

EIP-712 (WAJIB sama persis dengan `contracts/src/MandatePay.sol`):
`NAME "MandatePay"`, `VERSION "1"`,
`Mandate(address payer,address payee,address token,uint256 maxPerTx,uint256 dailyCap,uint256 expiry,uint256 nonce,bytes32 salt)`,
`Payment(bytes32 mandateId,uint256 amount,uint256 nonce)`.

## Demo offers (TEST USDT, 6 desimal)

| Offer | Harga | Payee |
|---|---|---|
| Riset pasar HSK (`offer-market-research`) | 1.00 TEST USDT | `0x0000…cafe` |
| Ringkasan dokumen (`offer-doc-summary`) | 0.50 TEST USDT | `0x0000…d0c1` |
| Monitoring harga (`offer-price-monitor`) | 2.00 TEST USDT | `0x0000…9a11` |

## Cara menjalankan

```bash
cd agent
npm install
npm run build          # tsc — harus PASS
npm run domain-check   # unit test domain separator vs on-chain (tanpa tx)
npm run e2e            # E2E live test di testnet (kirim tx nyata, testnet only)
npm start              # server API di http://localhost:3100 (PORT=3100 default)
```

Private key agen HANYA dibaca dari `/home/hatch/.agent-wallets/evm.json`
(atau `AGENT_WALLET_FILE`) — tidak pernah di-print, di-log, atau ditulis ke
file. Hanya dana testnet agen (tHSK + TEST USDT/USDC). Mainnet tidak disentuh,
wallet Ivan tidak dikonek.

## API

- `GET /health` — status + alamat kontrak
- `GET /offers` — daftar penawaran
- `POST /mandate` — buat+sign mandate untuk offer.
  Body: `{"offerId":"offer-doc-summary","createNonce":4}` (createNonce wajib,
  harus belum dipakai payer; opsional `salt`, `maxPerTx`, `dailyCap`,
  `expirySecondsFromNow`). Mengembalikan `mandateId` + `createTx`.
- `POST /pay` — eksekusi pembayaran.
  Body: `{"mandateId":"0x…","amount":"500000","paymentNonce":0}`.
  Mengembalikan `payTx`, `receiptId`, `receipt`, `blockNumber`.
- `GET /mandates` — mandate yang dibuat server ini (+ status aktif on-chain)
- `GET /receipts?fromBlock=36190000` — event `PaymentExecuted`
- `GET /receipts?receiptId=0x…` — satu receipt via `getReceipt`
- `GET /balance` — saldo tHSK / TEST USDT / TEST USDC agen

## Bukti test (2 Des 2026, HSK testnet chain 133)

### Build + unit test

```
npx tsc -p tsconfig.json   → PASS (0 error)
npm run domain-check:
  PASS  DOMAIN_SEPARATOR local == on-chain
        0x9390d15ac036a91c4fcdc07c1a9096198614e2d56766c56e2acbf1773ecc8162
  PASS  mandateIdOf local == on-chain
        id=0x6fb593721255ce12f559ffc1a843b2426b4dd953acad0b8f77facd28e1835c98
  PASS  signMandate recovers payer — recovered=0xa9cB01C54930511202fd75734bcdDe8FbE9B2453
  All domain checks PASSED
```

### E2E live test (`npm run e2e`, hasil di `data/e2e-result-2026-12-02.json`)

Offer `offer-market-research` → mandate baru (create nonce **2**,
salt `keccak256("hsk-agent-e2e-2026-12-02")` — BUKAN nonce 1 / salt test 25 Nov),
maxPerTx 10 USDT, dailyCap 50 USDT, expiry +7 hari. Bayar **1 TEST USDT**
ke payee `0x0000…cafe`, payment nonce 0.

| Item | Nilai |
|---|---|
| MandateId | `0x87b9e2ed08d9a772433513f5e98c0e88d0d02434b830eedc574adee4a5ed0a27` |
| createMandate tx | `0xd64ce5fa6f84f3b266d29fafe81e3c14598c728b714213ac44f06c3141537c92` |
| approve tx | — (allowance dari test 25 Nov masih ≥ 1 USDT, tidak perlu tx baru) |
| executePayment tx | `0x8a38799f8a183a624e72542169ca092504ba5e256f8c1f697b973932a8bd4a62` (blok 36499125, status success) |
| ReceiptId (terverifikasi via `getReceipt`) | `0xeae4fb5529a7f06b4a74bf1b0fa4c14236bd0f02fbaa6f0389a024d12cc5589e` |
| Receipt | payer agen, payee `0x…cafe`, token TEST USDT, amount 1.000.000, timestamp 1796184906 |
| Mandate aktif / spentToday | true / 1.000.000 |

Saldo agen: tHSK 0,09598966… → 0,09546822…; TEST USDT 99 → 98.
Explorer: https://testnet-explorer.hskchain.net/tx/0x8a38799f8a183a624e72542169ca092504ba5e256f8c1f697b973932a8bd4a62

### Uji server HTTP (2 Des 2026 ~11:15 WIB, live)

`GET /health`, `/offers`, `/balance` OK. `POST /mandate`
(offer `offer-doc-summary`, create nonce **3**) → mandate
`0x5d542749…`, createTx `0x7f0b2ec3025d5d6619e0a28830ce441d21a61386d9b2fe6aa82dde033769f626`.
`POST /pay` (0.50 TEST USDT, payment nonce 0) → payTx
`0xa44b474e0cc701ff4914ab9b9c7401d7a9f642af81416961b39c4a0318aebddc`
(blok 36499139), receiptId
`0x3d3c16212e3a88d4a2b0306813182d1b9efce47b9c8999c62129a4a49a6dbf07`,
receipt terverifikasi on-chain. `GET /receipts?fromBlock=36499100`
menampilkan kedua pembayaran; `GET /mandates` menampilkan kedua mandate.

**Catatan receiptId (dari log 25 Nov, berlaku juga di sini):** receiptId
mengandung `block.timestamp` blok eksekusi nyata — jangan pakai hasil
simulasi lokal untuk lookup; `getReceiptByTxHash` menghitung ulang dari
timestamp blok tx yang sebenarnya.
