// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title MilestoneEscrow
/// @notice A client funds a deal upfront; funds are released to the contractor
///         per milestone (in order), approved by the client OR the arbiter.
///         A funded deal can be disputed and the remaining funds refunded by
///         the arbiter.
/// @dev Self-contained (no external dependencies). UNAUDITED — testnet demo only.
contract MilestoneEscrow {
    uint256 public constant MAX_MILESTONES = 32;

    enum Status {
        Active,
        Completed,
        Disputed,
        Refunded
    }

    struct Milestone {
        uint256 amount;
        bool released;
    }

    struct Deal {
        address client;
        address contractor;
        address arbiter;
        uint256 totalAmount;
        uint256 releasedAmount;
        uint256 milestoneCount;
        bool funded;
        Status status;
    }

    uint256 public dealCount;

    mapping(uint256 => Deal) private _deals;
    mapping(uint256 => mapping(uint256 => Milestone)) private _milestones;

    // --- Reentrancy guard (manual, no dependency) ---
    uint256 private _locked = 1;
    modifier nonReentrant() {
        if (_locked != 1) revert Reentrant();
        _locked = 2;
        _;
        _locked = 1;
    }

    // --- Errors ---
    error InvalidParty();
    error InvalidMilestones();
    error DealNotFound();
    error NotActive();
    error NotAuthorized();
    error IncorrectFunding();
    error AlreadyFunded();
    error NotFunded();
    error MilestoneOutOfOrder();
    error MilestoneAlreadyReleased();
    error RefundNotAllowed();
    error NothingToRefund();
    error TransferFailed();
    error Reentrant();

    // --- Events ---
    event DealCreated(
        uint256 indexed dealId,
        address indexed client,
        address indexed contractor,
        address arbiter,
        uint256 totalAmount
    );
    event Funded(uint256 indexed dealId, address indexed from, uint256 amount);
    event MilestoneReleased(
        uint256 indexed dealId,
        uint256 indexed index,
        address indexed contractor,
        uint256 amount
    );
    event Disputed(uint256 indexed dealId, address indexed by);
    event Refunded(uint256 indexed dealId, address indexed client, uint256 amount);
    event DealCompleted(uint256 indexed dealId, uint256 releasedAmount);

    /// @notice Create a deal with an ordered list of milestone amounts.
    function createDeal(address contractor, address arbiter, uint256[] calldata amounts)
        external
        returns (uint256 dealId)
    {
        if (contractor == address(0) || arbiter == address(0)) revert InvalidParty();
        if (contractor == msg.sender || arbiter == msg.sender) revert InvalidParty();
        if (contractor == arbiter) revert InvalidParty();

        uint256 n = amounts.length;
        if (n == 0 || n > MAX_MILESTONES) revert InvalidMilestones();

        uint256 total;
        for (uint256 i; i < n; ++i) {
            if (amounts[i] == 0) revert InvalidMilestones();
            total += amounts[i];
        }

        dealId = ++dealCount;
        Deal storage d = _deals[dealId];
        d.client = msg.sender;
        d.contractor = contractor;
        d.arbiter = arbiter;
        d.totalAmount = total;
        d.milestoneCount = n;
        d.status = Status.Active;

        for (uint256 i; i < n; ++i) {
            _milestones[dealId][i] = Milestone({amount: amounts[i], released: false});
        }

        emit DealCreated(dealId, msg.sender, contractor, arbiter, total);
    }

    /// @notice Fund the deal with the exact total amount (once).
    function fundDeal(uint256 dealId) external payable nonReentrant {
        Deal storage d = _deals[dealId];
        if (d.client == address(0)) revert DealNotFound();
        if (d.status != Status.Active) revert NotActive();
        if (d.funded) revert AlreadyFunded();
        if (msg.sender != d.client) revert NotAuthorized();
        if (msg.value != d.totalAmount) revert IncorrectFunding();

        d.funded = true;
        emit Funded(dealId, msg.sender, msg.value);
    }

    /// @notice Release a milestone to the contractor. Milestones must be released in order.
    function approveMilestone(uint256 dealId, uint256 index) external nonReentrant {
        Deal storage d = _deals[dealId];
        if (d.client == address(0)) revert DealNotFound();
        if (d.status != Status.Active) revert NotActive();
        if (!d.funded) revert NotFunded();
        if (msg.sender != d.client && msg.sender != d.arbiter) revert NotAuthorized();
        if (index >= d.milestoneCount) revert MilestoneOutOfOrder();

        // Enforce sequential release.
        for (uint256 i; i < index; ++i) {
            if (!_milestones[dealId][i].released) revert MilestoneOutOfOrder();
        }

        Milestone storage m = _milestones[dealId][index];
        if (m.released) revert MilestoneAlreadyReleased();

        // Effects before interaction (CEI).
        m.released = true;
        d.releasedAmount += m.amount;

        emit MilestoneReleased(dealId, index, d.contractor, m.amount);

        (bool ok, ) = payable(d.contractor).call{value: m.amount}("");
        if (!ok) revert TransferFailed();

        if (d.releasedAmount == d.totalAmount) {
            d.status = Status.Completed;
            emit DealCompleted(dealId, d.releasedAmount);
        }
    }

    /// @notice Mark a funded deal as disputed (client or contractor).
    function dispute(uint256 dealId) external {
        Deal storage d = _deals[dealId];
        if (d.client == address(0)) revert DealNotFound();
        if (d.status != Status.Active) revert NotActive();
        if (!d.funded) revert NotFunded();
        if (msg.sender != d.client && msg.sender != d.contractor) revert NotAuthorized();

        d.status = Status.Disputed;
        emit Disputed(dealId, msg.sender);
    }

    /// @notice Refund the remaining (unreleased) funds to the client. Arbiter only.
    function refund(uint256 dealId) external nonReentrant {
        Deal storage d = _deals[dealId];
        if (d.client == address(0)) revert DealNotFound();
        if (d.status != Status.Disputed) revert RefundNotAllowed();
        if (msg.sender != d.arbiter) revert NotAuthorized();

        uint256 remaining = d.totalAmount - d.releasedAmount;
        if (remaining == 0) revert NothingToRefund();

        d.releasedAmount = d.totalAmount;
        d.status = Status.Refunded;

        emit Refunded(dealId, d.client, remaining);

        (bool ok, ) = payable(d.client).call{value: remaining}("");
        if (!ok) revert TransferFailed();
    }

    // --- Views ---
    function getDeal(uint256 dealId) external view returns (Deal memory) {
        if (_deals[dealId].client == address(0)) revert DealNotFound();
        return _deals[dealId];
    }

    function getMilestone(uint256 dealId, uint256 index)
        external
        view
        returns (Milestone memory)
    {
        Deal storage d = _deals[dealId];
        if (d.client == address(0)) revert DealNotFound();
        if (index >= d.milestoneCount) revert MilestoneOutOfOrder();
        return _milestones[dealId][index];
    }
}
