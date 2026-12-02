# Deployment Log — HSK Testnet (chain 133), 25 Nov 2026

Fase 3 HSK Horizon: deploy testnet + proof mint + live mandate test. Semua langkah
terverifikasi on-chain via RPC https://testnet.hsk.xyz. Testnet SAJA — mainnet tidak disentuh.

## 0. Prasyarat

- Wallet agen: `0xa9cB01C54930511202fd75734bcdDe8FbE9B2453`
- Saldo awal tHSK: 0,1 (faucet resmi, klaim Ivan 25 Nov ~08:24; drip aktual 0,1 — halaman
  faucet bilang 1 HSK, yang masuk 0,1; tetap ~10x kebutuhan).
- Gas price testnet saat deploy: ~1,001 gwei.
- `forge test` di-rerun 25 Nov: **17/17 PASS** (15 MandatePay + 2 Counter).

## 1. Deploy — MandatePay + MockUSDT

Script: `contracts/script/DeployTestnet.s.sol` (`--rpc-url hsk_testnet --broadcast`).
Catatan: run pertama gagal parse `PRIVATE_KEY` tanpa prefix `0x` (vm.envUint butuh prefix);
tidak ada tx terkirim pada run gagal itu. Retry dengan `0x` berhasil.

| Kontrak | Alamat | Tx hash |
|---|---|---|
| MockUSDT | `0x80B416d32fD4A70161eeE887ac9bDAD43D93849b` | `0xf76e9d40d553800bcee7aee698acc30220c1f01fad5b44f5e79c9b013ac4236a` |
| MandatePay | `0x0a8401Acdf5c13c5255763D38472Fb9F9303E2d8` | `0xd9b468497d18bfca31e1f816938c208b3f4888dc17f531df0b5e511e430ac635` |

- Estimasi gas script: 4.320.851; biaya aktual deploy ~0,0033 tHSK.
- Alamat tercatat di `docs/deployed-testnet.json` (ditulis otomatis oleh script).
- Catatan: alamat MockUSDT sama persis dengan mock USDT di Celo Sepolia — kebetulan
  CREATE-address (deployer + nonce sama di kedua chain). Bukan masalah; chain berbeda.

## 2. Proof mint — TEST USDT + TEST USDC (open-mint TERBUKTI nyata)

Fungsi `mint(address,uint256)` dipanggil dari wallet agen (bukan simulasi):

| Token | Alamat | Jumlah | Tx hash | Status |
|---|---|---|---|---|
| TEST USDT | `0x60EFCa24B785391C6063ba37fF917Ff0edEb9f4a` | 100 (100.000.000 unit, 6 des) | `0xb8aa9b889c12ae434292c2bdced1be40a48207f16c374a312a6785ee7eff3d09` | sukses (status 1) |
| TEST USDC | `0x47725537961326e4b906558BD208012c6C11aCa2` | 100 (100.000.000 unit, 6 des) | `0x82611ae4026eae36f8ec06d49442579e80704e3b7db869369c654b8033b4d04d` | sukses (status 1) |

Verifikasi `balanceOf` on-chain: TEST USDT = 100.000.000, TEST USDC = 100.000.000,
keduanya desimal 6. **Fallback MockUSDT TIDAK diperlukan** (open-mint nyata berhasil).

## 3. Live test MandatePay — 1 mandate + 1 pembayaran

Script: `contracts/script/TestMandateLive.s.sol` (approve → createMandate → executePayment).
Parameter mandate: payer = wallet agen, payee = `0xCAFE`, token = TEST USDT,
maxPerTx = 10 USDT, dailyCap = 50 USDT/hari, expiry = +7 hari, create nonce = 1,
salt = keccak256("hsk-phase3-test-1"). Pembayaran: 1 TEST USDT, payment nonce 0.

| Langkah | Tx hash |
|---|---|
| approve MandatePay 10 TEST USDT | `0xffcf6c362710e397c36e1fe29c555f1bf9490fbf086b37c34c195f7fbe61e4e3` |
| createMandate | `0xfe4baef077c2ae123339a4335584c13ee7d08295bb34d0d3998ea5c3b5164d08` |
| executePayment (1 TEST USDT) | `0xfb9e6a8f50bb4768ea84622d7a95c7b2d80076fbe54994739a2f9ea4fb98f6a3` (blok 36191869, status 1) |

