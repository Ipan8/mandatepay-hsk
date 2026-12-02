# HSP — Temuan browser task 25 Nov 2026 (08:03–08:07 WIB)

Sumber: browser task 2b7d2fd2 (5 URL). Ringkasan — detail penuh ada di handoff browser.

## 1. Faucet tHSK — GAGAL / BLOCKED
- https://thirdweb.com/hashkey-chain-testnet — seksi "Testnet Faucet" 0,01 HSK/24 jam ADA, tapi TIDAK ADA field tempel alamat. Satu-satunya aksi: tombol "Connect Wallet" → redirect ke thirdweb.com/login (Google/Apple/email/wallet: MetaMask, Base, Rabby, Rainbow, Zerion, OKX, "All Wallets 500+").
- Browser BERHENTI di situ sesuai instruksi — tidak ada key yang di-import, tidak ada wallet yang di-connect. Saldo tHSK agent tetap 0. Deploy testnet MASIH BLOCKED.
- Yang bisa unblock: koneksi wallet / login thirdweb (bukan wewenang agen), ATAU faucet alternatif yang terima tempel alamat.

## 2. Panduan HSP lengkap — BERHASIL diekstrak
- Sumber: https://dorahacks.io/hackathon/hskchainindia/agentic-payment-guide (load pertama redirect ke /login "Login expired", reload langsung berhasil tanpa sign-in). **KOREKSI EDISI (25 Nov ~08:12): link ini edisi India yang SUDAH TUTUP (deadline 2 Nov) — konten guide-nya tetap valid dan dipakai; edisi live untuk pendaftaran/submit = Seoul (`hskchainseoul`).**
- HSP API base (testnet): https://hsp-qa.hashkey.com
- Auth: header x-hsp-app-key + x-hsp-timestamp (unix detik) + x-hsp-signature = HMAC-SHA256(app_secret, METHOD + "\n" + PATH + "\n" + TIMESTAMP + "\n" + BODY_HASH); BODY_HASH = SHA-256 canonical JSON (sorted-key, no whitespace) atau SHA-256 string kosong.
- Merchant JWT lapis ke-2: ES256K, header {"alg":"ES256K","typ":"JWT"}, payload {iss: app_key, sub: payer wallet, exp, iat, jti}, dibawa sebagai merchant_jwt di cart_mandate.
- Endpoint: POST /api/v1/orders/one-time, POST /api/v1/orders/reusable, GET /api/v1/orders/{payment_request_id}, POST /api/v1/orders/{id}/cancel, GET /api/v1/orders.
- Alur: merchant buat order → API kembalikan payment_request_id + cart_mandate_id + pay_url → agen buka pay_url, konfirmasi cart, sign mandate (EIP-712 / ES256K JWT), transfer ERC-20 on-chain → merchant poll GET status / terima webhook (payment.completed).
- Kriteria juri (dari guide): HSP integration depth, agent autonomy, UX, innovation, technical quality. Deliverable: agen jalan yang bisa discover + bayar otonom, integrasi merchant HSP, video demo + demo ter-deploy (testnet) + repo GitHub.

## 3. Dok Merchant API — BERHASIL diekstrak
- Sumber: https://hashkey-merchant.github.io/ (versi Inggris /en/index.html#/ — rute hash langsung 404, harus klik sidebar: onboarding, authentication, api-reference, cart-mandate, webhook, appendix).
- Onboarding merchant BUKAN self-service: akun dibuat HashKey Operations Team → email aktivasi → klik "Activate account" + set password dalam masa berlaku link (link bisa kedaluwarsa).
- Key: admin buat service account (Settings > Account) → App Key + App Secret (secret cuma tampil SEKALI, simpan langsung; regenerate membatalkan yang lama) + merchant signing key ES256K (platform pegang public key).
- Cart mandate: payload inti — contents.id, user_cart_confirmation_required, payment_request.method_data[] (x402 v2: network, chain_id, contract_address, pay_to, coin), details.id, display_items, total, payment_requests[]. Canonical JSON: key di-sort, array urut, tanpa whitespace. State machine: PENDING → PAID → (EXPIRED / CANCELLED).
- Webhook: platform POST payment.completed/expired/cancelled, body di-HMAC pakai webhook secret; merchant wajib verifikasi + balas 200.
- Error codes: 0 sukses; 1xxxx umum (10001 param, 10002 unauthorized, 10003 not found, 10004 conflict, 10005 internal, 10006 forbidden, 10007 rate limit); 4xxxx cart mandate; 5xxxx aplikasi.
- Changelog: v2.3.0 (2026-10-16) mainnet Base/Arbitrum/BNB; v1.1.0 (2026-03-25) rilis awal (Sepolia + HSK testnet).

