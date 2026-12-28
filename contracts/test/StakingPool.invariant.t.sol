// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {StakingPool} from "../contracts/StakingPool.sol";
import {MockToken} from "./Mocks.sol";

/// Does random things to one pool, as five stakers and the owner.
contract Handler is Test {
    StakingPool public pool;
    MockToken public token;
    address public owner;
    address[] public people;

    constructor(StakingPool pool_, MockToken token_, address owner_) {
        (pool, token, owner) = (pool_, token_, owner_);
        for (uint256 i; i < 5; i++) {
            address who = address(uint160(0x1000 + i));
            people.push(who);
            token.mint(who, 1_000_000e18);
            vm.prank(who);
            token.approve(address(pool), type(uint256).max);
        }
    }

    function count() external view returns (uint256) {
        return people.length;
    }

    function stake(uint256 who, uint256 amount) external {
        address account = people[who % people.length];
        uint256 held = token.balanceOf(account);
        if (held == 0) return;
        vm.prank(account);
        pool.stake(bound(amount, 1, held));
    }

    function unstake(uint256 who, uint256 amount) external {
        address account = people[who % people.length];
        uint256 staked = pool.balanceOf(account);
        if (staked == 0) return;
        vm.prank(account);
        pool.unstake(bound(amount, 1, staked));
    }

    function claim(uint256 who) external {
        address account = people[who % people.length];
        if (pool.earned(account) == 0) return;
        vm.prank(account);
        pool.claim();
    }

    function fund(uint256 amount) external {
        amount = bound(amount, 1e18, 100_000e18);
        if (token.balanceOf(owner) < amount) return;
        uint256 left = pool.periodFinish() > block.timestamp ? pool.periodFinish() - block.timestamp : 0;
        vm.prank(owner);
        pool.fund(amount, left > 1 days ? left : 1 days);
    }

    function wait(uint256 time) external {
        skip(bound(time, 1, 20 days));
    }
}

contract StakingPoolInvariantTest is Test {
    MockToken token;
    StakingPool pool;
    Handler handler;

    function setUp() public {
        vm.warp(1_800_000_000);
        address owner = makeAddr("owner");
        token = new MockToken(18);
        pool = new StakingPool(token, token, owner);
        token.mint(owner, 10_000_000e18);
        vm.prank(owner);
        token.approve(address(pool), type(uint256).max);
        handler = new Handler(pool, token, owner);
        targetContract(address(handler));
    }

    /// Everyone could leave and claim in the same second and the pool would have enough.
    function invariant_PoolHoldsEveryStakeAndReward() public view {
        uint256 owed = pool.totalStaked();
        for (uint256 i; i < handler.count(); i++) {
            owed += pool.earned(handler.people(i));
        }
        assertGe(token.balanceOf(address(pool)), owed);
    }

    function invariant_StakesAddUp() public view {
        uint256 sum;
        for (uint256 i; i < handler.count(); i++) {
            sum += pool.balanceOf(handler.people(i));
        }
        assertEq(sum, pool.totalStaked());
    }
}