- `DOMAIN_SEPARATOR` on-chain cocok dengan hitungan lokal (dicek di script).
- MandateId: `0x636fc1ac854e64fd75a1a35114a4bca3f483345191a7c153d71deae934cc1846` —
  `isMandateActive` = true.
- ReceiptId ASLI: `0x53b203db5f26dc1acd584944b7aa2a69e4fe284cc6e8b37a1aa28ef1cae19402` —
  `getReceipt` terverifikasi: payer agen, payee `0xCAFE`, token TEST USDT,
  amount 1.000.000 (1 USDT), timestamp 1795570394.
- Event `PaymentExecuted` di receipt tx + `Transfer` agen → `0xCAFE` 1.000.000 —
  keduanya terverifikasi dari receipt.
- `spentTodayAmount(mandateId)` = 1.000.000. Saldo payee `0xCAFE` = 1.000.000 TEST USDT.
- **Caveat penting (dicatat supaya tidak membingungkan nanti):** receiptId yang di-log
  script (`0x63138b...`) adalah hasil SIMULASI lokal (block.timestamp simulasi) dan
  TIDAK sama dengan receiptId on-chain, karena receiptId mengandung block.timestamp
  blok eksekusi nyata. ReceiptId on-chain yang benar dihitung ulang dari timestamp
  blok 36191869 dan terverifikasi via `getReceipt`. Jangan pakai `0x63138b...` untuk
  lookup receipt.

## 4. Saldo akhir (25 Nov ~08:40 WIB)

| Aset | Saldo |
|---|---|
| tHSK | ~0,09599 (95.989.661.995.917.738 wei) — terpakai total ~0,004 dari 0,1 |
| TEST USDT (agen) | 99.000.000 (99 USDT; 1 USDT dibayarkan ke `0xCAFE`) |
| TEST USDC (agen) | 100.000.000 (100 USDC) |
| MockUSDT (agen) | 0 (belum di-mint; kontrak siap sebagai fallback/demo) |

tHSK tersisa ~0,096 — lebih dari cukup untuk build agent+UI 28–29 Nov (e2e testnet
butuh <0,01). JANGAN klaim faucet lagi (aturan 1x/24 jam; juga tidak perlu).

## 5. Langkah berikut — build agent + UI, 28–29 Nov

1. Baca `docs/deployed-testnet.json` + log ini sebagai sumber alamat (jangan hardcode
   dari chat — alamat di file ini yang benar).
2. Agent Node/TypeScript (viem): alur end-to-end — offer → mandate (EIP-712 sign
   dengan key agen) → `createMandate` → `approve` → `executePayment` → baca `getReceipt`.
   Contoh sign + struktur mandate: `contracts/test/MandatePay.t.sol` dan
   `contracts/script/TestMandateLive.s.sol` (domain separator, typehash, nonce).
   Payee demo: pakai alamat `0xCAFE` atau buat alamat demo baru; token demo: TEST USDT
   (saldo agen 99) — MockUSDT hanya kalau TEST USDT bermasalah.
3. UI chat/dashboard: tampilkan mandate aktif, saldo TEST USDT/USDC agen, riwayat
   receipt (mandateId + receiptId + amount + timestamp), dan guardrail
   (maxPerTx 10 / dailyCap 50 pada mandate test ini).
4. E2E testnet: ulang alur lengkap dari UI → tx nyata → receipt terbaca on-chain.
5. Mainnet deploy (30 Nov–1 Des) HANYA kalau Ivan menyetujui gas ~$2–5 — sampai
   ada go-ahead, JANGAN deploy/deploy-script mainnet, JANGAN beli HSK.
6. Submit 3 Des 09:00 WIB (deadline 11:00 WIB) — butuh registrasi (selesai, edisi Seoul,
   104 hackers) + mainnet deploy.
