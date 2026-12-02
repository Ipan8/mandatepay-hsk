// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MandatePay.sol";
import "../src/MockUSDT.sol";

/// @notice Test MandatePay — happy path + semua revert + receipt/event + MockUSDT.
contract MandatePayTest is Test {
    MandatePay public pay;
    MockUSDT public usdt;

    uint256 internal payerPk = 0xA11CE;
    uint256 internal otherPk = 0xB0B;
    address internal payer;
    address internal payee = address(0xCAFE);
    address internal other;

    bytes32 internal constant MANDATE_TYPEHASH = keccak256(
        "Mandate(address payer,address payee,address token,uint256 maxPerTx,uint256 dailyCap,uint256 expiry,uint256 nonce,bytes32 salt)"
    );
    bytes32 internal constant PAYMENT_TYPEHASH = keccak256("Payment(bytes32 mandateId,uint256 amount,uint256 nonce)");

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

    function setUp() public {
        payer = vm.addr(payerPk);
        other = vm.addr(otherPk);
        pay = new MandatePay();
        usdt = new MockUSDT();

        // Payer isi saldo + approve MandatePay (simulasi wallet agent).
        vm.startPrank(payer);
        usdt.faucet(10_000 * 10 ** 6);
        usdt.approve(address(pay), type(uint256).max);
        vm.stopPrank();
    }

    // ---------------------------------------------------------------- helpers
    function _domainSeparator() internal view returns (bytes32) {
        return keccak256(
            abi.encode(
                keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)"),
                keccak256(bytes("MandatePay")),
                keccak256(bytes("1")),
                block.chainid,
                address(pay)
            )
        );
    }

    function _signMandate(MandatePay.Mandate memory m, uint256 pk) internal view returns (bytes memory) {
        bytes32 structHash = keccak256(
            abi.encode(MANDATE_TYPEHASH, m.payer, m.payee, m.token, m.maxPerTx, m.dailyCap, m.expiry, m.nonce, m.salt)
        );
        bytes32 digest = keccak256(abi.encodePacked("\x19\x01", _domainSeparator(), structHash));
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(pk, digest);
        return abi.encodePacked(r, s, v);
    }

    function _signPayment(bytes32 mandateId, uint256 amount, uint256 nonce, uint256 pk)
        internal
        view
        returns (bytes memory)
    {
        bytes32 structHash = keccak256(abi.encode(PAYMENT_TYPEHASH, mandateId, amount, nonce));
        bytes32 digest = keccak256(abi.encodePacked("\x19\x01", _domainSeparator(), structHash));
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(pk, digest);
        return abi.encodePacked(r, s, v);
    }

    function _mandate(uint256 maxPerTx, uint256 dailyCap, uint256 expiry, uint256 nonce, bytes32 salt)
        internal
        view
        returns (MandatePay.Mandate memory)
    {
        return MandatePay.Mandate({
            payer: payer,
            payee: payee,
            token: address(usdt),
            maxPerTx: maxPerTx,
            dailyCap: dailyCap,
            expiry: expiry,
            nonce: nonce,
            salt: salt
        });
    }

    /// @notice Buat + daftarkan mandate, kembalikan mandateId-nya.
    function _createMandate(uint256 maxPerTx, uint256 dailyCap, uint256 expiry, uint256 nonce, bytes32 salt)
        internal
        returns (bytes32 mandateId)
    {
        MandatePay.Mandate memory m = _mandate(maxPerTx, dailyCap, expiry, nonce, salt);
        mandateId = pay.createMandate(m, _signMandate(m, payerPk));
    }

    // ---------------------------------------------------------------- tests
    function testHappyPath() public {
        bytes32 id = _createMandate(100 * 10 ** 6, 200 * 10 ** 6, block.timestamp + 1 days, 1, keccak256("s1"));
        uint256 amount = 50 * 10 ** 6;
        bytes32 receiptId = pay.executePayment(id, amount, 0, _signPayment(id, amount, 0, payerPk));

        assertEq(usdt.balanceOf(payee), amount);
        assertEq(usdt.balanceOf(payer), 10_000 * 10 ** 6 - amount);
        assertEq(pay.spentToday(id, block.timestamp / 1 days), amount);
        assertEq(pay.spentTodayAmount(id), amount);
        assertTrue(pay.isNonceUsed(id, 0));

        MandatePay.Receipt memory r = pay.getReceipt(receiptId);
        assertEq(r.mandateId, id);
        assertEq(r.payer, payer);
        assertEq(r.payee, payee);
        assertEq(r.token, address(usdt));
        assertEq(r.amount, amount);
        assertEq(r.timestamp, block.timestamp);
    }

    function testRevertAboveMaxPerTx() public {
        bytes32 id = _createMandate(100 * 10 ** 6, 500 * 10 ** 6, block.timestamp + 1 days, 1, keccak256("s1"));
        uint256 amount = 150 * 10 ** 6;
        vm.expectRevert(abi.encodeWithSelector(MandatePay.AboveMaxPerTx.selector, amount, 100 * 10 ** 6));
        pay.executePayment(id, amount, 0, _signPayment(id, amount, 0, payerPk));
    }

    function testRevertDailyCap() public {
        bytes32 id = _createMandate(60 * 10 ** 6, 100 * 10 ** 6, block.timestamp + 1 days, 1, keccak256("s1"));
        uint256 amount = 60 * 10 ** 6;
        pay.executePayment(id, amount, 0, _signPayment(id, amount, 0, payerPk));
        // Pembayaran kedua 60 -> total 120 > cap 100.
        vm.expectRevert(
            abi.encodeWithSelector(MandatePay.DailyCapExceeded.selector, 60 * 10 ** 6, 60 * 10 ** 6, 100 * 10 ** 6)
        );
        pay.executePayment(id, amount, 1, _signPayment(id, amount, 1, payerPk));
    }

    function testDailyCapExactLimitPasses() public {
        bytes32 id = _createMandate(60 * 10 ** 6, 100 * 10 ** 6, block.timestamp + 1 days, 1, keccak256("s1"));
        pay.executePayment(id, 60 * 10 ** 6, 0, _signPayment(id, 60 * 10 ** 6, 0, payerPk));
        pay.executePayment(id, 40 * 10 ** 6, 1, _signPayment(id, 40 * 10 ** 6, 1, payerPk));
        assertEq(pay.spentTodayAmount(id), 100 * 10 ** 6);
    }

    function testRevertExpired() public {
        uint256 start = vm.getBlockTimestamp();
        uint256 expiry = start + 1 hours;
        bytes32 id = _createMandate(100 * 10 ** 6, 200 * 10 ** 6, expiry, 1, keccak256("s1"));
        vm.warp(expiry + 1);
        uint256 amount = 10 * 10 ** 6;
        vm.expectRevert(abi.encodeWithSelector(MandatePay.MandateExpired.selector, expiry, vm.getBlockTimestamp()));
        pay.executePayment(id, amount, 0, _signPayment(id, amount, 0, payerPk));
    }

    function testRevertReplay() public {
        bytes32 id = _createMandate(100 * 10 ** 6, 200 * 10 ** 6, block.timestamp + 1 days, 1, keccak256("s1"));
        uint256 amount = 10 * 10 ** 6;
        bytes memory sig = _signPayment(id, amount, 0, payerPk);
        pay.executePayment(id, amount, 0, sig);
        vm.expectRevert(abi.encodeWithSelector(MandatePay.NonceUsed.selector, id, 0));
        pay.executePayment(id, amount, 0, sig);
    }

    function testRevertWrongSignerPayment() public {
        bytes32 id = _createMandate(100 * 10 ** 6, 200 * 10 ** 6, block.timestamp + 1 days, 1, keccak256("s1"));
        uint256 amount = 10 * 10 ** 6;
        // Ditandatangani `other`, bukan payer -> InvalidSignature.
        vm.expectRevert(MandatePay.InvalidSignature.selector);
        pay.executePayment(id, amount, 0, _signPayment(id, amount, 0, otherPk));
    }

    function testRevertWrongSignerCreate() public {
        MandatePay.Mandate memory m =
            _mandate(100 * 10 ** 6, 200 * 10 ** 6, block.timestamp + 1 days, 1, keccak256("s1"));
        vm.expectRevert(MandatePay.InvalidSignature.selector);
        pay.createMandate(m, _signMandate(m, otherPk));
    }

    function testCancelThenExecuteReverts() public {
        bytes32 id = _createMandate(100 * 10 ** 6, 200 * 10 ** 6, block.timestamp + 1 days, 1, keccak256("s1"));
        vm.prank(payer);
        pay.cancelMandate(id);
        (MandatePay.Mandate memory m, bool active) = pay.getMandate(id);
        assertFalse(active);
        assertEq(m.payer, payer);

        uint256 amount = 10 * 10 ** 6;
        vm.expectRevert(abi.encodeWithSelector(MandatePay.MandateNotActive.selector, id));
        pay.executePayment(id, amount, 0, _signPayment(id, amount, 0, payerPk));
    }

    function testCancelOnlyPayer() public {
        bytes32 id = _createMandate(100 * 10 ** 6, 200 * 10 ** 6, block.timestamp + 1 days, 1, keccak256("s1"));
        vm.prank(other);
        vm.expectRevert(abi.encodeWithSelector(MandatePay.NotPayer.selector, other, payer));
        pay.cancelMandate(id);
    }

    function testReceiptRecordedAndEvent() public {
        bytes32 id = _createMandate(100 * 10 ** 6, 200 * 10 ** 6, block.timestamp + 1 days, 1, keccak256("s1"));
        uint256 amount = 25 * 10 ** 6;

        vm.expectEmit(true, true, true, true, address(pay));
        emit PaymentExecuted(id, payer, payee, address(usdt), amount, block.timestamp);
        bytes32 receiptId = pay.executePayment(id, amount, 0, _signPayment(id, amount, 0, payerPk));

        MandatePay.Receipt memory r = pay.getReceipt(receiptId);
        assertEq(r.amount, amount);
        assertEq(r.timestamp, block.timestamp);
    }

    function testCreateMandateEmitsEvent() public {
        MandatePay.Mandate memory m =
            _mandate(100 * 10 ** 6, 200 * 10 ** 6, block.timestamp + 1 days, 1, keccak256("s1"));
        bytes32 id = pay.mandateIdOf(m);
        vm.expectEmit(true, true, true, true, address(pay));
        emit MandateCreated(id, payer, payee, address(usdt), 100 * 10 ** 6, 200 * 10 ** 6, block.timestamp + 1 days);
        pay.createMandate(m, _signMandate(m, payerPk));
    }

    function testCreateMandateReplayReverts() public {
        MandatePay.Mandate memory m =
            _mandate(100 * 10 ** 6, 200 * 10 ** 6, block.timestamp + 1 days, 1, keccak256("s1"));
        pay.createMandate(m, _signMandate(m, payerPk));
        vm.expectRevert(abi.encodeWithSelector(MandatePay.NonceUsed.selector, bytes32(0), 1));
        pay.createMandate(m, _signMandate(m, payerPk));
    }

    function testMockUSDTFaucetAndTransfer() public {
        address alice = address(0xA11CE5);
        vm.prank(alice);
        usdt.faucet(500 * 10 ** 6);
        assertEq(usdt.balanceOf(alice), 500 * 10 ** 6);
        assertEq(usdt.decimals(), 6);

        vm.prank(alice);
        usdt.transfer(payee, 100 * 10 ** 6);
        assertEq(usdt.balanceOf(payee), 100 * 10 ** 6);

        vm.prank(alice);
        vm.expectRevert(
            abi.encodeWithSelector(MockUSDT.FaucetCapExceeded.selector, 2_000_000 * 10 ** 6, 1_000_000 * 10 ** 6)
        );
        usdt.faucet(2_000_000 * 10 ** 6);
    }

    function testSpentResetsNextDay() public {
        bytes32 id = _createMandate(60 * 10 ** 6, 100 * 10 ** 6, block.timestamp + 3 days, 1, keccak256("s1"));
        pay.executePayment(id, 60 * 10 ** 6, 0, _signPayment(id, 60 * 10 ** 6, 0, payerPk));
        vm.warp(block.timestamp + 1 days);
        // Hari baru: cap harian reset, bayar 60 lagi lolos.
        pay.executePayment(id, 60 * 10 ** 6, 1, _signPayment(id, 60 * 10 ** 6, 1, payerPk));
        assertEq(pay.spentTodayAmount(id), 60 * 10 ** 6);
    }
}
