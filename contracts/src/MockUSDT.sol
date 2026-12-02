// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title MockUSDT — ERC20 sederhana 6 decimals (USDT-like) UNTUK TESTNET/DEMO SAJA.
/// @notice TEST-ONLY: faucet() dan mint() bebas dipakai siapa saja.
///         JANGAN PERNAH deploy kontrak ini ke mainnet, dan JANGAN anggap
///         token ini USDT asli — nilainya nol, hanya untuk demo MandatePay
///         di HSK testnet (chain 133).
contract MockUSDT {
    string public constant name = "Mock USDT";
    string public constant symbol = "mUSDT";
    uint8 public constant decimals = 6;
    uint256 public totalSupply;

    /// @notice Batas per panggilan faucet: 1.000.000 mUSDT.
    uint256 public constant FAUCET_CAP = 1_000_000 * 10 ** 6;

    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    event Transfer(address indexed from, address indexed to, uint256 amount);
    event Approval(address indexed owner, address indexed spender, uint256 amount);

    error InsufficientBalance(uint256 have, uint256 want);
    error InsufficientAllowance(uint256 have, uint256 want);
    error FaucetCapExceeded(uint256 amount, uint256 cap);

    /// @notice TEST-ONLY: mint ke caller, maksimal FAUCET_CAP per panggilan.
    /// @dev Tanpa pembatasan alamat — siapa saja boleh ambil untuk demo testnet.
    function faucet(uint256 amount) external {
        if (amount > FAUCET_CAP) revert FaucetCapExceeded(amount, FAUCET_CAP);
        _mint(msg.sender, amount);
    }

    /// @notice TEST-ONLY: mint bebas ke alamat mana pun (untuk setup test/demo).
    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }

    function _mint(address to, uint256 amount) internal {
        totalSupply += amount;
        balanceOf[to] += amount;
        emit Transfer(address(0), to, amount);
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        if (balanceOf[msg.sender] < amount) revert InsufficientBalance(balanceOf[msg.sender], amount);
        balanceOf[msg.sender] -= amount;
        balanceOf[to] += amount;
        emit Transfer(msg.sender, to, amount);
        return true;
    }

    function approve(address spender, uint256 amount) external returns (bool) {
        allowance[msg.sender][spender] = amount;
        emit Approval(msg.sender, spender, amount);
        return true;
    }

    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        uint256 allowed = allowance[from][msg.sender];
        if (allowed < amount) revert InsufficientAllowance(allowed, amount);
        if (balanceOf[from] < amount) revert InsufficientBalance(balanceOf[from], amount);
        allowance[from][msg.sender] = allowed - amount;
        balanceOf[from] -= amount;
        balanceOf[to] += amount;
        emit Transfer(from, to, amount);
        return true;
    }
}
