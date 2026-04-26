import fs from "fs";
import path from "path";
import { ethers } from "ethers";

async function main() {
    console.log("==========================================");
    console.log("🚀 Iniciando Protocolo L2E (Via RPC Local)...");

    const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
    const admin = await provider.getSigner(0);
    const usuario = await provider.getSigner(1);

    console.log(`Admin: ${admin.address}`);   
    console.log(`Usuário: ${usuario.address}\n`);

    // Função blindada contra erros de caminho no Windows
    function getContractData(name) {
        // Usa o path.join para montar o caminho perfeito dependendo do Sistema Operacional
        const filePath = path.join(process.cwd(), "artifacts", "contracts", `${name}.sol`, `${name}.json`);
        
        if (!fs.existsSync(filePath)) {
            console.error(`\n❌ ERRO FATAL: O arquivo ${filePath} não existe!`);
            console.error("👉 Pare o script, rode 'npx hardhat clean' e depois 'npx hardhat compile'.\n");
            process.exit(1);
        }
        
        return JSON.parse(fs.readFileSync(filePath, "utf8"));
    }

    const tokenData = getContractData("L2EToken");
    const certificadoData = getContractData("L2ECertificate");
    const daoData = getContractData("L2EGovernance");
    const stakingData = getContractData("L2EStaking");

    console.log("Fazendo deploy dos contratos...");

    const tokenFactory = new ethers.ContractFactory(tokenData.abi, tokenData.bytecode, admin);
    const token = await tokenFactory.deploy(admin.address);
    await token.waitForDeployment();
    const tokenAddress = await token.getAddress();

    const certificadoFactory = new ethers.ContractFactory(certificadoData.abi, certificadoData.bytecode, admin);
    const certificado = await certificadoFactory.deploy(admin.address);
    await certificado.waitForDeployment();
    const certificadoAddress = await certificado.getAddress();

    const daoFactory = new ethers.ContractFactory(daoData.abi, daoData.bytecode, admin);
    const dao = await daoFactory.deploy(tokenAddress);
    await dao.waitForDeployment();
    const daoAddress = await dao.getAddress();

    // Mock de Oráculo
    const mockOracleAbi = ["function latestRoundData() view returns (uint80, int256, uint256, uint256, uint80)"];
    const mockOracleBytecode = "0x6080604052348015600f57600080fd5b50604380601d6000396000f3fe6080604052348015600f57600080fd5b506004361060285760003560e01c806350d25bcd14602d575b600080fd5b6033604b565b604051603e959493929190606b565b60405180910390f35b600080600080600080808080601f600b1460006000600060009493929190565b60008581526020018481526020018381526020018281526020018181526020019550505050505056";
    const mockOracleFactory = new ethers.ContractFactory(mockOracleAbi, mockOracleBytecode, admin);
    const mockOracle = await mockOracleFactory.deploy();
    await mockOracle.waitForDeployment();
    const mockOracleAddress = await mockOracle.getAddress();

    const stakingFactory = new ethers.ContractFactory(stakingData.abi, stakingData.bytecode, admin);
    const staking = await stakingFactory.deploy(tokenAddress, mockOracleAddress);
    await staking.waitForDeployment();
    const stakingAddress = await staking.getAddress();

    console.log("✅ Contratos implantados com sucesso!\n");
    console.log("==========================================");
    console.log("🎬 DEMONSTRAÇÃO WEB3 (ETAPA 5)");
    console.log("==========================================\n");

    const certificadoAdmin = new ethers.Contract(certificadoAddress, certificadoData.abi, admin);
    const tokenAdmin = new ethers.Contract(tokenAddress, tokenData.abi, admin);
    const tokenUser = new ethers.Contract(tokenAddress, tokenData.abi, usuario);
    const stakingUser = new ethers.Contract(stakingAddress, stakingData.abi, usuario);
    const daoAdmin = new ethers.Contract(daoAddress, daoData.abi, admin);

    // ==========================================
    // DEMONSTRAÇÃO 1: MINT DE NFT 
    // ==========================================
    console.log("--- 1. DEMONSTRANDO MINT DE NFT ---");
    const txMintNft = await certificadoAdmin.safeMint(usuario.address, "ipfs://meu-certificado");
    await txMintNft.wait();
    const nftBalance = await certificadoAdmin.balanceOf(usuario.address);
    console.log(`✅ NFT Mintado! Saldo do Usuário: ${nftBalance}\n`);

    // ==========================================
    // DEMONSTRAÇÃO 2: STAKE DE TOKENS
    // ==========================================
    console.log("--- 2. DEMONSTRANDO STAKING ---");
    const amountToStake = ethers.parseUnits("1000", 18);
    await tokenAdmin.transfer(usuario.address, amountToStake);
    await tokenUser.approve(stakingAddress, amountToStake);
    await stakingUser.stake(amountToStake);
    const stakedBalance = await stakingUser.stakedBalance(usuario.address);
    console.log(`✅ Staking realizado! Saldo em Stake: ${ethers.formatUnits(stakedBalance, 18)} L2E\n`);

    // ==========================================
    // DEMONSTRAÇÃO 3: VOTAÇÃO NA DAO
    // ==========================================
    console.log("--- 3. DEMONSTRANDO GOVERNANÇA (DAO) ---");
    await daoAdmin.createProposal("Aumentar recompensas do Staking para 15%");
    console.log("✅ Proposta #1 criada pelo Admin.");
    await daoAdmin.vote(1, true);
    
    // Acessando os dados do struct retornado
    const proposta = await daoAdmin.proposals(1);
    const votosAFavor = proposta[2] || proposta.votesFor; // Índice 2 é o votesFor no seu struct
    
    console.log(`✅ Votação computada! Votos a favor: ${ethers.formatUnits(votosAFavor, 18)} L2E`);
    console.log("\n🚀 SIMULAÇÃO CONCLUÍDA! (Etapa 5 Finalizada)");
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});