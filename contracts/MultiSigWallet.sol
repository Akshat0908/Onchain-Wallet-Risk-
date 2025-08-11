// SPDX-License-Identifier: MIT
pragma solidity ^0.8.10;

/**
 * @title MultiSigWallet
 * @dev A multi-signature wallet that requires M-of-N owner approvals to execute transactions
 * @notice This contract allows a group of owners to propose, confirm, and execute transactions
 *         with a configurable threshold of required confirmations
 */
contract MultiSigWallet {
    // ============ EVENTS ============
    
    /**
     * @dev Emitted when a new transaction proposal is created
     * @param proposalId Unique identifier for the proposal
     * @param proposer Address of the owner who created the proposal
     * @param to Target address for the transaction
     * @param value Amount of ETH to send
     * @param data Calldata for the transaction
     */
    event ProposalCreated(
        uint256 indexed proposalId,
        address indexed proposer,
        address indexed to,
        uint256 value,
        bytes data
    );
    
    /**
     * @dev Emitted when an owner confirms a transaction proposal
     * @param proposalId ID of the confirmed proposal
     * @param confirmer Address of the owner who confirmed
     */
    event ConfirmationAdded(
        uint256 indexed proposalId,
        address indexed confirmer
    );
    
    /**
     * @dev Emitted when a transaction is executed
     * @param proposalId ID of the executed proposal
     * @param executor Address of the owner who executed the transaction
     * @param success Whether the transaction was successful
     */
    event TransactionExecuted(
        uint256 indexed proposalId,
        address indexed executor,
        bool success
    );
    
    // ============ CUSTOM ERRORS ============
    
    error InvalidThreshold();
    error InvalidOwner();
    error DuplicateOwner();
    error NotOwner();
    error ProposalNotFound();
    error ProposalAlreadyExecuted();
    error AlreadyConfirmed();
    error InsufficientConfirmations();
    error ExecutionFailed();
    
    // ============ STRUCTS ============
    
    /**
     * @dev Structure to store proposal details
     */
    struct Proposal {
        address to;           // Target address
        uint256 value;        // ETH amount to send
        bytes data;           // Calldata
        bool executed;        // Execution status
        uint256 confirmations; // Number of confirmations
    }
    
    // ============ STATE VARIABLES ============
    
    /// @dev Array of owner addresses
    address[] public owners;
    
    /// @dev Mapping to check if an address is an owner
    mapping(address => bool) public isOwner;
    
    /// @dev Required number of confirmations to execute a transaction
    uint256 public threshold;
    
    /// @dev Mapping to track confirmations: owner => proposalId => confirmed
    mapping(address => mapping(uint256 => bool)) public confirmations;
    
    /// @dev Mapping to store proposal details
    mapping(uint256 => Proposal) public proposals;
    
    /// @dev Counter for proposal IDs
    uint256 public proposalCount;
    
    // ============ CONSTRUCTOR ============
    
    /**
     * @dev Constructor to initialize the multi-signature wallet
     * @param initialOwners Array of initial owner addresses
     * @param _threshold Required number of confirmations
     * @notice Validates threshold and owner addresses, ensures no duplicates
     */
    constructor(address[] memory initialOwners, uint256 _threshold) {
        // Validate threshold
        if (_threshold == 0 || _threshold > initialOwners.length) {
            revert InvalidThreshold();
        }
        
        threshold = _threshold;
        
        // Add owners and validate
        for (uint256 i = 0; i < initialOwners.length; i++) {
            address owner = initialOwners[i];
            
            // Check for zero address
            if (owner == address(0)) {
                revert InvalidOwner();
            }
            
            // Check for duplicates
            if (isOwner[owner]) {
                revert DuplicateOwner();
            }
            
            isOwner[owner] = true;
            owners.push(owner);
        }
    }
    
    // ============ MODIFIERS ============
    
    /**
     * @dev Modifier to restrict function access to owners only
     */
    modifier onlyOwner() {
        if (!isOwner[msg.sender]) {
            revert NotOwner();
        }
        _;
    }
    
    /**
     * @dev Modifier to check if proposal exists and is not executed
     * @param proposalId ID of the proposal to check
     */
    modifier proposalExists(uint256 proposalId) {
        if (proposalId == 0 || proposalId > proposalCount) {
            revert ProposalNotFound();
        }
        if (proposals[proposalId].executed) {
            revert ProposalAlreadyExecuted();
        }
        _;
    }
    
    // ============ CORE FUNCTIONS ============
    
    /**
     * @dev Propose a new transaction
     * @param to Target address for the transaction
     * @param value Amount of ETH to send
     * @param data Calldata for the transaction
     * @return proposalId ID of the created proposal
     * @notice Only owners can propose transactions, proposer automatically confirms
     */
    function proposeTransaction(
        address to,
        uint256 value,
        bytes calldata data
    ) external onlyOwner returns (uint256 proposalId) {
        proposalId = ++proposalCount;
        
        // Create and store the proposal
        proposals[proposalId] = Proposal({
            to: to,
            value: value,
            data: data,
            executed: false,
            confirmations: 0
        });
        
        // Automatically confirm the proposal by the proposer
        confirmations[msg.sender][proposalId] = true;
        proposals[proposalId].confirmations = 1;
        
        emit ProposalCreated(proposalId, msg.sender, to, value, data);
        emit ConfirmationAdded(proposalId, msg.sender);
        
        return proposalId;
    }
    
    /**
     * @dev Confirm a transaction proposal
     * @param proposalId ID of the proposal to confirm
     * @notice Only owners can confirm, cannot confirm twice
     */
    function confirmTransaction(uint256 proposalId) 
        external 
        onlyOwner 
        proposalExists(proposalId) 
    {
        if (confirmations[msg.sender][proposalId]) {
            revert AlreadyConfirmed();
        }
        
        confirmations[msg.sender][proposalId] = true;
        proposals[proposalId].confirmations++;
        
        emit ConfirmationAdded(proposalId, msg.sender);
    }
    
    /**
     * @dev Execute a confirmed transaction
     * @param proposalId ID of the proposal to execute
     * @notice Only owners can execute, requires threshold confirmations
     */
    function executeTransaction(uint256 proposalId) 
        external 
        onlyOwner 
        proposalExists(proposalId) 
    {
        Proposal storage proposal = proposals[proposalId];
        
        if (proposal.confirmations < threshold) {
            revert InsufficientConfirmations();
        }
        
        // Mark as executed before external call to prevent reentrancy
        proposal.executed = true;
        
        // Execute the transaction
        (bool success, ) = proposal.to.call{value: proposal.value}(proposal.data);
        
        emit TransactionExecuted(proposalId, msg.sender, success);
        
        if (!success) {
            revert ExecutionFailed();
        }
    }
    
    // ============ VIEW FUNCTIONS ============
    
    /**
     * @dev Get all owner addresses
     * @return Array of owner addresses
     */
    function getOwners() external view returns (address[] memory) {
        return owners;
    }
    
    /**
     * @dev Get the required threshold for transaction execution
     * @return Required number of confirmations
     */
    function getThreshold() external view returns (uint256) {
        return threshold;
    }
    
    /**
     * @dev Get proposal details
     * @param proposalId ID of the proposal
     * @return to Target address
     * @return value ETH amount
     * @return data Calldata
     * @return executed Execution status
     * @return confirmationCount Number of confirmations
     */
    function getProposal(uint256 proposalId) 
        external 
        view 
        returns (
            address to,
            uint256 value,
            bytes memory data,
            bool executed,
            uint256 confirmationCount
        )
    {
        if (proposalId == 0 || proposalId > proposalCount) {
            revert ProposalNotFound();
        }
        
        Proposal storage proposal = proposals[proposalId];
        return (
            proposal.to,
            proposal.value,
            proposal.data,
            proposal.executed,
            proposal.confirmations
        );
    }
    
    /**
     * @dev Get confirmation count for a proposal
     * @param proposalId ID of the proposal
     * @return Number of confirmations
     */
    function getConfirmationCount(uint256 proposalId) 
        external 
        view 
        returns (uint256) 
    {
        if (proposalId == 0 || proposalId > proposalCount) {
            revert ProposalNotFound();
        }
        return proposals[proposalId].confirmations;
    }
    
    /**
     * @dev Check if an owner has confirmed a proposal
     * @param proposalId ID of the proposal
     * @param owner Address of the owner to check
     * @return True if confirmed, false otherwise
     */
    function isConfirmed(uint256 proposalId, address owner) 
        external 
        view 
        returns (bool) 
    {
        return confirmations[owner][proposalId];
    }
    
    // ============ RECEIVE FUNCTION ============
    
    /**
     * @dev Allow the contract to receive ETH
     */
    receive() external payable {}
} 