// Multi-Signature Wallet Frontend Application
class MultiSigWalletApp {
    constructor() {
        this.provider = null;
        this.signer = null;
        this.contract = null;
        this.contractAddress = null;
        this.connectedAccount = null;
        this.isOwner = false;
        
        this.initializeEventListeners();
    }

    initializeEventListeners() {
        // Connect wallet
        document.getElementById('connectBtn').addEventListener('click', () => this.connectWallet());
        
        // Transaction operations
        document.getElementById('proposeBtn').addEventListener('click', () => this.proposeTransaction());
        document.getElementById('confirmBtn').addEventListener('click', () => this.confirmTransaction());
        document.getElementById('executeBtn').addEventListener('click', () => this.executeTransaction());
        
        // View operations
        document.getElementById('viewBtn').addEventListener('click', () => this.viewProposal());
        document.getElementById('refreshBtn').addEventListener('click', () => this.refreshProposals());
    }

    async connectWallet() {
        try {
            this.showStatus('Connecting to wallet...', 'info');
            
            // Check if ethers is available
            if (typeof ethers === 'undefined') {
                this.showStatus('Ethers.js library is loading, please wait...', 'info');
                // Wait for ethers to load
                let attempts = 0;
                while (typeof ethers === 'undefined' && attempts < 10) {
                    await new Promise(resolve => setTimeout(resolve, 500));
                    attempts++;
                }
                if (typeof ethers === 'undefined') {
                    this.showStatus('Failed to load Ethers.js library. Please refresh the page.', 'error');
                    return;
                }
            }
            
            // Debug: Log MetaMask detection
            console.log('Checking for MetaMask...');
            console.log('window.ethereum:', typeof window.ethereum);
            console.log('window.ethereum object:', window.ethereum);
            console.log('ethers version:', ethers.version);
            
            // Wait a bit for MetaMask to initialize
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            // Check if MetaMask is installed
            if (typeof window.ethereum === 'undefined') {
                console.error('MetaMask not detected');
                this.showStatus('MetaMask is not installed. Please install MetaMask to use this application.', 'error');
                return;
            }
            
            // Additional check for MetaMask specifically
            if (!window.ethereum.isMetaMask) {
                console.warn('Ethereum provider found but not MetaMask');
                this.showStatus('Please use MetaMask wallet to connect.', 'error');
                return;
            }

            // Request account access
            const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
            this.connectedAccount = accounts[0];
            
            // Create provider and signer
            this.provider = new ethers.BrowserProvider(window.ethereum);
            this.signer = await this.provider.getSigner();
            
            // Update UI
            document.getElementById('connectedAccount').textContent = this.connectedAccount;
            document.getElementById('connectSection').classList.add('hidden');
            document.getElementById('mainInterface').classList.remove('hidden');
            
            this.showStatus('Wallet connected successfully!', 'success');
            
            // Load wallet information
            await this.loadWalletInfo();
            
        } catch (error) {
            console.error('Error connecting wallet:', error);
            this.showStatus('Failed to connect wallet: ' + error.message, 'error');
        }
    }

    async loadWalletInfo() {
        try {
            console.log('Loading wallet info...');
            
            // Contract address from deployment
            this.contractAddress = '0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512';
            console.log('Contract address:', this.contractAddress);
            
            document.getElementById('contractAddress').textContent = this.contractAddress;
            
            // Contract ABI (complete)
            const contractABI = [
                "function getOwners() external view returns (address[] memory)",
                "function getThreshold() external view returns (uint256)",
                "function isOwner(address owner) external view returns (bool)",
                "function proposeTransaction(address to, uint256 value, bytes calldata data) external returns (uint256)",
                "function confirmTransaction(uint256 proposalId) external",
                "function executeTransaction(uint256 proposalId) external",
                "function getProposal(uint256 proposalId) external view returns (address to, uint256 value, bytes memory data, bool executed, uint256 confirmationCount)",
                "function getConfirmationCount(uint256 proposalId) external view returns (uint256)",
                "function isConfirmed(uint256 proposalId, address owner) external view returns (bool)",
                "function proposalCount() external view returns (uint256)",
                "event ProposalCreated(uint256 indexed proposalId, address indexed proposer, address indexed to, uint256 value, bytes data)",
                "event ConfirmationAdded(uint256 indexed proposalId, address indexed confirmer)",
                "event TransactionExecuted(uint256 indexed proposalId, address indexed executor, bool success)"
            ];
            
            console.log('Creating contract instance...');
            this.contract = new ethers.Contract(this.contractAddress, contractABI, this.signer);
            console.log('Contract instance created:', this.contract);
            
            // Test contract connection
            console.log('Testing contract connection...');
            try {
                const code = await this.provider.getCode(this.contractAddress);
                console.log('Contract code length:', code.length);
                if (code === '0x') {
                    throw new Error('No contract code found at address');
                }
            } catch (error) {
                console.error('Contract code check failed:', error);
                throw error;
            }
            
            // Load wallet details
            await this.loadWalletDetails();
            
        } catch (error) {
            console.error('Error loading wallet info:', error);
            this.showStatus('Failed to load wallet information. Make sure the contract is deployed.', 'error');
        }
    }

