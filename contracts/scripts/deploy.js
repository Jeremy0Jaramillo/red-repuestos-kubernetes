const hre = require("hardhat");

async function main() {
  const factory = await hre.ethers.getContractFactory("SparePartsTraceability");
  const contract = await factory.deploy();
  await contract.waitForDeployment();
  console.log("SparePartsTraceability desplegado en:", await contract.getAddress());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
