# Mainnet Deploy Prep — HSK Chain (chain 177)

**Status:** SIAPKAN SAJA — **BELUM DI-DEPLOY, BELUM BROADCAST, BELUM KELUAR UANG.**
**Tanggal prep:** 2 Des 2026
**Target submit:** 3 Des 2026 09:00 WIB (hard deadline 11:00 WIB)

> ⚠️ Deploy mainnet adalah LANGKAH BERBAYAR dan butuh go-ahead eksplisit Ivan
> (aturan PAKEM). Dokumen ini menyiapkan SEMUA yang dibutuhkan supaya deploy bisa
> dieksekusi dalam hitungan menit setelah go-ahead — tanpa menebak apa pun saat itu.

## 1. Alamat-alamat (terverifikasi)

| Item | Alamat |
|---|---|
| Wallet agen (deployer + funding) | `0xa9cB01C54930511202fd75734bcdDe8FbE9B2453` |
| USDT mainnet HSK (kanonik) | `0xF1B50eD67A9e2CC94Ad3c477779E2d4cBfFf9029` |
| MandatePay mainnet | TBD — terisi otomatis ke `docs/deployed-mainnet.json` oleh script deploy |
| RPC mainnet | `https://mainnet.hsk.xyz` (chain ID 177 — terverifikasi live 2 Des, blok 30.918.869) |
| Explorer mainnet | `https://hsk.blockscout.com` (juga `https://explorer.hsk.xyz`) |

### Bukti verifikasi USDT mainnet (2 Des 2026)
- **Blockscout** `https://hsk.blockscout.com/api/v2/tokens?q=USDT`:
  "Tether USD", symbol USDT, **6 desimal**, totalSupply **1.172.855.891.575**
  (~1,17 miliar USDT), **5.203 holder**, **1.099.862 transfer**, source code
  terverifikasi (OpenZeppelin ERC20). Token USDT dominan di chain — semua token
  lain bernama USDT punya ≤13 holder.
- **HSKSwap (DEX resmi):** pool USDT/WETH
  `0xb92b79ed6b370D5cFee2E14B1D0983C258304C16` → `token1()` =
  `0xF1B50eD67A9e2CC94Ad3c477779E2d4cBfFf9029`, `token0()` = WETH
  `0xefd4bC9afD210517803f293ABABd701CaeeCdfd0`. Ini USDT yang dipakai DEX resmi.
- **Live RPC mainnet:** `name()` = "Tether USD", `symbol()` = "USDT",
  `decimals()` = 6, `totalSupply()` = 1.172.855.891.575 — cocok dengan explorer.
- **CAVEAT JUJUR (tulis juga di submission):** Tether tidak mencantumkan HSK Chain
  di halaman supported-networks resminya — token ini hampir pasti representasi
  USDT hasil bridging, BUKAN issuance native Tether. Untuk hackathon ini, ini
  adalah USDT kanonik ekosistem HSK.
- Konstanta `USDT_MAINNET` di `contracts/script/DeployMainnet.s.sol` **SUDAH DIISI**
  dengan alamat ini + komentar bukti (2 Des 2026). Guard `require(USDT_MAINNET !=
  address(0))` tetap ada sebagai pengaman. `forge build` lolos setelah pengisian.

## 2. Perintah deploy persis (JANGAN jalankan tanpa go-ahead Ivan)

```bash
cd ~/workspace/hsk-horizon-01/contracts
export PRIVATE_KEY=$(python3 -c "import json; print(json.load(open('/home/hatch/.agent-wallets/evm.json'))['privateKey'])")
# ^ JANGAN print key ke chat/log. PRIVATE_KEY dibaca dari file wallet agen saja.
#   Catatan 25 Nov: vm.envUint butuh prefix 0x — pastikan nilai di file sudah berprefix 0x
#   (deploy testnet gagal sekali karena ini, retry berhasil; tidak ada tx terkirim saat gagal).

forge script contracts/script/DeployMainnet.s.sol \
  --rpc-url hsk_mainnet \
  --broadcast
```

- Script: `contracts/script/DeployMainnet.s.sol` — deploy **hanya `MandatePay`**
  (MockUSDT TIDAK PERNAH deploy ke mainnet; script revert kalau USDT belum diisi).
- Script menulis alamat hasil deploy ke `docs/deployed-mainnet.json` secara otomatis.
- Setelah deploy: verifikasi di explorer
  `https://hsk.blockscout.com/address/<MandatePay-mainnet>` + catat alamat di
  `docs/submit-draft.md` (ganti "TBD") dan README.

## 3. Estimasi gas + HSK yang dibutuhkan (PERKIRAAN — hitung dari data nyata)