    async loadWalletDetails() {
        try {
            console.log('Loading wallet details...');
            console.log('Contract address:', this.contractAddress);
            console.log('Contract object:', this.contract);
            
            // Get threshold
            console.log('Calling getThreshold()...');
            const threshold = await this.contract.getThreshold();
            console.log('Threshold result:', threshold);
            document.getElementById('threshold').textContent = threshold.toString();
            
            // Get owners
            console.log('Calling getOwners()...');
            const owners = await this.contract.getOwners();
            console.log('Owners result:', owners);
            document.getElementById('totalOwners').textContent = owners.length.toString();
            
            // Display owners
            const ownersList = document.getElementById('ownersList');
            ownersList.innerHTML = '';
            owners.forEach(owner => {
                const ownerTag = document.createElement('span');
                ownerTag.className = 'owner-tag';
                ownerTag.textContent = owner;
                if (owner.toLowerCase() === this.connectedAccount.toLowerCase()) {
                    ownerTag.style.background = '#27ae60';
                }
                ownersList.appendChild(ownerTag);
            });
            
            // Check if connected account is owner
            console.log('Checking if connected account is owner...');
            this.isOwner = await this.contract.isOwner(this.connectedAccount);
            console.log('Is owner result:', this.isOwner);
            
            // Refresh proposals
            await this.refreshProposals();
            
            console.log('Wallet details loaded successfully!');
            
        } catch (error) {
            console.error('Error loading wallet details:', error);
            console.error('Error details:', {
                message: error.message,
                code: error.code,
                stack: error.stack
            });
            this.showStatus('Failed to load wallet details: ' + error.message, 'error');
        }
    }

    async proposeTransaction() {
        try {
            const recipientAddress = document.getElementById('recipientAddress').value.trim();
            const ethAmount = document.getElementById('ethAmount').value;
            const transactionData = document.getElementById('transactionData').value.trim();
            
            if (!recipientAddress) {
                this.showStatus('Please enter a recipient address.', 'error');
                return;
            }
            
            if (!ethers.isAddress(recipientAddress)) {
                this.showStatus('Please enter a valid Ethereum address.', 'error');
                return;
            }
            
            const value = ethers.parseEther(ethAmount || '0');
            const data = transactionData || '0x';
            
            this.showStatus('Proposing transaction...', 'info');
            
            const tx = await this.contract.proposeTransaction(recipientAddress, value, data);
            await tx.wait();
            
            this.showStatus('Transaction proposed successfully!', 'success');
            
            // Clear form
            document.getElementById('recipientAddress').value = '';
            document.getElementById('ethAmount').value = '';
            document.getElementById('transactionData').value = '';
            
            // Refresh proposals
            await this.refreshProposals();
            
        } catch (error) {
            console.error('Error proposing transaction:', error);
            this.showStatus('Failed to propose transaction: ' + error.message, 'error');
        }
    }

    async confirmTransaction() {
        try {
            const proposalId = document.getElementById('confirmProposalId').value;
            
            if (!proposalId) {
                this.showStatus('Please enter a proposal ID.', 'error');
                return;
            }
            
            this.showStatus('Confirming transaction...', 'info');
            
            const tx = await this.contract.confirmTransaction(proposalId);
            await tx.wait();
            
            this.showStatus('Transaction confirmed successfully!', 'success');
            
            // Clear form
            document.getElementById('confirmProposalId').value = '';
            
            // Refresh proposals
            await this.refreshProposals();
            
        } catch (error) {
            console.error('Error confirming transaction:', error);
            this.showStatus('Failed to confirm transaction: ' + error.message, 'error');
        }
    }

    async executeTransaction() {
        try {
            const proposalId = document.getElementById('executeProposalId').value;
            
            if (!proposalId) {
                this.showStatus('Please enter a proposal ID.', 'error');
                return;
            }
            
            this.showStatus('Executing transaction...', 'info');
            
            const tx = await this.contract.executeTransaction(proposalId);
            await tx.wait();
            
            this.showStatus('Transaction executed successfully!', 'success');
            
            // Clear form
            document.getElementById('executeProposalId').value = '';
            
            // Refresh proposals
            await this.refreshProposals();
            
        } catch (error) {
            console.error('Error executing transaction:', error);
            this.showStatus('Failed to execute transaction: ' + error.message, 'error');
        }
    }

    async viewProposal() {
        try {
            const proposalId = document.getElementById('viewProposalId').value;
            
            if (!proposalId) {
                this.showStatus('Please enter a proposal ID.', 'error');
                return;
            }
            
            const proposal = await this.contract.getProposal(proposalId);
            const confirmationCount = await this.contract.getConfirmationCount(proposalId);
            const isConfirmed = await this.contract.isConfirmed(proposalId, this.connectedAccount);
            
            const proposalHtml = this.createProposalCard(proposalId, proposal, confirmationCount, isConfirmed);
            
            const proposalsList = document.getElementById('proposalsList');
            proposalsList.innerHTML = proposalHtml;
            
        } catch (error) {
            console.error('Error viewing proposal:', error);
            this.showStatus('Failed to view proposal: ' + error.message, 'error');
        }
    }

