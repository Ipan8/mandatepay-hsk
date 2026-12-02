// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./IHSPGateway.sol";

/// @title MandatePay — HSK Chain Horizon Hackathon, Track 2 (Agent Payments)
/// @notice Fallback utama "HSP-compatible flow": verifikasi mandate + settlement
///         langsung on-chain oleh kontrak ini, mengikuti alur HSP secara harfiah:
///         Mandate -> signature (EIP-712) -> execute -> receipt.
///         HSP Gateway resmi TIDAK bisa dipakai langsung (dok API JS-rendered,
///         portal login-gated — lihat docs/hsp-research.md). Kalau akses HSP
///         didapat belakangan, gateway bisa dipasang lewat IHSPGateway.
/// @dev Tanpa dependency eksternal (tanpa OpenZeppelin): EIP-712 + ERC20
///      minimal ditulis sendiri. Hanya testnet HSK (chain 133) untuk demo.
///      JANGAN deploy ke mainnet tanpa go-ahead Ivan.
interface IERC20 {
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function transfer(address to, uint256 amount) external returns (bool);
    function balanceOf(address account) external view returns (uint256);
    function allowance(address owner, address spender) external view returns (uint256);
}

contract MandatePay {
    // ---------------------------------------------------------------- errors
    error MandateNotActive(bytes32 mandateId);
    error MandateAlreadyExists(bytes32 mandateId);
    error InvalidSignature();
    error AboveMaxPerTx(uint256 amount, uint256 maxPerTx);
    error InvalidAmount();
    error DailyCapExceeded(uint256 spentToday, uint256 amount, uint256 dailyCap);
    error MandateExpired(uint256 expiry, uint256 now_);
    error NonceUsed(bytes32 mandateId, uint256 nonce);
    error TransferFailed();
    error ZeroAddress();
    error NotPayer(address caller, address payer);
    error NotOwner(address caller);

    // ---------------------------------------------------------------- types
    struct Mandate {
        address payer;
        address payee;
        address token; // ERC20
        uint256 maxPerTx;
        uint256 dailyCap;
        uint256 expiry; // unix timestamp
        uint256 nonce; // nonce pembuatan mandate (anti-replay createMandate)
        bytes32 salt; // keunikan tambahan; mandateId = hash seluruh field
    }

    struct Receipt {
        bytes32 mandateId;
        address payer;
        address payee;
        address token;
        uint256 amount;
        uint256 timestamp;
    }

    // ---------------------------------------------------------------- EIP-712
    string public constant NAME = "MandatePay";
    string public constant VERSION = "1";

    bytes32 public constant MANDATE_TYPEHASH = keccak256(
        "Mandate(address payer,address payee,address token,uint256 maxPerTx,uint256 dailyCap,uint256 expiry,uint256 nonce,bytes32 salt)"
    );
    bytes32 public constant PAYMENT_TYPEHASH = keccak256("Payment(bytes32 mandateId,uint256 amount,uint256 nonce)");
    bytes32 private constant EIP712_DOMAIN_TYPEHASH =
        keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)");

    bytes32 public immutable DOMAIN_SEPARATOR;

    // ---------------------------------------------------------------- storage
    address public owner;
    /// @notice Alamat HSP Gateway (address(0) = mode fallback on-chain, tanpa gateway).
    address public hspGateway;

    mapping(bytes32 => Mandate) private _mandates;
    mapping(bytes32 => bool) private _mandateActive;
    /// @notice spentToday[mandateId][day] — day = block.timestamp / 1 days.
    mapping(bytes32 => mapping(uint256 => uint256)) public spentToday;
    /// @notice usedNonces[mandateId][paymentNonce] — tiap nonce pembayaran sekali pakai.
    mapping(bytes32 => mapping(uint256 => bool)) private _usedNonces;
    /// @notice usedCreateNonces[payer][nonce] — anti-replay createMandate.
    mapping(address => mapping(uint256 => bool)) private _usedCreateNonces;
    mapping(bytes32 => Receipt) private _receipts;

    // ---------------------------------------------------------------- events
    event MandateCreated(
        bytes32 indexed mandateId,
        address indexed payer,
        address indexed payee,
        address token,
        uint256 maxPerTx,
        uint256 dailyCap,
        uint256 expiry
    );
    event PaymentExecuted(
        bytes32 indexed mandateId,
        address indexed payer,
        address indexed payee,
        address token,
        uint256 amount,
        uint256 timestamp
    );
    event MandateCancelled(bytes32 indexed mandateId, address indexed payer);
    event GatewaySet(address indexed gateway);

    // ---------------------------------------------------------------- ctor
    constructor() {
        owner = msg.sender;
        DOMAIN_SEPARATOR = keccak256(
            abi.encode(
                EIP712_DOMAIN_TYPEHASH, keccak256(bytes(NAME)), keccak256(bytes(VERSION)), block.chainid, address(this)
            )
        );
    }

    // ---------------------------------------------------------------- admin
    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner(msg.sender);
        _;
    }

    /// @notice Pasang/ganti alamat HSP Gateway (address(0) = lepas gateway, kembali ke fallback on-chain).
    // forge-lint: disable-next-line(missing-zero-check) — address(0) sengaja valid: melepas gateway.
    function setHspGateway(address gateway) external onlyOwner {
        hspGateway = gateway;
        emit GatewaySet(gateway);
    }

    // ---------------------------------------------------------------- mandate
    /// @notice Hitung mandateId dari seluruh field mandate (deterministik).
    function mandateIdOf(Mandate calldata mandate) public pure returns (bytes32) {
        return keccak256(
            abi.encode(
                mandate.payer,
                mandate.payee,
                mandate.token,
                mandate.maxPerTx,
                mandate.dailyCap,
                mandate.expiry,
                mandate.nonce,
                mandate.salt
            )
        );
    }

    function _hashMandate(Mandate calldata mandate) internal pure returns (bytes32) {
        return keccak256(
            abi.encode(
                MANDATE_TYPEHASH,
                mandate.payer,
                mandate.payee,
                mandate.token,
                mandate.maxPerTx,
                mandate.dailyCap,
                mandate.expiry,
                mandate.nonce,
                mandate.salt
            )
        );
    }

    function _recover(bytes32 digest, bytes calldata signature) internal pure returns (address) {
        if (signature.length != 65) revert InvalidSignature();
        bytes32 r;
        bytes32 s;
        uint8 v;
        assembly {
            r := calldataload(signature.offset)
            s := calldataload(add(signature.offset, 32))
            v := byte(0, calldataload(add(signature.offset, 64)))
        }
        if (v < 27) v += 27;
        if (v != 27 && v != 28) revert InvalidSignature();
        // Tolak signature malleable (EIP-2: s harus low-half kurva secp256k1).
        if (uint256(s) > 0x7FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF5D576E7357A4501DDFE92F46681B20A0) {
            revert InvalidSignature();
        }
        address signer = ecrecover(digest, v, r, s);
        if (signer == address(0)) revert InvalidSignature();
        return signer;
    }

    /// @notice Daftarkan mandate yang sudah ditandatangani payer (EIP-712).
    function createMandate(Mandate calldata mandate, bytes calldata signature) external returns (bytes32 mandateId) {
        if (mandate.payer == address(0) || mandate.payee == address(0) || mandate.token == address(0)) {
            revert ZeroAddress();
        }
        if (mandate.maxPerTx == 0 || mandate.dailyCap == 0) revert InvalidAmount();
        // forge-lint: disable-next-line(block-timestamp) — expiry mandate memang berbasis waktu blok.
        if (mandate.expiry <= block.timestamp) revert MandateExpired(mandate.expiry, block.timestamp);
        if (_usedCreateNonces[mandate.payer][mandate.nonce]) revert NonceUsed(bytes32(0), mandate.nonce);

        bytes32 digest = keccak256(abi.encodePacked("\x19\x01", DOMAIN_SEPARATOR, _hashMandate(mandate)));
        if (_recover(digest, signature) != mandate.payer) revert InvalidSignature();

        mandateId = mandateIdOf(mandate);
        if (_mandateActive[mandateId]) revert MandateAlreadyExists(mandateId);

        _usedCreateNonces[mandate.payer][mandate.nonce] = true;
        _mandates[mandateId] = mandate;
        _mandateActive[mandateId] = true;

        // Satu-satunya "call" sebelum ini adalah ecrecover (precompile, bukan call
        // ke kontrak luar); tidak ada reentrancy. Emit sengaja satu baris: kalau
        // dibungkus fmt, directive lint di bawahnya tidak ke-apply.
        // forge-fmt: disable-start
        // forge-lint: disable-next-line(reentrancy-events)
        emit MandateCreated(mandateId, mandate.payer, mandate.payee, mandate.token, mandate.maxPerTx, mandate.dailyCap, mandate.expiry);
        // forge-fmt: disable-end
    }

    /// @notice Batalkan mandate. Hanya payer.
    function cancelMandate(bytes32 mandateId) external {
        Mandate storage m = _mandates[mandateId];
        if (!_mandateActive[mandateId]) revert MandateNotActive(mandateId);
        if (msg.sender != m.payer) revert NotPayer(msg.sender, m.payer);
        _mandateActive[mandateId] = false;
        emit MandateCancelled(mandateId, m.payer);
    }

    // ---------------------------------------------------------------- payment
    /// @notice Eksekusi satu pembayaran di bawah mandate.
    /// @param paymentNonce Nomor urut pembayaran per mandate (0, 1, 2, ...),
    ///        ditandatangani payer bersama mandateId + amount — tanpa ini dua
    ///        pembayaran senilai sama di hari yang sama tidak bisa dibedakan
    ///        dan replay protection tidak mungkin. Payer menandatangani
    ///        struct Payment(mandateId, amount, nonce) via EIP-712.
    /// @dev Payer harus approve token ke kontrak ini dulu (transferFrom).
    function executePayment(bytes32 mandateId, uint256 amount, uint256 paymentNonce, bytes calldata signature)
        external
        returns (bytes32 receiptId)
    {
        if (!_mandateActive[mandateId]) revert MandateNotActive(mandateId);
        Mandate storage m = _mandates[mandateId];
        // forge-lint: disable-next-line(block-timestamp) — expiry mandate memang berbasis waktu blok.
        if (block.timestamp > m.expiry) revert MandateExpired(m.expiry, block.timestamp);
        if (amount == 0) revert InvalidAmount();
        if (amount > m.maxPerTx) revert AboveMaxPerTx(amount, m.maxPerTx);
        if (_usedNonces[mandateId][paymentNonce]) revert NonceUsed(mandateId, paymentNonce);

        bytes32 structHash = keccak256(abi.encode(PAYMENT_TYPEHASH, mandateId, amount, paymentNonce));
        bytes32 digest = keccak256(abi.encodePacked("\x19\x01", DOMAIN_SEPARATOR, structHash));
        if (_recover(digest, signature) != m.payer) revert InvalidSignature();

        uint256 day = block.timestamp / 1 days;
        uint256 spent = spentToday[mandateId][day];
        if (spent + amount > m.dailyCap) revert DailyCapExceeded(spent, amount, m.dailyCap);

        _usedNonces[mandateId][paymentNonce] = true;
        spentToday[mandateId][day] = spent + amount;

        // transferFrom payer -> payee adalah inti desain mandate (payer approve dulu).
        // forge-lint: disable-next-line(arbitrary-send-erc20)
        if (!IERC20(m.token).transferFrom(m.payer, m.payee, amount)) revert TransferFailed();

        // forge-lint: disable-next-line(weak-prng) — timestamp di sini BUKAN randomness, hanya field receipt.
        receiptId = keccak256(abi.encode(mandateId, m.payer, m.payee, m.token, amount, block.timestamp, paymentNonce));
        _receipts[receiptId] = Receipt({
            mandateId: mandateId,
            payer: m.payer,
            payee: m.payee,
            token: m.token,
            amount: amount,
            timestamp: block.timestamp
        });

        // State (nonce + spent) sudah di-update SEBELUM transferFrom di atas
        // (checks-effects-interactions), jadi event ini aman dari reentrancy.
        // forge-lint: disable-next-line(reentrancy-events)
        emit PaymentExecuted(mandateId, m.payer, m.payee, m.token, amount, block.timestamp);
    }

    // ---------------------------------------------------------------- views
    function getMandate(bytes32 mandateId) external view returns (Mandate memory mandate, bool active) {
        return (_mandates[mandateId], _mandateActive[mandateId]);
    }

    function isMandateActive(bytes32 mandateId) external view returns (bool) {
        return _mandateActive[mandateId];
    }

    function getReceipt(bytes32 receiptId) external view returns (Receipt memory) {
        return _receipts[receiptId];
    }

    function isNonceUsed(bytes32 mandateId, uint256 paymentNonce) external view returns (bool) {
        return _usedNonces[mandateId][paymentNonce];
    }

    function isCreateNonceUsed(address payer, uint256 nonce) external view returns (bool) {
        return _usedCreateNonces[payer][nonce];
    }

    /// @notice Total yang sudah dibelanjakan mandate ini hari ini (UTC day).
    function spentTodayAmount(bytes32 mandateId) external view returns (uint256) {
        return spentToday[mandateId][block.timestamp / 1 days];
    }
}
