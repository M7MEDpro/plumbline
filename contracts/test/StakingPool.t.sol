// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {StakingPool} from "../contracts/StakingPool.sol";
import {PlumToken} from "../contracts/PlumToken.sol";
import {MockToken, FeeToken, HookToken} from "./Mocks.sol";

contract StakingPoolTest is Test {
    MockToken token;
    StakingPool pool;

    address owner = makeAddr("owner");
    address ana = makeAddr("ana");
    address ben = makeAddr("ben");

    uint256 constant REWARD = 3_000e18;
    uint256 constant PERIOD = 30 days;

    function setUp() public {
        vm.warp(1_800_000_000);
        token = new MockToken(18);
        pool = new StakingPool(token, token, owner);
        address[3] memory people = [owner, ana, ben];
        for (uint256 i; i < people.length; i++) {
            token.mint(people[i], 1_000_000e18);
            vm.prank(people[i]);
            token.approve(address(pool), type(uint256).max);
        }
    }

    function _fund(uint256 amount, uint256 duration) internal {
        vm.prank(owner);
        pool.fund(amount, duration);
    }

    function _stake(address who, uint256 amount) internal {
        vm.prank(who);
        pool.stake(amount);
    }

    // ------------------------------------------------------------- stake

    function test_StakeMovesTokensAndIsRecorded() public {
        vm.expectEmit(address(pool));
        emit StakingPool.Staked(ana, 100e18);
        _stake(ana, 100e18);
        assertEq(pool.balanceOf(ana), 100e18);
        assertEq(pool.totalStaked(), 100e18);
        assertEq(token.balanceOf(address(pool)), 100e18);
    }

    function test_StakeZeroReverts() public {
        vm.prank(ana);
        vm.expectRevert(StakingPool.ZeroAmount.selector);
        pool.stake(0);
    }

    function test_StakeWithoutApprovalReverts() public {
        vm.startPrank(ana);
        token.approve(address(pool), 0);
        vm.expectRevert();
        pool.stake(1e18);
        vm.stopPrank();
    }

    function test_StakingMoreKeepsWhatWasEarned() public {
        _fund(REWARD, PERIOD);
        _stake(ana, 100e18);
        skip(1 days);
        uint256 before = pool.earned(ana);
        _stake(ana, 900e18);
        assertEq(pool.earned(ana), before);
        assertEq(pool.balanceOf(ana), 1_000e18);
    }

    // ----------------------------------------------------------- unstake

    function test_UnstakePartAndAll() public {
        _stake(ana, 100e18);
        vm.startPrank(ana);
        pool.unstake(40e18);
        assertEq(pool.balanceOf(ana), 60e18);
        pool.unstake(60e18);
        vm.stopPrank();
        assertEq(pool.balanceOf(ana), 0);
        assertEq(pool.totalStaked(), 0);
        assertEq(token.balanceOf(ana), 1_000_000e18);
    }

    function test_UnstakeZeroReverts() public {
        _stake(ana, 1e18);
        vm.prank(ana);
        vm.expectRevert(StakingPool.ZeroAmount.selector);
        pool.unstake(0);
    }

    function test_UnstakeMoreThanStakedReverts() public {
        _stake(ana, 5e18);
        _stake(ben, 5e18);
        vm.prank(ana);
        vm.expectRevert(abi.encodeWithSelector(StakingPool.InsufficientStake.selector, 5e18, 6e18));
        pool.unstake(6e18);
    }

    function test_RewardsStayClaimableAfterUnstakingEverything() public {
        _fund(REWARD, PERIOD);
        _stake(ana, 100e18);
        skip(3 days);
        vm.prank(ana);
        pool.unstake(100e18);
        uint256 owed = pool.earned(ana);
        assertApproxEqAbs(owed, 300e18, 1);
        skip(3 days);
        assertEq(pool.earned(ana), owed);
        vm.prank(ana);
        assertEq(pool.claim(), owed);
    }

    // ------------------------------------------------------------- claim

    function test_RewardsAreLinear() public {
        _fund(REWARD, PERIOD);
        _stake(ana, 100e18);
        for (uint256 day = 1; day <= 30; day++) {
            skip(1 days);
            assertApproxEqAbs(pool.earned(ana), day * 100e18, 1);
        }
    }

    function test_ClaimingDoesNotCompoundOrChangeTheTotal() public {
        _fund(REWARD, PERIOD);
        _stake(ana, 100e18);
        uint256 total;
        for (uint256 i; i < 30; i++) {
            skip(1 days);
            vm.prank(ana);
            total += pool.claim();
            assertEq(pool.balanceOf(ana), 100e18);
        }
        assertApproxEqAbs(total, REWARD, 30);
    }

    function test_SecondClaimInTheSameSecondReverts() public {
        _fund(REWARD, PERIOD);
        _stake(ana, 100e18);
        skip(1 days);
        vm.startPrank(ana);
        pool.claim();
        vm.expectRevert(StakingPool.NothingToClaim.selector);
        pool.claim();
        vm.stopPrank();
    }

    function test_ClaimWithoutStakeReverts() public {
        _fund(REWARD, PERIOD);
        _stake(ben, 1e18);
        skip(1 days);
        vm.prank(ana);
        vm.expectRevert(StakingPool.NothingToClaim.selector);
        pool.claim();
    }

    // ------------------------------------------------------------ shares

    function test_TwoStakersSplitByShare() public {
        _fund(REWARD, PERIOD);
        _stake(ana, 100e18);
        _stake(ben, 300e18);
        skip(4 days);
        assertApproxEqAbs(pool.earned(ana), 100e18, 1);
        assertApproxEqAbs(pool.earned(ben), 300e18, 1);
    }

    function test_LateJoinerEarnsOnlyFromJoining() public {
        _fund(REWARD, PERIOD);
        _stake(ana, 100e18);
        skip(10 days);
        _stake(ben, 100e18);
        assertEq(pool.earned(ben), 0);
        skip(10 days);
        assertApproxEqAbs(pool.earned(ana), 1_500e18, 2);
        assertApproxEqAbs(pool.earned(ben), 500e18, 2);
    }

    function test_NothingIsEarnedAfterTheEnd() public {
        _fund(REWARD, PERIOD);
        _stake(ana, 100e18);
        skip(PERIOD);
        uint256 atEnd = pool.earned(ana);
        skip(365 days);
        assertEq(pool.earned(ana), atEnd);
        assertApproxEqAbs(atEnd, REWARD, 1);
    }

    // ----------------------------------------------------------- funding

    function test_OnlyOwnerFunds() public {
        vm.prank(ana);
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, ana));
        pool.fund(REWARD, PERIOD);
    }

    function test_FundingRejectsBadInput() public {
        vm.startPrank(owner);
        vm.expectRevert(StakingPool.ZeroAmount.selector);
        pool.fund(0, PERIOD);
        vm.expectRevert(StakingPool.InvalidDuration.selector);
        pool.fund(REWARD, 1 days - 1);
        vm.expectRevert(StakingPool.InvalidDuration.selector);
        pool.fund(REWARD, 730 days + 1);
        vm.stopPrank();
    }

    function test_FundingAgainAddsWhatIsLeft() public {
        _fund(REWARD, PERIOD);
        _stake(ana, 100e18);
        skip(15 days);
        _fund(REWARD, PERIOD);
        assertApproxEqAbs(pool.earned(ana), 1_500e18, 1);
        skip(PERIOD);
        assertApproxEqAbs(pool.earned(ana), 2 * REWARD, 2);
    }

    function test_OwnerCannotSlowARunningPeriod() public {
        _fund(REWARD, PERIOD);
        _stake(ana, 100e18);
        skip(1 days);
        vm.prank(owner);
        vm.expectPartialRevert(StakingPool.RateWouldDrop.selector);
        pool.fund(1e18, 730 days);
    }

    function test_IdleTimeGoesIntoTheNextFunding() public {
        _fund(REWARD, PERIOD);
        skip(10 days);
        _stake(ana, 100e18);
        skip(20 days);
        assertApproxEqAbs(pool.earned(ana), 2_000e18, 1);
        _fund(0, 10 days);
        skip(10 days);
        assertApproxEqAbs(pool.earned(ana), REWARD, 2);
    }

    // --------------------------------------------------- unusual tokens

    function test_FeeTokenIsCreditedByWhatArrived() public {
        FeeToken fee = new FeeToken();
        StakingPool feePool = new StakingPool(fee, fee, owner);
        fee.mint(ana, 100e18);
        vm.startPrank(ana);
        fee.approve(address(feePool), 100e18);
        feePool.stake(100e18);
        assertEq(feePool.balanceOf(ana), 99e18);
        feePool.unstake(99e18);
        vm.stopPrank();
        assertEq(fee.balanceOf(address(feePool)), 0);
    }

    function test_SixDecimalRewardsKeepTheirPrecision() public {
        MockToken usd = new MockToken(6);
        StakingPool usdPool = new StakingPool(token, usd, owner);
        usd.mint(owner, 100e6);
        vm.startPrank(owner);
        usd.approve(address(usdPool), 100e6);
        usdPool.fund(100e6, 365 days);
        vm.stopPrank();
        vm.startPrank(ana);
        token.approve(address(usdPool), 1_000_000e18);
        usdPool.stake(1_000_000e18);
        vm.stopPrank();
        skip(365 days);
        assertApproxEqAbs(usdPool.earned(ana), 100e6, 1);
    }

    function test_ReentrantClaimReverts() public {
        HookToken hook = new HookToken();
        StakingPool hookPool = new StakingPool(token, hook, owner);
        hook.mint(owner, REWARD);
        vm.startPrank(owner);
        hook.approve(address(hookPool), REWARD);
        hookPool.fund(REWARD, PERIOD);
        vm.stopPrank();
        vm.startPrank(ana);
        token.approve(address(hookPool), 100e18);
        hookPool.stake(100e18);
        skip(1 days);
        hook.arm(hookPool, abi.encodeCall(StakingPool.claim, ()));
        vm.expectRevert(ReentrancyGuard.ReentrancyGuardReentrantCall.selector);
        hookPool.claim();
        vm.stopPrank();
    }

    function test_ConstructorRejectsZeroAddress() public {
        vm.expectRevert(StakingPool.ZeroAddress.selector);
        new StakingPool(MockToken(address(0)), token, owner);
    }

    // -------------------------------------------------------------- fuzz

    function testFuzz_StakeThenUnstakeReturnsEverything(uint256 amount, uint32 wait) public {
        amount = bound(amount, 1, 1_000_000e18);
        _fund(REWARD, PERIOD);
        _stake(ana, amount);
        skip(wait);
        vm.prank(ana);
        pool.unstake(amount);
        assertEq(token.balanceOf(ana), 1_000_000e18);
    }

    function testFuzz_NeverPaysMoreThanWasFunded(uint256 a, uint256 b, uint256 t1, uint256 t2) public {
        a = bound(a, 1, 1_000_000e18);
        b = bound(b, 1, 1_000_000e18);
        t1 = bound(t1, 0, PERIOD);
        t2 = bound(t2, 0, 2 * PERIOD);
        _fund(REWARD, PERIOD);
        _stake(ana, a);
        skip(t1);
        _stake(ben, b);
        skip(t2);
        assertLe(pool.earned(ana) + pool.earned(ben), REWARD);
    }

    // ------------------------------------------------------------- faucet

    function test_FaucetWaitsADay() public {
        PlumToken plum = new PlumToken(owner, 1e18);
        vm.startPrank(ana);
        plum.faucet();
        assertEq(plum.balanceOf(ana), 1_000e18);
        vm.expectRevert(abi.encodeWithSelector(PlumToken.FaucetNotReady.selector, block.timestamp + 1 days));
        plum.faucet();
        skip(1 days);
        plum.faucet();
        vm.stopPrank();
        assertEq(plum.balanceOf(ana), 2_000e18);
    }
}
