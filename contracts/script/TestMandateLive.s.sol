// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import "../src/MandatePay.sol";

/// @notice Live test MandatePay di HSK testnet (chain 133) — SATU mandate + SATU pembayaran kecil.
/// @dev forge script script/TestMandateLive.s.sol --rpc-url hsk_testnet --broadcast
///      Env: PRIVATE_KEY (0x...). Payee: 0xCAFE (alamat test). Token: TEST USDT resmi testnet.
///      Hanya testnet — JANGAN jalankan ke mainnet.
contract TestMandateLive is Script {
    address internal constant PAY = 0x0a8401Acdf5c13c5255763D38472Fb9F9303E2d8;
    address internal constant TEST_USDT = 0x60EFCa24B785391C6063ba37fF917Ff0edEb9f4a;
    address internal constant PAYEE = address(0xCAFE);

    bytes32 internal constant MANDATE_TYPEHASH = keccak256(
        "Mandate(address payer,address payee,address token,uint256 maxPerTx,uint256 dailyCap,uint256 expiry,uint256 nonce,bytes32 salt)"
    );
    bytes32 internal constant PAYMENT_TYPEHASH = keccak256("Payment(bytes32 mandateId,uint256 amount,uint256 nonce)");
    bytes32 internal constant EIP712_DOMAIN_TYPEHASH =
        keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)");

    bytes32 internal _domainSep;
    uint256 internal _pk;

    function _sign(bytes32 digest) internal view returns (bytes memory) {
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(_pk, digest);
        return abi.encodePacked(r, s, v);
    }

    function _mandateDigest(MandatePay.Mandate memory m) internal view returns (bytes32) {
        bytes32 structHash = keccak256(
            abi.encode(MANDATE_TYPEHASH, m.payer, m.payee, m.token, m.maxPerTx, m.dailyCap, m.expiry, m.nonce, m.salt)
        );
        return keccak256(abi.encodePacked("\x19\x01", _domainSep, structHash));
    }

    function _paymentDigest(bytes32 mandateId, uint256 amount, uint256 nonce) internal view returns (bytes32) {
        bytes32 structHash = keccak256(abi.encode(PAYMENT_TYPEHASH, mandateId, amount, nonce));
        return keccak256(abi.encodePacked("\x19\x01", _domainSep, structHash));
    }

    function run() external {
        _pk = vm.envUint("PRIVATE_KEY");
        address payer = vm.addr(_pk);
        MandatePay pay = MandatePay(PAY);

        // Verifikasi domain separator on-chain cocok dengan hitungan lokal.
        _domainSep = pay.DOMAIN_SEPARATOR();
        bytes32 localSep = keccak256(
            abi.encode(EIP712_DOMAIN_TYPEHASH, keccak256(bytes("MandatePay")), keccak256(bytes("1")), block.chainid, PAY)
        );
        require(_domainSep == localSep, "DOMAIN_SEPARATOR mismatch");
        console.log("DOMAIN_SEPARATOR OK");

        MandatePay.Mandate memory m = MandatePay.Mandate({
            payer: payer,
            payee: PAYEE,
            token: TEST_USDT,
            maxPerTx: 10 * 10 ** 6, // 10 TEST USDT
            dailyCap: 50 * 10 ** 6, // 50 TEST USDT / hari
            expiry: block.timestamp + 7 days,
            nonce: 1,
            salt: keccak256("hsk-phase3-test-1")
        });
        bytes memory sig = _sign(_mandateDigest(m));

        vm.startBroadcast(_pk);
        // Approve MandatePay untuk tarik TEST USDT dari payer.
        IERC20Like(TEST_USDT).approve(PAY, 10 * 10 ** 6);
        bytes32 mandateId = pay.createMandate(m, sig);
        console.log("MandateId:");
        console.logBytes32(mandateId);

        uint256 amount = 1 * 10 ** 6; // 1 TEST USDT
        bytes memory sig2 = _sign(_paymentDigest(mandateId, amount, 0));
        bytes32 receiptId = pay.executePayment(mandateId, amount, 0, sig2);
        console.log("ReceiptId:");
        console.logBytes32(receiptId);
        vm.stopBroadcast();
    }
}

interface IERC20Like {
    function approve(address spender, uint256 amount) external returns (bool);
}