    async refreshProposals() {
        try {
            const proposalCount = await this.contract.proposalCount();
            const proposalsList = document.getElementById('proposalsList');
            proposalsList.innerHTML = '';
            
            if (proposalCount.toNumber() === 0) {
                proposalsList.innerHTML = '<p>No proposals found.</p>';
                return;
            }
            
            // Show last 5 proposals
            const startId = Math.max(1, proposalCount.toNumber() - 4);
            const endId = proposalCount.toNumber();
            
            for (let i = endId; i >= startId; i--) {
                try {
                    const proposal = await this.contract.getProposal(i);
                    const confirmationCount = await this.contract.getConfirmationCount(i);
                    const isConfirmed = await this.contract.isConfirmed(i, this.connectedAccount);
                    
                    const proposalHtml = this.createProposalCard(i, proposal, confirmationCount, isConfirmed);
                    proposalsList.innerHTML += proposalHtml;
                } catch (error) {
                    console.error(`Error loading proposal ${i}:`, error);
                }
            }
            
        } catch (error) {
            console.error('Error refreshing proposals:', error);
            this.showStatus('Failed to refresh proposals: ' + error.message, 'error');
        }
    }

    createProposalCard(proposalId, proposal, confirmationCount, isConfirmed) {
        const [to, value, data, executed, _] = proposal;
        const threshold = document.getElementById('threshold').textContent;
        const ethValue = ethers.formatEther(value);
        
        const status = executed ? 'Executed' : 
                      confirmationCount >= threshold ? 'Ready to Execute' : 
                      'Pending Confirmations';
        
        const statusColor = executed ? '#27ae60' : 
                           confirmationCount >= threshold ? '#f39c12' : '#3498db';
        
        return `
            <div class="proposal-card">
                <h3>Proposal #${proposalId} - ${status}</h3>
                <div class="proposal-details">
                    <div class="detail-item">
                        <strong>Recipient:</strong><br>
                        ${to}
                    </div>
                    <div class="detail-item">
                        <strong>ETH Amount:</strong><br>
                        ${ethValue} ETH
                    </div>
                    <div class="detail-item">
                        <strong>Confirmations:</strong><br>
                        ${confirmationCount}/${threshold}
                    </div>
                    <div class="detail-item">
                        <strong>Status:</strong><br>
                        <span style="color: ${statusColor}; font-weight: bold;">${status}</span>
                    </div>
                </div>
                <div style="margin-top: 15px;">
                    ${!executed && !isConfirmed ? 
                        `<button onclick="app.confirmSpecificProposal(${proposalId})" class="btn btn-success">Confirm</button>` : ''}
                    ${!executed && confirmationCount >= threshold ? 
                        `<button onclick="app.executeSpecificProposal(${proposalId})" class="btn btn-warning">Execute</button>` : ''}
                    ${isConfirmed ? '<span style="color: #27ae60; font-weight: bold;">✓ Confirmed by you</span>' : ''}
                </div>
            </div>
        `;
    }

    async confirmSpecificProposal(proposalId) {
        try {
            this.showStatus('Confirming transaction...', 'info');
            
            const tx = await this.contract.confirmTransaction(proposalId);
            await tx.wait();
            
            this.showStatus('Transaction confirmed successfully!', 'success');
            await this.refreshProposals();
            
        } catch (error) {
            console.error('Error confirming transaction:', error);
            this.showStatus('Failed to confirm transaction: ' + error.message, 'error');
        }
    }

    async executeSpecificProposal(proposalId) {
        try {
            this.showStatus('Executing transaction...', 'info');
            
            const tx = await this.contract.executeTransaction(proposalId);
            await tx.wait();
            
            this.showStatus('Transaction executed successfully!', 'success');
            await this.refreshProposals();
            
        } catch (error) {
            console.error('Error executing transaction:', error);
            this.showStatus('Failed to execute transaction: ' + error.message, 'error');
        }
    }

    showStatus(message, type) {
        const statusContainer = document.getElementById('statusContainer');
        const statusDiv = document.createElement('div');
        statusDiv.className = `status ${type}`;
        statusDiv.textContent = message;
        
        statusContainer.appendChild(statusDiv);
        
        // Remove status after 5 seconds
        setTimeout(() => {
            if (statusDiv.parentNode) {
                statusDiv.parentNode.removeChild(statusDiv);
            }
        }, 5000);
    }
}

// Initialize the application when the page loads
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new MultiSigWalletApp();
    
    // Auto-check MetaMask on page load
    setTimeout(() => {
        if (typeof window.ethereum !== 'undefined' && window.ethereum.isMetaMask) {
            console.log('MetaMask detected on page load');
            // Optionally auto-connect
            // app.connectWallet();
        } else {
            console.log('MetaMask not detected on page load');
        }
    }, 2000);
});

// Handle MetaMask account changes
if (typeof window.ethereum !== 'undefined') {
    window.ethereum.on('accountsChanged', (accounts) => {
        if (accounts.length === 0) {
            // User disconnected
            location.reload();
        } else {
            // User switched accounts
            location.reload();
        }
    });
} 