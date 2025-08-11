const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("MultiSigWallet", function () {
  let MultiSigWallet;
  let multisig;
  let owner1, owner2, owner3, nonOwner, recipient;
  let initialOwners;
  let threshold;

  beforeEach(async function () {
    // Get signers
    [owner1, owner2, owner3, nonOwner, recipient] = await ethers.getSigners();
    
    // Setup initial owners and threshold
    initialOwners = [owner1.address, owner2.address, owner3.address];
    threshold = 2; // 2-of-3 multisig
    
    // Deploy contract
    MultiSigWallet = await ethers.getContractFactory("MultiSigWallet");
    multisig = await MultiSigWallet.deploy(initialOwners, threshold);
    await multisig.waitForDeployment();
  });

  describe("Constructor", function () {
    it("Should set correct owners and threshold", async function () {
      const owners = await multisig.getOwners();
      const contractThreshold = await multisig.getThreshold();
      
      expect(owners).to.deep.equal(initialOwners);
      expect(contractThreshold).to.equal(threshold);
      
      // Check isOwner mapping
      expect(await multisig.isOwner(owner1.address)).to.be.true;
      expect(await multisig.isOwner(owner2.address)).to.be.true;
      expect(await multisig.isOwner(owner3.address)).to.be.true;
      expect(await multisig.isOwner(nonOwner.address)).to.be.false;
    });

    it("Should revert with zero threshold", async function () {
      await expect(
        MultiSigWallet.deploy(initialOwners, 0)
      ).to.be.revertedWithCustomError(multisig, "InvalidThreshold");
    });

    it("Should revert with threshold greater than owners", async function () {
      await expect(
        MultiSigWallet.deploy(initialOwners, 4)
      ).to.be.revertedWithCustomError(multisig, "InvalidThreshold");
    });

    it("Should revert with zero address owner", async function () {
      const ownersWithZero = [owner1.address, ethers.ZeroAddress, owner3.address];
      await expect(
        MultiSigWallet.deploy(ownersWithZero, 2)
      ).to.be.revertedWithCustomError(multisig, "InvalidOwner");
    });

    it("Should revert with duplicate owners", async function () {
      const duplicateOwners = [owner1.address, owner1.address, owner3.address];
      await expect(
        MultiSigWallet.deploy(duplicateOwners, 2)
      ).to.be.revertedWithCustomError(multisig, "DuplicateOwner");
    });
  });

  describe("Propose Transaction", function () {
    it("Should allow owner to propose transaction", async function () {
      const value = ethers.parseEther("1");
      const data = "0x";
      
      const proposalCountBefore = await multisig.proposalCount();
      const expectedProposalId = proposalCountBefore + 1n;
      
      await expect(multisig.connect(owner1).proposeTransaction(recipient.address, value, data))
        .to.emit(multisig, "ProposalCreated")
        .withArgs(expectedProposalId, owner1.address, recipient.address, value, data);
      
      const proposal = await multisig.getProposal(expectedProposalId);
      expect(proposal.to).to.equal(recipient.address);
      expect(proposal.value).to.equal(value);
      expect(proposal.data).to.equal(data);
      expect(proposal.executed).to.be.false;
      expect(proposal.confirmationCount).to.equal(1);
      
      // Check that proposer automatically confirmed
      expect(await multisig.isConfirmed(1, owner1.address)).to.be.true;
    });

    it("Should revert when non-owner proposes", async function () {
      await expect(
        multisig.connect(nonOwner).proposeTransaction(recipient.address, 0, "0x")
      ).to.be.revertedWithCustomError(multisig, "NotOwner");
    });

    it("Should increment proposal count correctly", async function () {
      await multisig.connect(owner1).proposeTransaction(recipient.address, 0, "0x");
      await multisig.connect(owner2).proposeTransaction(recipient.address, 0, "0x");
      await multisig.connect(owner3).proposeTransaction(recipient.address, 0, "0x");
      
      expect(await multisig.proposalCount()).to.equal(3);
    });
  });

  describe("Confirm Transaction", function () {
    beforeEach(async function () {
      await multisig.connect(owner1).proposeTransaction(recipient.address, 0, "0x");
    });

    it("Should allow owner to confirm transaction", async function () {
      await expect(multisig.connect(owner2).confirmTransaction(1))
        .to.emit(multisig, "ConfirmationAdded")
        .withArgs(1, owner2.address);
      
      expect(await multisig.getConfirmationCount(1)).to.equal(2);
      expect(await multisig.isConfirmed(1, owner2.address)).to.be.true;
    });

    it("Should revert when non-owner confirms", async function () {
      await expect(
        multisig.connect(nonOwner).confirmTransaction(1)
      ).to.be.revertedWithCustomError(multisig, "NotOwner");
    });

    it("Should revert when confirming non-existent proposal", async function () {
      await expect(
        multisig.connect(owner2).confirmTransaction(999)
      ).to.be.revertedWithCustomError(multisig, "ProposalNotFound");
    });

    it("Should revert when confirming already confirmed proposal", async function () {
      await multisig.connect(owner2).confirmTransaction(1);
      await expect(
        multisig.connect(owner2).confirmTransaction(1)
      ).to.be.revertedWithCustomError(multisig, "AlreadyConfirmed");
    });

    it("Should revert when confirming executed proposal", async function () {
      // Confirm to reach threshold
      await multisig.connect(owner2).confirmTransaction(1);
      
      // Execute the proposal
      await multisig.connect(owner1).executeTransaction(1);
      
      // Try to confirm executed proposal
      await expect(
        multisig.connect(owner3).confirmTransaction(1)
      ).to.be.revertedWithCustomError(multisig, "ProposalAlreadyExecuted");
    });
  });

  describe("Execute Transaction", function () {
    beforeEach(async function () {
      await multisig.connect(owner1).proposeTransaction(recipient.address, 0, "0x");
    });

    it("Should execute transaction with sufficient confirmations", async function () {
      // Confirm to reach threshold
      await multisig.connect(owner2).confirmTransaction(1);
      
      await expect(multisig.connect(owner1).executeTransaction(1))
        .to.emit(multisig, "TransactionExecuted")
        .withArgs(1, owner1.address, true);
      
      const proposal = await multisig.getProposal(1);
      expect(proposal.executed).to.be.true;
    });

    it("Should revert when executing without sufficient confirmations", async function () {
      await expect(
        multisig.connect(owner1).executeTransaction(1)
      ).to.be.revertedWithCustomError(multisig, "InsufficientConfirmations");
    });

    it("Should revert when non-owner executes", async function () {
      await multisig.connect(owner2).confirmTransaction(1);
      
      await expect(
        multisig.connect(nonOwner).executeTransaction(1)
      ).to.be.revertedWithCustomError(multisig, "NotOwner");
    });

    it("Should revert when executing non-existent proposal", async function () {
      await expect(
        multisig.connect(owner1).executeTransaction(999)
      ).to.be.revertedWithCustomError(multisig, "ProposalNotFound");
    });

    it("Should revert when executing already executed proposal", async function () {
      await multisig.connect(owner2).confirmTransaction(1);
      await multisig.connect(owner1).executeTransaction(1);
      
      await expect(
        multisig.connect(owner3).executeTransaction(1)
      ).to.be.revertedWithCustomError(multisig, "ProposalAlreadyExecuted");
    });
  });

  describe("ETH Transfer", function () {
    beforeEach(async function () {
      // Send ETH to the multisig wallet
      await owner1.sendTransaction({
        to: await multisig.getAddress(),
        value: ethers.parseEther("10")
      });
    });

    it("Should execute ETH transfer successfully", async function () {
      const transferAmount = ethers.parseEther("1");
      const recipientBalanceBefore = await ethers.provider.getBalance(recipient.address);
      
      // Propose ETH transfer
      await multisig.connect(owner1).proposeTransaction(recipient.address, transferAmount, "0x");
      
      // Confirm
      await multisig.connect(owner2).confirmTransaction(1);
      
      // Execute
      await multisig.connect(owner3).executeTransaction(1);
      
      const recipientBalanceAfter = await ethers.provider.getBalance(recipient.address);
      expect(recipientBalanceAfter - recipientBalanceBefore).to.equal(transferAmount);
    });

    it("Should revert when trying to transfer more ETH than available", async function () {
      const transferAmount = ethers.parseEther("15"); // More than available
      
      await multisig.connect(owner1).proposeTransaction(recipient.address, transferAmount, "0x");
      await multisig.connect(owner2).confirmTransaction(1);
      
      await expect(
        multisig.connect(owner3).executeTransaction(1)
      ).to.be.revertedWithCustomError(multisig, "ExecutionFailed");
    });
  });

  describe("Contract Interaction", function () {
    let TestContract;
    let testContract;
    
    beforeEach(async function () {
      // Deploy a test contract
      TestContract = await ethers.getContractFactory("TestContract");
      testContract = await TestContract.deploy();
      await testContract.waitForDeployment();
    });

    it("Should execute contract function call", async function () {
      const data = testContract.interface.encodeFunctionData("setValue", [42]);
      
      await multisig.connect(owner1).proposeTransaction(await testContract.getAddress(), 0, data);
      await multisig.connect(owner2).confirmTransaction(1);
      await multisig.connect(owner3).executeTransaction(1);
      
      expect(await testContract.value()).to.equal(42);
    });
  });

  describe("View Functions", function () {
    beforeEach(async function () {
      await multisig.connect(owner1).proposeTransaction(recipient.address, 0, "0x");
    });

    it("Should return correct proposal details", async function () {
      // First create a proposal to get a valid proposal ID
      const proposalCountBefore = await multisig.proposalCount();
      const expectedProposalId = proposalCountBefore + 1n;
      await multisig.connect(owner1).proposeTransaction(recipient.address, 0, "0x");
      
      const proposal = await multisig.getProposal(expectedProposalId);
      expect(proposal.to).to.equal(recipient.address);
      expect(proposal.value).to.equal(0);
      expect(proposal.data).to.equal("0x");
      expect(proposal.executed).to.be.false;
      expect(proposal.confirmationCount).to.equal(1);
    });

    it("Should return correct confirmation count", async function () {
      expect(await multisig.getConfirmationCount(1)).to.equal(1);
      
      await multisig.connect(owner2).confirmTransaction(1);
      expect(await multisig.getConfirmationCount(1)).to.equal(2);
    });

    it("Should return correct confirmation status", async function () {
      expect(await multisig.isConfirmed(1, owner1.address)).to.be.true;
      expect(await multisig.isConfirmed(1, owner2.address)).to.be.false;
      
      await multisig.connect(owner2).confirmTransaction(1);
      expect(await multisig.isConfirmed(1, owner2.address)).to.be.true;
    });

    it("Should revert for non-existent proposal", async function () {
      await expect(multisig.getProposal(999))
        .to.be.revertedWithCustomError(multisig, "ProposalNotFound");
      
      await expect(multisig.getConfirmationCount(999))
        .to.be.revertedWithCustomError(multisig, "ProposalNotFound");
    });
  });

  describe("Gas Optimization", function () {
    it("Should use efficient gas for multiple operations", async function () {
      // Test gas usage for typical workflow
      const tx1 = await multisig.connect(owner1).proposeTransaction(recipient.address, 0, "0x");
      const receipt1 = await tx1.wait();
      
      const tx2 = await multisig.connect(owner2).confirmTransaction(1);
      const receipt2 = await tx2.wait();
      
      const tx3 = await multisig.connect(owner3).executeTransaction(1);
      const receipt3 = await tx3.wait();
      
      // Log gas usage for analysis
      console.log("Propose gas used:", receipt1.gasUsed.toString());
      console.log("Confirm gas used:", receipt2.gasUsed.toString());
      console.log("Execute gas used:", receipt3.gasUsed.toString());
      
      // Verify operations completed successfully
      const proposal = await multisig.getProposal(1);
      expect(proposal.executed).to.be.true;
    });
  });

  describe("Edge Cases", function () {
    it("Should handle multiple proposals correctly", async function () {
      await multisig.connect(owner1).proposeTransaction(recipient.address, 0, "0x");
      await multisig.connect(owner2).proposeTransaction(recipient.address, 0, "0x");
      await multisig.connect(owner3).proposeTransaction(recipient.address, 0, "0x");
      
      expect(await multisig.proposalCount()).to.equal(3);
      
      // Each proposal should be independent
      expect(await multisig.getConfirmationCount(1)).to.equal(1);
      expect(await multisig.getConfirmationCount(2)).to.equal(1);
      expect(await multisig.getConfirmationCount(3)).to.equal(1);
    });

    it("Should handle same owner confirming multiple proposals", async function () {
      await multisig.connect(owner1).proposeTransaction(recipient.address, 0, "0x");
      await multisig.connect(owner2).proposeTransaction(recipient.address, 0, "0x");
      
      await multisig.connect(owner3).confirmTransaction(1);
      await multisig.connect(owner3).confirmTransaction(2);
      
      expect(await multisig.getConfirmationCount(1)).to.equal(2);
      expect(await multisig.getConfirmationCount(2)).to.equal(2);
    });
  });
});

// Test contract for contract interaction tests
describe("TestContract", function () {
  let TestContract;
  let testContract;
  
  beforeEach(async function () {
    TestContract = await ethers.getContractFactory("TestContract");
    testContract = await TestContract.deploy();
    await testContract.waitForDeployment();
  });
  
  it("Should allow setting and getting value", async function () {
    await testContract.setValue(123);
    expect(await testContract.value()).to.equal(123);
  });
}); 