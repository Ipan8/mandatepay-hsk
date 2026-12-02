# Riset Testnet — HSK Chain Horizon Hackathon (Hari-1)

Tanggal riset: **Selasa, 25 Nov 2026 ~07:47–08:05 WIB** (00:47–01:05 UTC).
Metode: JSON-RPC via `curl`/Python (ProxyHandler eksplisit + UA curl, karena urllib
tidak membaca `HTTPS_PROXY`), API Blockscout explorer testnet, dan pencarian web.
**Tidak ada uang asli yang digerakkan, tidak ada deploy mainnet, tidak ada akun baru.**
Agent wallet yang dipakai hanya untuk cek saldo (alamat saja, tanpa private key):
`0xa9cB01C54930511202fd75734bcdDe8FbE9B2453`.

Konteks hackathon (dari hasil pencarian): HSK Chain Horizon Hackathon, build
20 Nov–3 Des 2026, deadline submit **3 Des 2026 13:00 KST**, Demo Day Seoul
5 Des 2026, hadiah 12.000 USDT, dua track (AI Agent Trading; Agent Payments &
A2A Settlement), registrasi via DoraHacks.

## 1. Status RPC testnet — ✅ HIDUP

| Item | Hasil |
|---|---|
| RPC | `https://testnet.hsk.xyz` |
| Chain ID | **133** (`0x85`, `eth_chainId` terverifikasi) |
| Block saat cek | **36.190.522** (`0x228393a`, `eth_blockNumber`, ~07:55 WIB); block pertama yang terlihat di sesi ini 36.190.500 — chain terus produksi blok (~2 dtk/blok, explorer: `average_block_time` 2.0 s) |
| Gas price | **1 gwei** (`eth_gasPrice` = `0x3baa0c40` = 1.000.000.000 wei); explorer melaporkan rata-rata 1,88 gwei |
| Total di explorer | 36.189.004 blok, 87.500.288 tx, 1.082.742 alamat (statistik explorer 25 Nov 00:50 UTC) |
| Explorer | `https://testnet-explorer.hskchain.net` (Blockscout, API v2 responsif) |

**Catatan operasional:** RPC testnet lewat egress proxy VM ini **lambat dan kadang
putus** — tiap call 10–25 detik, sesekali `Remote end closed connection` /
`IncompleteRead` (terjadi pada 3 dari ~30 call). Selalu pakai retry (3x) +
timeout 25 detik. Bukan berarti chain mati: `eth_blockNumber` selalu berhasil
saat retry, dan explorer independen mengonfirmasi block height yang sama.

## 2. Saldo tHSK agent wallet — 0 (KOSONG)

| Item | Hasil |
|---|---|
| Alamat | `0xa9cB01C54930511202fd75734bcdDe8FbE9B2453` |
| Saldo tHSK | **0** (`eth_getBalance` = `0x0`) |
| Nonce | **0** (`eth_getTransactionCount` = `0x0`) — wallet belum pernah bertransaksi di testnet |
| Saldo TEST USDT / TEST USDC / USDT / USDC | **0** semua (`balanceOf` on-chain, lihat §3) |

**Artinya: wallet belum bisa kirim transaksi apa pun sampai faucet tHSK diklaim.**

## 3. Faucet tHSK — BUTUH BROWSER TASK (belum diklaim)

| Item | Hasil |
|---|---|
| Faucet | thirdweb universal EVM faucet |
| URL persis | **https://thirdweb.com/hashkey-chain-testnet** (halaman chain HashKey Chain Testnet di thirdweb; diverifikasi langsung 25 Nov 00:51 UTC — ada seksi "HashKey Chain Testnet Faucet") |
| Jumlah | **0,01 tHSK per 24 jam** (tertulis "Get free HSK fast and reliably. 0.01 HSK/day" di halaman chain; panduan thirdweb: klik "Get 0.01 tHSK") |
| Syarat klaim | **Connect wallet di browser** (pilih wallet → approve di wallet) lalu klik tombol klaim di halaman chain. Tidak ditemukan endpoint/API publik untuk klaim via curl — faucet ini digerakkan thirdweb Engine di balik tombol web. |
| Status | **BELUM DIKLAIM** — klaim butuh interaksi wallet di browser, jadi diserahkan sebagai browser task ke main agent. |
| Panduan | https://blog.thirdweb.com/faucet-guides/how-to-get-free-hashkey-token-thsk-from-hashkey-chain-testnet-faucet/ (17 Sep 2024) |

