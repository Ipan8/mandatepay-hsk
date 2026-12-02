// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import "../src/MandatePay.sol";
import "../src/MockUSDT.sol";

/// @notice Deploy MandatePay + MockUSDT ke HSK TESTNET (chain 133).
/// @dev Jalankan HANYA kalau deployer sudah punya tHSK (faucet).
///      forge script script/DeployTestnet.s.sol --rpc-url hsk_testnet --broadcast
///      Env: PRIVATE_KEY (tanpa 0x). JANGAN pakai key wallet Ivan — key agent/kosong saja.
///      Output: ../docs/deployed-testnet.json (alamat kedua kontrak).
contract DeployTestnet is Script {
    function run() external {
        uint256 deployerPk = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(deployerPk);
        console.log("Deployer:", deployer);
        console.log("Chain ID:", block.chainid);
        require(block.chainid == 133, "Bukan HSK testnet (133)");

        vm.startBroadcast(deployerPk);
        MockUSDT usdt = new MockUSDT();
        MandatePay pay = new MandatePay();
        vm.stopBroadcast();

        console.log("MockUSDT:", address(usdt));
        console.log("MandatePay:", address(pay));

        string memory json = string.concat(
            "{\n",
            '  "network": "hsk-testnet",\n',
            '  "chainId": 133,\n',
            '  "rpc": "https://testnet.hsk.xyz",\n',
            '  "deployer": "',
            vm.toString(deployer),
            '",\n',
            '  "MockUSDT": "',
            vm.toString(address(usdt)),
            '",\n',
            '  "MandatePay": "',
            vm.toString(address(pay)),
            '"\n',
            "}\n"
        );
        vm.writeFile("../docs/deployed-testnet.json", json);
        console.log("Alamat ditulis ke ../docs/deployed-testnet.json");
    }
}
