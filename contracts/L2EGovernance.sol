// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract L2EGovernance {
    IERC20 public governanceToken;

    struct Proposal {
        uint256 id;
        string description;
        uint256 votesFor;
        uint256 votesAgainst;
        bool executed;
    }

    uint256 public proposalCount;
    mapping(uint256 => Proposal) public proposals;
    mapping(uint256 => mapping(address => bool)) public hasVoted;

    constructor(address _governanceToken) {
        governanceToken = IERC20(_governanceToken);
    }

    function createProposal(string memory _description) external {
        require(governanceToken.balanceOf(msg.sender) >= 1 * 10**18, "Saldo insuficiente para propor");
        
        proposalCount++;
        proposals[proposalCount] = Proposal({
            id: proposalCount,
            description: _description,
            votesFor: 0,
            votesAgainst: 0,
            executed: false
        });
    }

    function vote(uint256 _proposalId, bool _support) external {
        require(_proposalId > 0 && _proposalId <= proposalCount, "Proposta invalida");
        require(!hasVoted[_proposalId][msg.sender], "Voce ja votou nesta proposta");

        uint256 voterBalance = governanceToken.balanceOf(msg.sender);
        require(voterBalance > 0, "Voce precisa de tokens L2E para votar");

        if (_support) {
            proposals[_proposalId].votesFor += voterBalance;
        } else {
            proposals[_proposalId].votesAgainst += voterBalance;
        }

        hasVoted[_proposalId][msg.sender] = true;
    }
}