**Yang dibutuhkan dari main agent / browser task:** buka
`https://thirdweb.com/hashkey-chain-testnet`, connect wallet agent
(`0xa9cB01C54930511202fd75734bcdDe8FbE9B2453`), klik "Get 0.01 tHSK", lalu
verifikasi saldo via `eth_getBalance` (target: 0,01 tHSK). Estimasi biaya gas
klaim: nol untuk penerima (faucet yang membayar gas pengiriman).

Tidak ada faucet tHSK resmi lain yang ditemukan di docs HSK
(`docs.hskchain.net` hanya merujuk ke "HSKChain Testnet Faucet" tanpa URL
sendiri — itu faucet thirdweb ini).

## 4. Testnet USDT/USDC — ✅ ADA, dan kemungkinan besar OPEN-MINT

### 4.1 Temuan utama: TEST USDT & TEST USDC (pasangan StableSwap testnet)

| Token | Alamat kontrak (testnet, chain 133) | Nama on-chain | Desimal | Holder | Total supply (explorer) |
|---|---|---|---|---|---|
| **TEST USDT** | `0x60EFCa24B785391C6063ba37fF917Ff0edEb9f4a` | TEST USDT / USDT | 6 | **102.515** | 400.001.000.006.819.252.001.000.000* |
| **TEST USDC** | `0x47725537961326e4b906558BD208012c6C11aCa2` | TEST USDC / USDC | 6 | **35.390** | 100.000.000.002.800.001.000.000.000* |

\* Total supply mentah dari explorer terlihat aneh/besar karena kedua kontrak
kemungkinan memakai 18 desimal internal pada sebagian saldo (transfer terakhir
di explorer menunjukkan nilai campur 6/18 desimal). Yang pasti dari panggilan
on-chain langsung: `name()` = "TEST USDT"/"TEST USDC", `symbol()` = USDT/USDC,
`decimals()` TEST USDT = 6. Jangan jadikan angka total supply sebagai patokan.

Bukti keduanya token testnet yang "resmi dipakai ekosistem" (bukan token acak):

- Keduanya adalah **token #1 dan #5 yang paling banyak holder-nya di seluruh
  testnet** (daftar `/api/v2/tokens` explorer).
- Ada pool **StableSwap (TEST USDC, TEST USDT)** di
  `0xb5de5Fa6436AE3a7E396eF53E0dE0FC5208f61a4` (3.884 holder, transfer aktif
  — transfer terakhir tercatat sebelum cek ini) — jadi ada DEX testnet yang
  memakai pasangan ini.
- Transfer terakhir keduanya aktif (50 transfer terbaru tersedia di explorer
  saat cek; contoh TEST USDT: transfer 10.000.000 unit = 10 USDT antar wallet).

### 4.2 Uji open-mint (simulasi `eth_call`, read-only — TIDAK ada tx dikirim)

Untuk menjawab bottleneck AgentSettle ("dari mana testnet USDC?"), saya simulasi
`mint(address,uint256)` via `eth_call` dari alamat agent — ini read-only, tidak
mengubah state:

| Token | `mint(agent, 1)` | `mint(agent, 10.000 token)` | Kesimpulan |
|---|---|---|---|
| TEST USDT `0x60EF…f4a` | ✅ sukses (`0x`) — 2x run independen | ✅ sukses (`0x`) — 2x run independen | **Kemungkinan besar OPEN-MINT (public mint)** |
| TEST USDC `0x4772…Ca2` | ✅ sukses (`0x`) — 2x run independen | ✅ sukses (`0x`) — 2x run independen | **Kemungkinan besar OPEN-MINT (public mint)** |
| Tether USD `0xbE6c…eCC3` (kontrol) | — | ❌ revert | Tidak bisa mint (sesuai ekspektasi) |
| USD Coin `0x8FE3…53c6` (kontrol) | ❌ revert `FiatToken: caller is not a minter` | ❌ revert (pesan sama) | Kontrak USDC asli gaya Circle, mint hanya untuk minter resmi |

Kontrol negatifnya membuktikan metode ini bisa membedakan: mint yang dibatasi
me-revert dengan pesan jelas, sementara TEST USDT/USDC lolos simulasi dua kali
dari dua run terpisah. **Caveat jujur:** `eth_call` sukses ≠ jaminan 100% tx
nyata sukses (simulasi tidak mengubah state; ada kemungkinan kecil guard lain
di jalur eksekusi). Bukti final wajib berupa **satu tx mint nyata jumlah kecil**
setelah tHSK didapat — lihat rekomendasi §6.

