import { ethers } from "ethers";
import * as dotenv from "dotenv";
import fs from "fs";

dotenv.config();

async function main() {
    console.log("====================================================");
    console.log("🌐 CONEXÃO DIRETA COM SEPOLIA (MODO SEGURO)");
    console.log("====================================================");

    // Conectando direto via RPC (usando a URL do seu .env)
    const provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL);
    
    // Criando a carteira com a sua chave privada
    const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);

    console.log(`👤 Carteira: ${wallet.address}`);
    
    const balance = await provider.getBalance(wallet.address);
    console.log(`💰 Saldo: ${ethers.formatUnits(balance, 18)} ETH`);

    if (balance === 0n) {
        console.log("❌ Erro: Saldo zerado.");
        return;
    }

    // Função para carregar o ABI e Bytecode direto dos artefatos gerados pelo Hardhat
    const getArtifact = (name) => {
        const data = JSON.parse(fs.readFileSync(`./artifacts/contracts/${name}.sol/${name}.json`, "utf8"));
        return data;
    };

    console.log("\n⏳ Iniciando Deploys...");

    // 1. Deploy Token
    const tokenArtifact = getArtifact("L2EToken");
    const TokenFactory = new ethers.ContractFactory(tokenArtifact.abi, tokenArtifact.bytecode, wallet);
    const token = await TokenFactory.deploy();
    await token.waitForDeployment();
    const tokenAddr = await token.getAddress();
    console.log(`✅ Token: ${tokenAddr}`);

    // 2. Deploy NFT
    const nftArtifact = getArtifact("EduBadge");
    const NFTFactory = new ethers.ContractFactory(nftArtifact.abi, nftArtifact.bytecode, wallet);
    const nft = await NFTFactory.deploy();
    await nft.waitForDeployment();
    const nftAddr = await nft.getAddress();
    console.log(`✅ NFT: ${nftAddr}`);

    // 3. Deploy Staking
    const stakingArtifact = getArtifact("EduStaking");
    const StakingFactory = new ethers.ContractFactory(stakingArtifact.abi, stakingArtifact.bytecode, wallet);
    const staking = await StakingFactory.deploy(tokenAddr, nftAddr, ethers.ZeroAddress);
    await staking.waitForDeployment();
    console.log(`✅ Staking: ${await staking.getAddress()}`);

    console.log("\n====================================================");
    console.log("🎉 DEPLOY FINALIZADO!");
}

main().catch(console.error);