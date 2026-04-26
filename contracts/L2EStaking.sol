// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@chainlink/contracts/src/v0.8/shared/interfaces/AggregatorV3Interface.sol";

contract L2EStaking is ReentrancyGuard {
    IERC20 public stakingToken;
    AggregatorV3Interface internal priceFeed;

    mapping(address => uint256) public stakedBalance;
    mapping(address => uint256) public stakingStartTime;

    constructor(address _stakingToken, address _priceFeed) {
        stakingToken = IERC20(_stakingToken);
        priceFeed = AggregatorV3Interface(_priceFeed);
    }

    // Proteção contra reentrancy aplicada aqui
    function stake(uint256 amount) external nonReentrant {
        require(amount > 0, "A quantia deve ser maior que zero");
        
        stakingToken.transferFrom(msg.sender, address(this), amount);
        
        stakedBalance[msg.sender] += amount;
        stakingStartTime[msg.sender] = block.timestamp;
    }

    function getLatestEthPrice() public view returns (int) {
        (
            /* uint80 roundID */,
            int price,
            /* uint startedAt */,
            /* uint timeStamp */,
            /* uint80 answeredInRound */
        ) = priceFeed.latestRoundData();
        return price;
    }

    // Proteção contra reentrancy no saque
    function unstake() external nonReentrant {
        uint256 balance = stakedBalance[msg.sender];
        require(balance > 0, "Nenhum saldo em stake");

        uint256 timeStaked = block.timestamp - stakingStartTime[msg.sender];
        
        // Uso de dados externos: Oráculo Chainlink ajustando recompensa
        int ethPrice = getLatestEthPrice();
        uint256 rewardRate = (ethPrice > 2000 * 10**8) ? 5 : 10; 

        uint256 reward = (balance * timeStaked * rewardRate) / 100000;

        stakedBalance[msg.sender] = 0; 

        stakingToken.transfer(msg.sender, balance + reward);
    }
}