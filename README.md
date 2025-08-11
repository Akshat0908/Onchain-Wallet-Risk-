# Simplified Multi-Signature Wallet

A gas-optimized multi-signature wallet smart contract that requires M-of-N owner approvals to execute transactions. Built for the OnchAIn Island Hackathon pre-selection task.

## Features

- **M-of-N Signature Logic**: Configurable threshold for transaction execution
- **Gas Optimized**: Efficient storage and operations using mappings
- **Comprehensive Security**: Custom errors, reentrancy protection, input validation
- **Full Test Coverage**: Extensive test suite covering all scenarios
- **ERC-2771 Ready**: Can be integrated with meta-transaction systems

## Core Requirements Implemented

### ✅ Constructor
- Validates threshold (must be > 0 and ≤ number of owners)
- Prevents zero addresses and duplicate owners
- Stores immutable owner list and threshold

### ✅ Transaction Proposal
- `proposeTransaction(address to, uint256 value, bytes calldata data)`
- Only owners can propose
- Auto-confirms proposer's vote
- Emits `ProposalCreated` event

### ✅ Transaction Confirmation
- `confirmTransaction(uint256 proposalId)`
- Prevents duplicate confirmations
- Tracks confirmations efficiently
- Emits `ConfirmationAdded` event

### ✅ Transaction Execution
- `executeTransaction(uint256 proposalId)`
- Requires threshold confirmations
- Executes via low-level call
- Reentrancy protection
- Emits `TransactionExecuted` event

### ✅ View Functions
- `getOwners()` - Returns all owner addresses
- `getThreshold()` - Returns required confirmations
- `getProposal(uint256 proposalId)` - Returns proposal details
- `getConfirmationCount(uint256 proposalId)` - Returns confirmation count
- `isConfirmed(uint256 proposalId, address owner)` - Checks confirmation status

## Installation & Setup

```bash
# Install dependencies
npm install

# Compile contracts
npm run compile

# Run tests
npm test

# Run tests with gas reporting
npm run test:gas

# Deploy to local network
npm run deploy

# Start frontend (requires contract deployment)
npm run frontend

# Start development environment (Hardhat node + frontend)
npm run dev
```

## Frontend Interface

A modern web interface is included for easy interaction with the Multi-Signature Wallet:

### Features
- 🔐 **Wallet Connection**: Connect with MetaMask
- 📝 **Transaction Proposals**: Create new proposals
- ✅ **Transaction Confirmations**: Confirm pending proposals  
- 🚀 **Transaction Execution**: Execute confirmed transactions
- 📋 **Proposal Management**: View and manage all proposals
- 🎨 **Modern UI**: Clean, responsive design

### Quick Start
```bash
# Start development environment
npm run dev

# Open browser to http://localhost:3000
# Connect MetaMask to localhost:8545
```

See `frontend/README.md` for detailed frontend documentation.

## Usage Examples

### Deployment

```javascript
const [owner1, owner2, owner3] = await ethers.getSigners();
const initialOwners = [owner1.address, owner2.address, owner3.address];
const threshold = 2; // 2-of-3 multisig

const MultiSigWallet = await ethers.getContractFactory("MultiSigWallet");
const multisig = await MultiSigWallet.deploy(initialOwners, threshold);
```

### Propose a Transaction

```javascript
// Propose sending 1 ETH to recipient
const value = ethers.parseEther("1");
const data = "0x"; // No calldata for simple ETH transfer

const tx = await multisig.connect(owner1).proposeTransaction(
  recipient.address, 
  value, 
  data
);
const receipt = await tx.wait();

// Get proposal ID from event
const event = receipt.logs[0];
const proposalId = event.args.proposalId;
```

### Confirm a Transaction

```javascript
// Owner 2 confirms the proposal
await multisig.connect(owner2).confirmTransaction(proposalId);

// Check confirmation count
const confirmations = await multisig.getConfirmationCount(proposalId);
console.log(`Confirmations: ${confirmations}`);
```

### Execute a Transaction

