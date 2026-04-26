// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract L2EToken is ERC20, Ownable {
    constructor(address initialOwner) 
        ERC20("Learn2Earn", "L2E") 
        Ownable(initialOwner) 
    {
        // Cria 1 milhão de tokens iniciais
        _mint(msg.sender, 1000000 * 10 ** decimals());
    }

    // Controle de acesso: apenas o dono pode mintar
    function mint(address to, uint256 amount) public onlyOwner {
        _mint(to, amount);
    }
}