Data acuan (bukan tebak):
- Deploy testnet 25 Nov (receipt on-chain): `MandatePay` CREATE gasUsed **2.495.517**;
  total deploy (MockUSDT + MandatePay) 3.325.524 gas, biaya aktual **~0,0033 tHSK**
  pada gas price ~1 gwei. Estimasi script saat itu: 4.320.851 gas.
- Gas price mainnet LIVE 2 Des: **500.001.000.000 wei ≈ 500 gwei**
  (`cast gas-price --rpc-url https://mainnet.hsk.xyz`).
- Harga HSK: **~$0,08** (BUILD-PLAN, 25 Nov).

| Item | Gas | × 500 gwei | HSK | ~USD @ $0,08 |
|---|---|---|---|---|
| Deploy `MandatePay` (mainnet) | 2.495.517 | 1,2478 × 10¹⁸ wei | **~1,25 HSK** | ~$0,10 |
| Demo 1 ronde (approve + createMandate + executePayment) | ~350.000–400.000 | ~0,19 × 10¹⁸ wei | **~0,19 HSK** | ~$0,015 |
| **Total deploy + 1 demo** | ~2,9 jt | | **~1,45 HSK** | **~$0,12** |

**Rekomendasi funding: isi wallet agen dengan 5 HSK (~$0,40)** — menutup deploy +
beberapa ronde demo + buffer kalau gas price naik 2–3x. Angka $2–5 di BUILD-PLAN
adalah estimasi konservatif lama (asumsi gas price / jumlah tx lebih tinggi);
hitungan di atas dari gas aktual testnet menunjukkan kebutuhan riil jauh lebih kecil.
Tetap siapkan 5 HSK supaya tidak kehabisan di tengah demo.

## 4. Status funding saat ini (live, 2 Des 2026) — ⚠️ BLOCKER

| Aset (mainnet) | Saldo wallet agen | Status |
|---|---|---|
| HSK | **0** | ❌ KOSONG — butuh isi 5 HSK |
| USDT (`0xF1B50e…9029`) | **0** | ❌ KOSONG — butuh USDT untuk demo mainnet |

- **Cara isi HSK:** beli HSK di CEX (HTX/MEXC/Gate — sesuai BUILD-PLAN §10) lalu
  kirim ke `0xa9cB01C54930511202fd75734bcdDe8FbE9B2453`. Langkah ini di tangan Ivan
  (uang = keputusan Ivan; Suneo tidak beli sendiri).
- **Cara isi USDT mainnet:** swap sebagian HSK → USDT di HSKSwap setelah HSK masuk,
  atau kirim USDT via bridge resmi HSK. Nominal demo kecil (beberapa USDT cukup;
  mandate demo: max 10 USDT/tx, cap 50 USDT/hari — samakan dengan testnet).
- **JANGAN deploy sebelum HSK masuk** — tx akan gagal (insufficient funds) dan
  membuang waktu di hari terakhir.

## 5. Checklist pra-deploy (centang sebelum menjalankan §2)

- [ ] ⏳ Go-ahead eksplisit Ivan untuk gas mainnet (uang — aturannya dari awal)
- [ ] ⏳ Wallet agen terisi **≥5 HSK** mainnet (cek: `cast balance 0xa9cB…2453 --rpc-url https://mainnet.hsk.xyz`)
- [ ] ✅ Alamat USDT mainnet terverifikasi + terisi di `DeployMainnet.s.sol`
- [ ] ✅ `forge test` 17/17 PASS (rerun 2 Des 2026)
- [ ] ✅ `forge build` lolos setelah pengisian USDT (2 Des 2026)
- [ ] ✅ Chain ID mainnet 177 terverifikasi live (blok 30.918.869, 2 Des)
- [ ] ⏳ USDT mainnet terisi di wallet agen (untuk demo live; minimal ~10–50 USDT)
- [ ] ⏳ (Setelah deploy) alamat MandatePay mainnet tercatat + terverifikasi di explorer
- [ ] ⏳ (Setelah deploy) 1 ronde demo mainnet nominal kecil: approve → createMandate → executePayment → receipt terbaca

## 6. Yang TIDAK dilakukan di prep ini
- Tidak ada tx yang di-broadcast ke mainnet. Tidak ada HSK/USDT yang dibeli atau dipindah.
- Tidak ada koneksi ke wallet Ivan. Tidak ada perubahan pada `contracts/src/` (kontrak tidak disentuh).
- Satu-satunya edit file: konstanta `USDT_MAINNET` di `contracts/script/DeployMainnet.s.sol`
  (script deploy, bukan kontrak) + dokumen ini.
