// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {MilestoneEscrow} from "../src/MilestoneEscrow.sol";

contract MilestoneEscrowTest is Test {
    MilestoneEscrow internal escrow;
    address internal client;
    address internal contractor;
    address internal arbiter;

    uint256 internal constant M1 = 1 ether;
    uint256 internal constant M2 = 2 ether;
    uint256 internal constant TOTAL = 3 ether;

    function setUp() public {
        escrow = new MilestoneEscrow();
        client = makeAddr("client");
        contractor = makeAddr("contractor");
        arbiter = makeAddr("arbiter");
        vm.deal(client, 100 ether);
        vm.deal(address(this), 100 ether);
    }

    function _create() internal returns (uint256 id) {
        uint256[] memory amounts = new uint256[](2);
        amounts[0] = M1;
        amounts[1] = M2;
        vm.prank(client);
        id = escrow.createDeal(contractor, arbiter, amounts);
    }

    function _fund(uint256 id) internal {
        vm.prank(client);
        escrow.fundDeal{value: TOTAL}(id);
    }

    function testCreateDeal() public {
        uint256 id = _create();
        assertEq(id, 1);
        assertEq(escrow.dealCount(), 1);

        MilestoneEscrow.Deal memory d = escrow.getDeal(id);
        assertEq(d.client, client);
        assertEq(d.contractor, contractor);
        assertEq(d.arbiter, arbiter);
        assertEq(d.totalAmount, TOTAL);
        assertEq(d.releasedAmount, 0);
        assertEq(d.milestoneCount, 2);
        assertFalse(d.funded);
        assertEq(uint8(d.status), uint8(MilestoneEscrow.Status.Active));
    }

    function testCreateRejectsSelfParty() public {
        uint256[] memory a = new uint256[](1);
        a[0] = 1 ether;
        vm.prank(client);
        vm.expectRevert(MilestoneEscrow.InvalidParty.selector);
        escrow.createDeal(client, arbiter, a);
    }

    function testCreateRejectsEmptyMilestones() public {
        uint256[] memory a = new uint256[](0);
        vm.prank(client);
        vm.expectRevert(MilestoneEscrow.InvalidMilestones.selector);
        escrow.createDeal(contractor, arbiter, a);
    }

    function testFundRequiresExactAmount() public {
        uint256 id = _create();
        vm.prank(client);
        vm.expectRevert(MilestoneEscrow.IncorrectFunding.selector);
        escrow.fundDeal{value: TOTAL - 1}(id);
    }

    function testOnlyClientCanFund() public {
        uint256 id = _create();
        vm.prank(contractor);
        vm.expectRevert(MilestoneEscrow.NotAuthorized.selector);
        escrow.fundDeal{value: TOTAL}(id);
    }

    function testCannotFundTwice() public {
        uint256 id = _create();
        _fund(id);
        vm.prank(client);
        vm.expectRevert(MilestoneEscrow.AlreadyFunded.selector);
        escrow.fundDeal{value: TOTAL}(id);
    }

    function testApproveRequiresFunding() public {
        uint256 id = _create();
        vm.prank(client);
        vm.expectRevert(MilestoneEscrow.NotFunded.selector);
        escrow.approveMilestone(id, 0);
    }

    function testOnlyClientOrArbiterApprove() public {
        uint256 id = _create();
        _fund(id);
        vm.prank(contractor);
        vm.expectRevert(MilestoneEscrow.NotAuthorized.selector);
        escrow.approveMilestone(id, 0);
    }

    function testSequentialReleaseAndCompletion() public {
        uint256 id = _create();
        _fund(id);

        uint256 beforeBal = contractor.balance;

        vm.prank(client);
        escrow.approveMilestone(id, 0);
        assertEq(contractor.balance, beforeBal + M1);

        vm.prank(arbiter);
        escrow.approveMilestone(id, 1);
        assertEq(contractor.balance, beforeBal + TOTAL);

        MilestoneEscrow.Deal memory d = escrow.getDeal(id);
        assertEq(d.releasedAmount, TOTAL);
        assertEq(uint8(d.status), uint8(MilestoneEscrow.Status.Completed));
    }

    function testCannotApproveOutOfOrder() public {
        uint256 id = _create();
        _fund(id);
        vm.prank(client);
        vm.expectRevert(MilestoneEscrow.MilestoneOutOfOrder.selector);
        escrow.approveMilestone(id, 1);
    }

    function testCannotDoubleRelease() public {
        uint256 id = _create();
        _fund(id);
        vm.prank(client);
        escrow.approveMilestone(id, 0);
        vm.prank(client);
        vm.expectRevert(MilestoneEscrow.MilestoneAlreadyReleased.selector);
        escrow.approveMilestone(id, 0);
    }

    function testDisputeAndRefundRemaining() public {
        uint256 id = _create();
        _fund(id);
        vm.prank(client);
        escrow.approveMilestone(id, 0); // M1 released

        vm.prank(client);
        escrow.dispute(id);

        uint256 clientBefore = client.balance;
        vm.prank(arbiter);
        escrow.refund(id);
        assertEq(client.balance, clientBefore + M2);

        MilestoneEscrow.Deal memory d = escrow.getDeal(id);
        assertEq(uint8(d.status), uint8(MilestoneEscrow.Status.Refunded));
    }

    function testRefundRequiresDispute() public {
        uint256 id = _create();
        _fund(id);
        vm.prank(arbiter);
        vm.expectRevert(MilestoneEscrow.RefundNotAllowed.selector);
        escrow.refund(id);
    }

    function testOnlyArbiterRefunds() public {
        uint256 id = _create();
        _fund(id);
        vm.prank(client);
        escrow.dispute(id);
        vm.prank(client);
        vm.expectRevert(MilestoneEscrow.NotAuthorized.selector);
        escrow.refund(id);
    }

    function testDisputeRequiresFunding() public {
        uint256 id = _create();
        vm.prank(client);
        vm.expectRevert(MilestoneEscrow.NotFunded.selector);
        escrow.dispute(id);
    }

    function testFuzzTotal(uint96 a, uint96 b) public {
        vm.assume(a > 0 && b > 0);
        uint256[] memory amounts = new uint256[](2);
        amounts[0] = a;
        amounts[1] = b;
        vm.prank(client);
        uint256 id = escrow.createDeal(contractor, arbiter, amounts);
        assertEq(escrow.getDeal(id).totalAmount, uint256(a) + uint256(b));
    }
}
