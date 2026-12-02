// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title IHSPGateway — stub interface HSP Gateway (HashKey Settlement Platform)
/// @notice Disediakan agar gateway HSP bisa dipasang belakangan kalau akses
///         HSP didapat (dok API resmi JS-rendered + portal login-gated, lihat
///         docs/hsp-research.md). MandatePay JALAN PENUH TANPA gateway ini:
///         mode default adalah fallback on-chain (hspGateway = address(0)).
/// @dev JANGAN blokir build/deploy menunggu gateway — ini hanya titik
///      integrasi masa depan.
interface IHSPGateway {
    /// @notice Verifikasi mandate di sisi gateway (mis. cek merchant / limit HSP).
    function verifyMandate(bytes32 mandateId) external view returns (bool valid);

    /// @notice Settlement via gateway (dipanggil kontrak kalau gateway aktif).
    function settlePayment(bytes32 mandateId, address payer, address payee, address token, uint256 amount)
        external
        returns (bytes32 receiptId);
}
