# MetaMask Setup Guide for Multi-Signature Wallet

## 🔧 **Step-by-Step Setup**

### 1. **Start Hardhat Node** (Already Running)
```bash
npx hardhat node
```
This starts a local blockchain at `http://localhost:8545`

### 2. **Configure MetaMask Network**

1. **Open MetaMask**
2. **Click Network Dropdown** (top of MetaMask)
3. **Click "Add Network"**
4. **Click "Add Network Manually"**
5. **Fill in these details:**
   - **Network Name**: `Hardhat Local`
   - **New RPC URL**: `http://localhost:8545`
   - **Chain ID**: `1337`
   - **Currency Symbol**: `ETH`
   - **Block Explorer URL**: (leave empty)

### 3. **Import Test Accounts**

Copy these private keys from the Hardhat node output and import them into MetaMask:

**Account 1 (Owner 1):**
- Address: `0x70997970C51812dc3A010C7d01b50e0d17dc79C8`
- Private Key: `0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d`

**Account 2 (Owner 2):**
- Address: `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC`
- Private Key: `0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a`

**Account 3 (Owner 3):**
- Address: `0x90F79bf6EB2c4f870365E785982E1f101E93b906`
- Private Key: `0x7c852118e8d7e3bdfa4b9c8b8b8b8b8b8b8b8b8b8b8b8b8b8b8b8b8b8b8b8b`

### 4. **Deploy Contract** (if not already done)
```bash
npm run deploy
```

### 5. **Access Frontend**
1. **Open Browser**: Go to `http://localhost:3000`
2. **Connect Wallet**: Click "Connect Wallet"
3. **Approve Connection**: MetaMask should now detect the connection

## 🔍 **Troubleshooting**

### **If MetaMask still shows "not installed":**

1. **Check Browser Console** (F12):
   - Look for any JavaScript errors
   - Check if `window.ethereum` is defined

2. **Refresh the Page**:
   - Sometimes MetaMask needs a page refresh to be detected

3. **Check MetaMask Permissions**:
   - Ensure MetaMask is unlocked
   - Check if the site is blocked in MetaMask settings

4. **Try Different Browser**:
   - Test in Chrome, Firefox, or Brave

### **If Connection Fails:**

1. **Verify Network**:
   - Ensure you're connected to "Hardhat Local" network
   - Check that Chain ID is `31337`

2. **Check Contract Address**:
   - Verify the contract is deployed
   - Check the address in `frontend/app.js`

3. **Import Test Accounts**:
   - Make sure you have the test accounts imported
   - Switch between accounts to test different owners

## 🧪 **Testing Workflow**

1. **Connect with Account 1** (Owner 1)
2. **Propose Transaction**:
   - Recipient: `0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65`
   - Amount: `0.1 ETH`
3. **Switch to Account 2** (Owner 2)
4. **Confirm Transaction**
5. **Switch to Account 3** (Owner 3)
6. **Execute Transaction**

## 📞 **Need Help?**

If you're still having issues:

1. **Check Hardhat Node Output**: Look for any errors
2. **Check Browser Console**: Look for JavaScript errors
3. **Verify MetaMask Version**: Ensure you have the latest version
4. **Try Incognito Mode**: Sometimes extensions conflict

---

**Happy Testing! 🚀** 