### 4.3 Token stablecoin lain di testnet (untuk kelengkapan — JANGAN dipakai dulu)

| Token | Alamat | Holder | Keterangan |
|---|---|---|---|
| Tether USD (USDT) | `0xbE6cAD380f232d848C788d2d7D65DC9A50d2eCC3` | 30.988 | Terverifikasi di explorer; `mint()` revert — **tidak bisa mint** |
| USD Coin (USDC) | `0x8FE3cB719Ee4410E236Cd6b72ab1fCDC06eF53c6` | 184 | Terverifikasi; kontrak **FiatToken ala Circle** (revert "caller is not a minter"); supply ~4.012.010 USDC — kemungkinan USDC bridged resmi, tapi agent tidak bisa mint |
| USDC | `0x93F960a8DAB5A541e93e6DdaCD54F49a1750DE81` | 2.091 | Terverifikasi; tidak diuji mint |
| Mock USD Coin (USDC) | `0x0685C487Df4Cc0723Aa828C299686798294E9803` | 71 | Token mock pihak ketiga, holder sedikit |
| HashKey USDT (HUSDT) | `0xAe7B36B192201C4d030EA3276A408612Fc2F0A41` | — | Muncul di pencarian explorer; belum diverifikasi |
| Test Tether USD (tUSDT) | `0x5f3D1632cBB08aFEfD4F49A770810dCdDd30F722` | — | Muncul di pencarian explorer; belum diverifikasi |

### 4.4 Yang TIDAK ditemukan (bukti pencarian negatif)

- **Tidak ada faucet testnet USDT/USDC resmi untuk HSK testnet** di docs HSK,
  pencarian web ("HSK testnet USDT faucet", "HashKey testnet USDC", "TEST USDT
  TEST USDC HashKey faucet"), maupun daftar faucet Circle: Circle faucet
  (20 USDC/2 jam, resmi) hanya melayani Sepolia, Base Sepolia, Arbitrum
  Sepolia, OP Sepolia, Polygon Amoy, Avalanche Fuji, Solana Devnet, Arc, dll —
  **HashKey (133) tidak ada dalam daftarnya**. Tether tidak punya faucet resmi
  sama sekali.
- **Pool HSKSwap USDT/WETH `0xb92b79ed6b370D5cFee2E14B1D0983C258304C16` yang
  tercatat di `docs/README.md` TIDAK ADA di testnet** (explorer: `is_contract:
  false`, tanpa transaksi) — itu pool **mainnet**, jangan dipakai di testnet.
- SDK x402 (`uvd-x402-sdk`) menyebut testnet HSK memakai USDC 6 desimal
  ("USD Coin", EIP-712 v2) dan USDT tidak didukung x402 — tapi alamat kontrak
  USDC-nya tidak tercantum di halaman PyPI; kemungkinan merujuk ke USDC
  `0x8FE3…` di atas. Tidak dikejar lebih jauh karena TEST USDC sudah menutup
  kebutuhan.

**Kesimpulan §4: bottleneck testnet USDC kemungkinan besar SUDAH TERPECAHKAN
tanpa faucet eksternal — pakai TEST USDT `0x60EF…` / TEST USDC `0x4772…`
dengan `mint()` langsung, setelah tHSK faucet diklaim. Satu tx mint kecil
wajib jadi pembuktian final.**

## 5. Rencana fallback: deploy mock USDT sendiri (BELUM di-deploy)

Hanya dipakai kalau pembuktian mint TEST USDT/USDC di §6 ternyata GAGAL
(tx revert). Rencana:

- Kontrak: ERC20 sederhana berbasis OpenZeppelin (`ERC20` + `ERC20Burnable`
  opsional), nama `Mock USDT`, simbol `mUSDT`, 6 desimal, fungsi `mint(address,
  uint256)` publik tanpa batas (atau `faucet(uint256)` yang mint ke `msg.sender`
  max 10.000 token/24 jam) — khusus testnet, jelas bukan token resmi.
- Deploy: dari wallet agent di testnet 133 setelah tHSK tersedia; estimasi gas
  deploy ERC20 sederhana ~1,5–2,5 juta gas × ~1–2 gwei ≈ **0,002–0,005 tHSK**
  (sangat muat dalam jatah faucet 0,01 tHSK, tapi sisakan gas untuk tx lain).
- Setelah deploy: verifikasi kontrak di explorer (Blockscout), catat alamat di
  dokumen ini, dan mint 10.000 mUSDT ke wallet agent + wallet demo.
- Alternatif tanpa deploy: pakai Mock USDC `0x0685…` yang sudah ada (71 holder)
  — tapi holder sedikit dan asal-usul tidak jelas, jadi mock sendiri lebih
  terkontrol.

**Status: RENCANA SAJA. Tidak ada kontrak yang di-deploy dalam riset ini.**

## 6. Rekomendasi langkah berikutnya (berurutan)

1. **Browser task (main agent): klaim faucet tHSK** di
   https://thirdweb.com/hashkey-chain-testnet untuk
   `0xa9cB01C54930511202fd75734bcdDe8FbE9B2453` → verifikasi saldo jadi 0,01 tHSK.
   Ini gate untuk semua langkah di bawah.
2. **Pembuktian mint (1 tx testnet, tanpa uang asli):** dari wallet agent, panggil
   `mint(agent, 100_000_000)` (= 100 TEST USDT, 6 desimal) di
   `0x60EFCa24B785391C6063ba37fF917Ff0edEb9f4a`, lalu cek `balanceOf` = 100 USDT.
   Ulangi untuk TEST USDC `0x47725537961326e4b906558BD208012c6C11aCa2` (100 USDC).
   Kalau keduanya sukses → bottleneck USDC selesai, pakai token ini untuk
   AgentSettle. Kalau revert → lanjut ke langkah 3.
3. **Fallback (hanya kalau langkah 2 gagal):** deploy mock USDT sesuai §5.
4. **Catat hasil langkah 1–2 ke dokumen ini** (tx hash mint + saldo sesudahnya)
   sebelum mulai build kontrak AgentSettle.

## 7. Sumber

- RPC testnet: https://testnet.hsk.xyz (cek langsung `eth_blockNumber`,
  `eth_chainId`, `eth_getBalance`, `eth_getTransactionCount`, `eth_gasPrice`,
  `eth_call` — hasil mentah tersimpan di `../rpc_result.json`)
