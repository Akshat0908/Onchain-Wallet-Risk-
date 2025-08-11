const { ethers } = require("hardhat");

async function main() {
  console.log("Deploying Multi-Signature Wallet...");

  // Get signers
  const [deployer, owner1, owner2, owner3] = await ethers.getSigners();
  
  console.log("Deployer address:", deployer.address);
  console.log("Owner 1 address:", owner1.address);
  console.log("Owner 2 address:", owner2.address);
  console.log("Owner 3 address:", owner3.address);

  // Setup initial owners and threshold
  const initialOwners = [owner1.address, owner2.address, owner3.address];
  const threshold = 2; // 2-of-3 multisig

  console.log("Initial owners:", initialOwners);
  console.log("Threshold:", threshold);

  // Deploy the contract
  const MultiSigWallet = await ethers.getContractFactory("MultiSigWallet");
  const multisig = await MultiSigWallet.deploy(initialOwners, threshold);
  await multisig.waitForDeployment();

  const contractAddress = await multisig.getAddress();
  console.log("Multi-Signature Wallet deployed to:", contractAddress);

  // Verify deployment
  const deployedOwners = await multisig.getOwners();
  const deployedThreshold = await multisig.getThreshold();
  
  console.log("Deployed owners:", deployedOwners);
  console.log("Deployed threshold:", deployedThreshold.toString());
  
  console.log("Deployment successful!");
  console.log("Contract address:", contractAddress);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  }); 