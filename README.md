# MandatePay — HSK Chain Horizon Hackathon

**Track:** Agent Payments & A2A Settlement (HSP: HashKey Settlement Platform)
**Hackathon:** HSK Chain Horizon Hackathon · Seoul (DoraHacks)
**Deadline submit:** 3 Des 2026, 11:00 WIB
**Hadiah track:** 6.000 USDT (1st 3.000 / 2nd 2.000 / 3rd 1.000)
**Status:** PREP — riset + rencana selesai 25 Nov 2026. Belum daftar, belum ada kode entry.

## Ide (satu kalimat)

Agen membeli jasa dari agen lain dengan Payment Mandate yang ditandatangani,
diverifikasi + dieksekusi HSP Gateway, dan setiap pembayaran menghasilkan
receipt on-chain yang bisa diverifikasi siapa pun.

## Alur

1. Seller agent mempublikasikan penawaran jasa + payment terms (harga USDT, expiry).
2. Buyer membuat **Payment Mandate** (EIP-712: payee, token, max per-tx, daily cap, expiry).
3. Buyer menandatangani mandate dengan wallet.
4. **HSP Gateway** memverifikasi + mengeksekusi pembayaran on-chain.
5. **Receipt on-chain** diterbitkan per tugas terbayar.
6. Dashboard: mandate aktif, pembayaran, receipt, pemakaian vs cap, saldo.

## Kenapa track ini

- Scope paling sempit + deterministik (tanpa risiko pasar — bandingkan Track 1
  Trading yang bar-nya sudah dipatok Avow: vault + grading Brier + ERC-8004 +
  dana nyata, dan riset mereka membuktikan bot naif rugi setelah fee).
- HSP adalah produk resmi yang diminta track ini (= bonus poin maksimal).
- Chain sepi (TVL DeFi $1.228, 29 alamat aktif/hari) → field kemungkinan kecil.

## Struktur

```
contracts/   Foundry + Solidity — MandatePay (registry mandate EIP-712 + eksekusi + receipt)
agent/       Node.js + TypeScript (viem) — mandate builder, client HSP Gateway, indexer receipt
app/         UI percakapan — hire/pay agent, daftar mandate, receipt, saldo
demo/        Naskah demo 5 menit + video ≤3 menit
docs/        Catatan riset — HSP docs, alamat kontrak, log verifikasi
```

## Aturan kunci

- Individu boleh ikut; entry harus dibangun selama hackathon (20 Nov – 3 Des).
- **Wajib deploy smart contract di HSK Chain MAINNET (chain ID 177)** — tanpa itu,
  otomatis kehilangan eligibilitas seleksi demo; pemenang wajib mainnet untuk klaim hadiah.
- Pakai HSP untuk track ini; produk resmi = bonus poin.
- Demo Day 5 Des (online boleh, wajib hadir di jam yang ditentukan); pemenang 6 Des.

## Rencana lengkap

Lihat [BUILD-PLAN.md](BUILD-PLAN.md) — aturan, fakta chain (terverifikasi live),
arsitektur, jadwal harian 25 Nov – 3 Des, risiko + mitigasi, dan 3 hal yang
butuh dari Ivan (HSK mainnet ~$2–5 untuk gas, akun DoraHacks, info Demo Day).