- Explorer testnet: https://testnet-explorer.hskchain.net
  (API v2: `/api/v2/tokens`, `/api/v2/search`, `/api/v2/tokens/<addr>`,
  `/api/v2/tokens/<addr>/holders`, `/api/v2/tokens/<addr>/transfers`,
  `/api/v2/addresses/<addr>`, `/api/v2/stats`)
- Faucet: https://thirdweb.com/hashkey-chain-testnet
- Panduan faucet: https://blog.thirdweb.com/faucet-guides/how-to-get-free-hashkey-token-thsk-from-hashkey-chain-testnet-faucet/
- Docs HSK: https://docs.hskchain.net (Safe + Explorer; tidak ada halaman faucet USDT/USDC)
- DoraHacks hackathon: https://dorahacks.io/hackathon/hskchainseoul/detail
- Circle faucet (tidak mendukung HSK): https://faucet.circle.com — via ringkasan
  Metana https://metana.io/blog/best-testnet-faucets-free-eth-usdt
- x402 SDK (USDC testnet HSK): https://pypi.org/project/uvd-x402-sdk/0.112.0/

## 8. Faucet tHSK alternatif — buruan 25 Nov ~08:10–08:17 WIB (subagent faucet-hunt)

**Hasil: TIDAK ADA klaim yang berhasil dari VM. Saldo tetap 0 tHSK.** Tapi ada satu temuan besar (lihat §8.1).

### 8.1 TEMUAN UTAMA — Faucet resmi `faucet.hsk.xyz` (tempel alamat, tanpa login)