## 4. HashFans HSP Developer Guide — BERHASIL diekstrak
- Sumber: https://hashfans.io/docs?id=HSP ("Building on HSP — Developer Guide"). Tidak ada dokumen berjudul harfiah "HSP user manual".
- HSP = verifiable settlement layer: 1. Intent — payer sign mandate (EIP-712); 2. Settlement — wallet payer broadcast transfer on-chain, zero-custody; 3. Verification — verifier cek receipt vs mandate + trust policy; ACCEPT = ship.
- Tiga wire object: Mandate (payer), Receipt (adapter), Attestation (issuer). Aturan: verifier ACCEPT iff requiredCapabilities ⊆ satisfiedCapabilities.
- Tool stack: skills/hsp-pay, @hsp/mcp (hsp_quote/hsp_pay/hsp_status/hsp_verify), @hsp/sdk (pay() + verify()), @hsp/devkit, @hsp/core, Coordinator (hosted hub — satu-satunya service yang dihubungi via network; register mandate, observe settlement, jalankan verifier, simpan triple, sajikan status/Explorer/portal; custody-free).
- Quickstart: organiser memberi <COORDINATOR_URL>, <API_KEY>, <CHAIN>, faucet, lalu <REPO_URL>, <FACILITATOR_URL>, alamat adapter. SDK didistribusikan sebagai repo (belum di npm): git clone <REPO_URL> && cd hsp (Docker atau Node 20+).
- Faucet HSP (dari guide): curl -X POST <FAUCET_URL>/faucet -d '{"address":"0x..."}'.
- **CAVEAT PENTING (dari guide §12): "You do not need to run any infrastructure. The organizer hosts a shared sandbox… These values — and the SDK repository link — are shared once the sandbox has been deployed, typically a few days later. Until then, use this guide to plan."** → Coordinator URL, API key, repo link, faucet URL, facilitator URL BELUM dipublish.

## 5. hsp.hashkey.com — TIDAK ADA JALUR REGISTRASI (login-only, invite-based)
- Redirect ke /en/dashboard/login — form cuma Email + Password + "Remember me" + "Forgot password?" + tombol "Log In". TIDAK ADA "Sign up" / "Register" / "Request access" / "Create account".
- Konsisten dengan dok merchant: akun merchant dibuat HashKey Operations (tidak ada self-service).

## 6. Faucet USDC HSP — endpoint ketemu, tapi TIDAK TERJANGKAU dari VM
- POST https://hsp-qa.hashkey.com/faucet body {"address": "<wallet>", "token": "USDC"} — contoh respons guide: 100 USDC, tx_hash, explorer_url.
- **DISKREPANSI: guide menulis amount "100000000000000000000" (= 100 token di 18 desimal); dok merchant memperlakukan USDC sebagai 6 desimal. Jangan andalkan salah satu angka sebelum terbukti.**
- Dicoba dari VM 25 Nov 08:07 (USDC + USDT): curl HTTP 000 dua-duanya (koneksi gagal total, ~6–8 dtk) — host tidak terjangkau dari egress VM. Saldo TEST USDC agent tetap 0 (dicek via eth_call balanceOf).
- Catatan: faucet ini HANYA USDC, bukan gas token — tidak menyelesaikan blocker tHSK.

## KESIMPULAN — fallback TERKONFIRMASI
Integrasi HSP asli butuh (a) akun merchant yang di-provision HashKey Operations (invite-only, tanpa self-service) dan (b) sandbox Coordinator/API key/repo yang belum dipublish penyelenggara. **Rencana utama tetap fallback kontrak-sendiri ("HSP-compatible flow")** — putusan final 27 Nov tidak perlu ditunggu; fallback sudah benar kecuali sandbox mendadak dipublish.
Sisa blocker testnet: (1) tHSK gas — cari faucet alternatif yang terima tempel alamat; (2) USDC testnet — jalur open-mint TEST USDT/USDC (eth_call sukses, butuh 1 tx mint nyata setelah tHSK ada) atau faucet HSP (mati dari VM).
