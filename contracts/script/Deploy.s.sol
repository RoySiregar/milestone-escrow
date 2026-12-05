// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {MilestoneEscrow} from "../src/MilestoneEscrow.sol";

/// @notice Deploy MilestoneEscrow.
/// Usage:
///   forge script script/Deploy.s.sol:Deploy \
///     --rpc-url base_sepolia \
///     --broadcast
/// (PRIVATE_KEY loaded from env; see .env.example)
contract Deploy is Script {
    function run() external returns (MilestoneEscrow escrow) {
        uint256 pk = vm.envUint("PRIVATE_KEY");
        vm.startBroadcast(pk);
        escrow = new MilestoneEscrow();
        vm.stopBroadcast();
        console.log("MilestoneEscrow deployed at:", address(escrow));
    }
}