- **URL:** https://faucet.hsk.xyz/ (UI di https://faucet.hsk.xyz/faucet) — "The official HSKChain Testnet Faucet" menurut docs resmi https://docs.hskchain.net/docs/Build-on-HashKey-Chain/Tools/Faucet ("Visit the faucet website and enter your wallet address"). Panduan "Faucet & Tokens" di halaman DoraHacks Seoul juga menautkan faucet ini.
- **Syarat:** field tempel alamat ("Enter Your Wallet Address"), tombol "Send me 1 HSK", **1 HSK per 24 jam per alamat** (100x kebutuhan deploy+demo ~0,01). **Tidak butuh connect wallet, tidak butuh login.**
- **API publik** (dari JS bundle resmi situs): `POST https://faucet-api.hashkeychain.net/api/faucet/drip`, body `{"token": "<recaptcha-v2-token>", "address": "0x..."}` + header HMAC-SHA256 (`X-Signature` / `X-Timestamp`, skema signing client-side di `/envs.js`). Signing key TIDAK ditulis di sini (material kredensial; tidak dibutuhkan karena jalur curl mentok di captcha).
- **Percobaan klaim 1x via curl (token captcha dikosongkan):** `HTTP 400 {"statusCode":400,"message":"Recaptcha token is required"}` — request lolos sampai pengecekan captcha (HMAC diterima server). **Satu-satunya gate = token Google reCAPTCHA v2 yang valid**, hanya bisa dihasilkan dengan menyelesaikan captcha di browser. Jasa solver captcha TIDAK dipakai (tidak diotorisasi; bypass captcha dilarang).
- **Catatan FAQ faucet:** captcha Google sering terblokir di belakang VPN — IP egress VM yang shared/proxy kemungkinan memperberat jalur ini. Browser/HP Ivan langsung adalah jalur paling bersih.
- **Jalur unblock (untuk diputuskan main agent / Ivan):** (1) **Ivan buka https://faucet.hsk.xyz/faucet dari browser/HP-nya, tempel alamat `0xa9cB01C54930511202fd75734bcdDe8FbE9B2453`, selesaikan reCAPTCHA, klik "Send me 1 HSK" (~30 detik)** — rekomendasi utama; (2) browser task (agen live browser, captcha diselesaikan Ivan di browser — pola yang sama seperti login Reddit); (3) fallback: minta drip manual di grup support hackathon (Telegram `t.me/+o8jNDBE_cf44NWFl`, Discord `discord.gg/gKT5DsWwQ5` — tercantum di halaman DoraHacks Seoul; belum di-join) atau jalur bridge resmi di docs Faucet (Sepolia ETH → WETH kontrak Sepolia `0x7b79995e5f793a07bc00c21412e50ecae098e7f9` → HSKChain Testnet Bridge — butuh Sepolia ETH + signing, belum dicoba).

### 8.2 Kandidat lain — semua GAGAL / tidak mendukung HSK testnet 133

| Kandidat | Hasil |
|---|---|
| thirdweb (https://thirdweb.com/hashkey-chain-testnet) | Sudah gagal: butuh connect wallet, tanpa field tempel alamat; panduan blog mengonfirmasi. Tidak diulang. |
| Chainlink faucet | https://faucets.chain.link/hashkey-testnet → HTTP 404. Tidak didukung. |
| Alchemy faucet | https://www.alchemy.com/faucets/hashkey-chain-testnet → HTTP 404. Tidak didukung. |
| QuickNode faucet | https://faucet.quicknode.com/drip — 0 penyebutan HashKey. Tidak didukung. |
| Google Cloud Web3 faucet | HTTP 200, 0 penyebutan HashKey (hanya network besar). Tidak didukung. |
| Chainstack faucet | Chain didukung tanpa HashKey; lagipula butuh akun + API key + saldo mainnet ≥0,08 ETH. Terblokir dua lapis. |
| GetBlock faucet (https://getblock.io/faucet/) | HTTP 200, 0 penyebutan HashKey, butuh sign-up/log-in. Tidak didukung. |
| DRPC | Hanya RPC HashKey mainnet (177); tidak ada faucet testnet 133. |
| Chainlist / chainid.network | Entri chain 133: `"faucets": []` — kosong. |
| Explorer testnet (https://testnet-explorer.hskchain.net) | Blockscout, 0 penyebutan "faucet". Tidak ada link faucet. |
| Agregator DIA (90 faucet / 50 network) | 0 penyebutan HashKey. |
| Faucet USDC HSP | Di luar scope (bukan gas token) + tidak terjangkau dari VM (HTTP 000). |

### 8.3 Baseline bukti

Alamat `0xa9cB01C54930511202fd75734bcdDe8FbE9B2453`, RPC `https://testnet.hsk.xyz`: `eth_getBalance` = `0x0`, `eth_chainId` = `0x85` (133) — sebelum dan sesudah semua percobaan, saldo tetap `0x0`. Tidak ada akun dibuat, tidak ada login, tidak ada connect wallet, tidak ada private key diimpor, tidak ada uang asli digerakkan. Satu-satunya percobaan kirim = 1x POST diagnostik ke API faucet resmi dengan token captcha kosong (gagal sesuai dugaan).
