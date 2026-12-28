// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {StakingPool} from "../contracts/StakingPool.sol";

contract MockToken is ERC20 {
    uint8 private immutable _places;

    constructor(uint8 places) ERC20("Mock", "MOCK") {
        _places = places;
    }

    function decimals() public view override returns (uint8) {
        return _places;
    }

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
}

/// Burns 1% of every transfer.
contract FeeToken is ERC20("Fee", "FEE") {
    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }

    function _update(address from, address to, uint256 value) internal override {
        if (from != address(0) && to != address(0)) {
            uint256 fee = value / 100;
            super._update(from, address(0), fee);
            value -= fee;
        }
        super._update(from, to, value);
    }
}

/// Calls back into the pool while a payout is on its way.
contract HookToken is ERC20("Hook", "HOOK") {
    StakingPool public pool;
    bytes public attack;

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }

    function arm(StakingPool pool_, bytes calldata attack_) external {
        pool = pool_;
        attack = attack_;
    }

    function _update(address from, address to, uint256 value) internal override {
        super._update(from, to, value);
        if (address(pool) != address(0) && from == address(pool)) {
            (bool ok, bytes memory reason) = address(pool).call(attack);
            if (!ok) {
                assembly {
                    revert(add(reason, 32), mload(reason))
                }
            }
        }
    }
}
