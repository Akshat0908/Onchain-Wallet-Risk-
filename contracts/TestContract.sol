// SPDX-License-Identifier: MIT
pragma solidity ^0.8.10;

/**
 * @title TestContract
 * @dev Simple test contract for testing multi-signature wallet interactions
 */
contract TestContract {
    uint256 public value;
    
    event ValueSet(uint256 newValue);
    
    /**
     * @dev Set the value
     * @param newValue New value to set
     */
    function setValue(uint256 newValue) external {
        value = newValue;
        emit ValueSet(newValue);
    }
    
    /**
     * @dev Get the current value
     * @return Current value
     */
    function getValue() external view returns (uint256) {
        return value;
    }
} 