// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Ownable, Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title StakingPool
/// @notice Stake one ERC-20 and earn another (or the same one) evenly over time, without compounding.
/// @dev The owner funds an amount over a duration. It is released second by second and split by share of the
/// pool, so the contract never owes more than it was given. The owner has no function that takes tokens out.
/// Rebasing tokens are not supported.
contract StakingPool is Ownable2Step, ReentrancyGuard {
    using SafeERC20 for IERC20;

    /// @dev Rates and per-token totals are scaled by this, so tokens with few decimals keep their precision.
    uint256 public constant PRECISION = 1e36;
    uint256 public constant MIN_DURATION = 1 days;
    uint256 public constant MAX_DURATION = 730 days;

    IERC20 public immutable stakingToken;
    IERC20 public immutable rewardToken;

    uint256 public totalStaked;
    mapping(address account => uint256) public balanceOf;

    /// @notice Reward tokens released per second, scaled by PRECISION.
    uint256 public rewardRate;
    uint256 public periodFinish;
    uint256 public lastUpdate;
    uint256 public rewardPerTokenStored;
    /// @notice Rewards released while nobody was staked, scaled by PRECISION. They go into the next funding.
    uint256 public idleRewards;

    mapping(address account => uint256) public rewardPerTokenPaid;
    mapping(address account => uint256) public rewards;

    event Staked(address indexed account, uint256 amount);
    event Unstaked(address indexed account, uint256 amount);
    event Claimed(address indexed account, uint256 amount);
    event Funded(uint256 amount, uint256 duration, uint256 rewardRate, uint256 periodFinish);

    error ZeroAmount();
    error ZeroAddress();
    error InsufficientStake(uint256 staked, uint256 requested);
    error NothingToClaim();
    error InvalidDuration();
    error RateWouldDrop(uint256 current, uint256 proposed);

    constructor(IERC20 stakingToken_, IERC20 rewardToken_, address owner_) Ownable(owner_) {
        if (address(stakingToken_) == address(0) || address(rewardToken_) == address(0)) revert ZeroAddress();
        stakingToken = stakingToken_;
        rewardToken = rewardToken_;
    }

    // ---------------------------------------------------------------- views

    /// @notice The last second that earns: now, or the end of the period once it has passed.
    function lastTimeRewardApplicable() public view returns (uint256) {
        return block.timestamp < periodFinish ? block.timestamp : periodFinish;
    }

    /// @notice Rewards one staked unit has earned since the pool opened, scaled by PRECISION.
    function rewardPerToken() public view returns (uint256) {
        if (totalStaked == 0) return rewardPerTokenStored;
        return rewardPerTokenStored + (lastTimeRewardApplicable() - lastUpdate) * rewardRate / totalStaked;
    }

    /// @notice Rewards `account` could claim right now.
    function earned(address account) public view returns (uint256) {
        return rewards[account] + balanceOf[account] * (rewardPerToken() - rewardPerTokenPaid[account]) / PRECISION;
    }

    // -------------------------------------------------------------- stakers

    /// @notice Add to your stake. Approve the pool for `amount` first.
    function stake(uint256 amount) external nonReentrant {
        if (amount == 0) revert ZeroAmount();
        _update(msg.sender);

        uint256 received = _pull(stakingToken, amount);
        totalStaked += received;
        balanceOf[msg.sender] += received;
        emit Staked(msg.sender, received);
    }

    /// @notice Take back some or all of your stake. Rewards already earned stay claimable.
    function unstake(uint256 amount) external nonReentrant {
        if (amount == 0) revert ZeroAmount();
        uint256 staked = balanceOf[msg.sender];
        if (amount > staked) revert InsufficientStake(staked, amount);
        _update(msg.sender);

        balanceOf[msg.sender] = staked - amount;
        totalStaked -= amount;
        emit Unstaked(msg.sender, amount);
        stakingToken.safeTransfer(msg.sender, amount);
    }

    /// @notice Collect everything you have earned so far.
    function claim() external nonReentrant returns (uint256 amount) {
        _update(msg.sender);
        amount = rewards[msg.sender];
        if (amount == 0) revert NothingToClaim();

        rewards[msg.sender] = 0;
        emit Claimed(msg.sender, amount);
        rewardToken.safeTransfer(msg.sender, amount);
    }

    // ---------------------------------------------------------------- owner

    /// @notice Release `amount`, plus anything not yet released, evenly over `duration` seconds from now.
    /// @dev While a period is running the new rate can't be lower than the current one, so rewards that
    /// stakers were already counting on can't be stretched thin. `amount` may be zero to release idle rewards.
    function fund(uint256 amount, uint256 duration) external onlyOwner nonReentrant {
        if (duration < MIN_DURATION || duration > MAX_DURATION) revert InvalidDuration();
        _update(address(0));

        uint256 received = amount == 0 ? 0 : _pull(rewardToken, amount);
        uint256 toRelease = received * PRECISION + idleRewards;
        bool running = block.timestamp < periodFinish;
        if (running) toRelease += (periodFinish - block.timestamp) * rewardRate;
        if (toRelease == 0) revert ZeroAmount();

        uint256 newRate = toRelease / duration;
        if (running && newRate < rewardRate) revert RateWouldDrop(rewardRate, newRate);

        idleRewards = 0;
        rewardRate = newRate;
        lastUpdate = block.timestamp;
        periodFinish = block.timestamp + duration;
        emit Funded(received, duration, newRate, periodFinish);
    }

    // ------------------------------------------------------------- internal

    /// @dev Brings the pool, and `account` if given, up to the current second.
    function _update(address account) private {
        uint256 applicable = lastTimeRewardApplicable();
        if (totalStaked == 0) {
            idleRewards += (applicable - lastUpdate) * rewardRate;
        } else {
            rewardPerTokenStored = rewardPerToken();
        }
        lastUpdate = applicable;

        if (account != address(0)) {
            rewards[account] = earned(account);
            rewardPerTokenPaid[account] = rewardPerTokenStored;
        }
    }

    /// @dev Returns what actually arrived, which is less than `amount` for tokens that take a fee.
    function _pull(IERC20 token, uint256 amount) private returns (uint256) {
        uint256 before = token.balanceOf(address(this));
        token.safeTransferFrom(msg.sender, address(this), amount);
        return token.balanceOf(address(this)) - before;
    }
}
