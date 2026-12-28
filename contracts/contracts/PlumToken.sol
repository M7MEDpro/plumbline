// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @title PlumToken
/// @notice Test token for the demo. Anyone can take some from the faucet once a day. It has no value.
contract PlumToken is ERC20 {
    uint256 public constant FAUCET_AMOUNT = 1_000e18;
    uint256 public constant FAUCET_WAIT = 1 days;

    mapping(address account => uint256) public nextFaucetAt;

    error FaucetNotReady(uint256 availableAt);

    constructor(address treasury, uint256 supply) ERC20("Plum", "PLUM") {
        _mint(treasury, supply);
    }

    function faucet() external {
        uint256 availableAt = nextFaucetAt[msg.sender];
        if (block.timestamp < availableAt) revert FaucetNotReady(availableAt);
        nextFaucetAt[msg.sender] = block.timestamp + FAUCET_WAIT;
        _mint(msg.sender, FAUCET_AMOUNT);
    }
}