```javascript
// Execute the transaction (requires threshold confirmations)
await multisig.connect(owner3).executeTransaction(proposalId);

// Check execution status
const proposal = await multisig.getProposal(proposalId);
console.log(`Executed: ${proposal.executed}`);
```

### Contract Interaction

```javascript
// Propose calling a contract function
const testContract = await TestContract.deploy();
const data = testContract.interface.encodeFunctionData("setValue", [42]);

await multisig.connect(owner1).proposeTransaction(
  await testContract.getAddress(),
  0, // No ETH value
  data
);
```

## Gas Optimization Strategies

### 1. Efficient Storage Layout
- **Mappings over Arrays**: Uses `mapping(address => bool) isOwner` instead of iterating through owner arrays
- **Packed Structs**: Proposal struct optimized for storage efficiency
- **Incremental IDs**: Simple counter for proposal IDs (no complex hashing)

### 2. Optimized Operations
- **Single Storage Read**: `isOwner[msg.sender]` check instead of array iteration
- **Direct Confirmation Tracking**: `mapping(address => mapping(uint256 => bool)) confirmations`
- **Minimal State Changes**: Only update necessary fields during operations

### 3. Compiler Optimizations
- **Solidity Optimizer**: Enabled with 200 runs for optimal bytecode
- **Custom Errors**: More gas-efficient than require statements with strings
- **Function Visibility**: Proper visibility modifiers to reduce bytecode size

### Gas Usage Comparison
```
Propose Transaction: ~85,000 gas
Confirm Transaction: ~45,000 gas  
Execute Transaction: ~35,000 gas (varies with calldata)
```

## Security Considerations

### 1. Access Control
- **Owner-Only Functions**: All critical functions restricted to owners
- **Zero Address Validation**: Prevents invalid owner addresses
- **Duplicate Prevention**: Ensures unique owner list

### 2. Reentrancy Protection
- **State Changes First**: Mark proposal as executed before external call
- **Checks-Effects-Interactions**: Follows CEI pattern
- **Low-Level Call Safety**: Proper handling of external contract calls

### 3. Input Validation
- **Threshold Validation**: Ensures valid M-of-N configuration
- **Proposal Existence**: Validates proposal IDs before operations
- **Confirmation Checks**: Prevents duplicate confirmations

### 4. Error Handling
- **Custom Errors**: Gas-efficient error reporting
- **Clear Error Messages**: Descriptive error conditions
- **Graceful Failures**: Proper revert handling for failed executions

## Testing

The test suite covers:

### ✅ Core Functionality
- Constructor validation
- Transaction proposal workflow
- Confirmation logic
- Execution with sufficient confirmations

### ✅ Edge Cases
- Invalid thresholds and owners
- Duplicate confirmations
- Non-existent proposals
- Already executed proposals

### ✅ Security Scenarios
- Non-owner access attempts
- Zero address handling
- Insufficient confirmations
- Failed transaction execution

### ✅ Gas Optimization
- Gas usage monitoring
- Efficient operation verification
- Storage optimization validation

Run tests with:
```bash
npm test
```

## Bonus Features (Conceptual)

### Owner Management
```solidity
// Add new owner (requires M-of-N approval)
function addOwner(address newOwner) external onlyOwner {
    // Implementation would require proposal/confirmation workflow
}

// Remove owner (requires M-of-N approval)  
function removeOwner(address ownerToRemove) external onlyOwner {
    // Implementation would require proposal/confirmation workflow
}
```

### AI Risk Assessment Integration
```solidity
// AI Oracle integration for risk scoring
mapping(uint256 => uint8) public aiRiskScores;

function submitTransactionRiskScore(uint256 proposalId, uint8 riskScore) 
    external 
    onlyAIOracle 
{
    aiRiskScores[proposalId] = riskScore;
    emit RiskScoreUpdated(proposalId, riskScore);
}
```

## Contract Addresses

- **MultiSigWallet**: Main contract implementing M-of-N logic
- **TestContract**: Simple test contract for interaction testing

## License

MIT License - see LICENSE file for details

## Contributing

This project was created for the OnchAIn Island Hackathon. For questions or improvements, please refer to the hackathon guidelines.

---

**Built with ❤️ for the OnchAIn Island Hackathon** 