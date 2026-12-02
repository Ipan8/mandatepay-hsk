// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import "../src/MandatePay.sol";
import "../src/MockUSDT.sol";

/// @notice Deploy ke HSK MAINNET (chain 177) — SIAPKAN SAJA, JANGAN JALANKAN.
/// @dev BUTUH go-ahead eksplisit Ivan + HSK mainnet + USDT asli.
///      Script ini sengaja revert kalau alamat USDT resmi belum diisi:
///      MockUSDT TIDAK BOLEH deploy ke mainnet.
contract DeployMainnet is Script {
    // USDT resmi di HSK mainnet (chain 177) — TERVERIFIKASI dari explorer 2 Des 2026:
    // - Blockscout https://hsk.blockscout.com/api/v2/tokens?q=USDT: "Tether USD",
    //   symbol USDT, 6 desimal, totalSupply 1.172.855.891.575 (~1,17 miliar USDT),
    //   5.203 holder, 1.099.862 transfer — token USDT dominan di chain (kandidat
    //   lain bernama USDT punya <=13 holder). Source code terverifikasi di Blockscout.
    // - Pool resmi HSKSwap USDT/WETH 0xb92b79ed6b370D5cFee2E14B1D0983C258304C16:
    //   token1() = alamat ini (token0 = WETH) — ini USDT yang dipakai DEX resmi.
    // - Live RPC mainnet: name() "Tether USD", symbol() "USDT", decimals() 6.
    // CAVEAT JUJUR: Tether tidak mencantumkan HSK Chain di halaman supported-networks
    // resminya — token ini hampir pasti representasi USDT hasil bridging, BUKAN
    // issuance native Tether. Untuk keperluan hackathon (settlement USDT di HSK)
    // ini adalah USDT kanonik ekosistem HSK; sebutkan status bridged ini di submission.
    address internal constant USDT_MAINNET =
        0xF1B50eD67A9e2CC94Ad3c477779E2d4cBfFf9029;

    function run() external {
        uint256 deployerPk = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(deployerPk);
        console.log("Deployer:", deployer);
        console.log("Chain ID:", block.chainid);
        require(block.chainid == 177, "Bukan HSK mainnet (177)");
        require(
            USDT_MAINNET != address(0), "Isi dulu alamat USDT resmi HSK mainnet - JANGAN deploy MockUSDT ke mainnet"
        );

        vm.startBroadcast(deployerPk);
        MandatePay pay = new MandatePay();
        vm.stopBroadcast();

        console.log("MandatePay:", address(pay));
        console.log("USDT (resmi):", USDT_MAINNET);

        string memory json = string.concat(
            "{\n",
            '  "network": "hsk-mainnet",\n',
            '  "chainId": 177,\n',
            '  "rpc": "https://mainnet.hsk.xyz",\n',
            '  "deployer": "',
            vm.toString(deployer),
            '",\n',
            '  "USDT": "',
            vm.toString(USDT_MAINNET),
            '",\n',
            '  "MandatePay": "',
            vm.toString(address(pay)),
            '"\n',
            "}\n"
        );
        vm.writeFile("../docs/deployed-mainnet.json", json);
        console.log("Alamat ditulis ke ../docs/deployed-mainnet.json");
    }
}
