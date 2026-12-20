const express = require("express");

const app = express();
app.use(express.json());

const PORT = Number(process.env.PORT || 3000);
const RPC_URL = process.env.BLOCKCHAIN_RPC_URL || "http://besu:8545";
const APP_ENV = process.env.APP_ENV || "development";
const DEMO_CHANGE = process.env.DEMO_CHANGE || "config-inicial";

async function rpc(method, params = []) {
  const response = await fetch(RPC_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params })
  });
  if (!response.ok) throw new Error(`RPC HTTP ${response.status}`);
  const body = await response.json();
  if (body.error) throw new Error(body.error.message || "Error JSON-RPC");
  return body.result;
}

app.get("/health", (_req, res) => res.json({
  status: "ok",
  service: "trazabilidad-api",
  environment: APP_ENV,
  pod: process.env.HOSTNAME || "local"
}));

app.get("/ready", async (_req, res) => {
  try {
    const chainId = await rpc("eth_chainId");
    res.json({ ready: true, chainId });
  } catch (error) {
    res.status(503).json({ ready: false, error: error.message });
  }
});

app.get("/blockchain", async (_req, res) => {
  try {
    const [chainId, blockNumber, clientVersion] = await Promise.all([
      rpc("eth_chainId"),
      rpc("eth_blockNumber"),
      rpc("web3_clientVersion")
    ]);
    res.json({
      connected: true,
      chainId,
      blockNumber: Number.parseInt(blockNumber, 16),
      clientVersion,
      appEnvironment: APP_ENV,
      demoChange: DEMO_CHANGE,
      pod: process.env.HOSTNAME || "local"
    });
  } catch (error) {
    res.status(503).json({ connected: false, error: error.message });
  }
});

app.get("/config", (_req, res) => res.json({
  environment: APP_ENV,
  demoChange: DEMO_CHANGE,
  secretLoaded: Boolean(process.env.DEMO_TOKEN)
}));

app.listen(PORT, "0.0.0.0", () => {
  console.log(`API escuchando en el puerto ${PORT}; RPC=${RPC_URL}; cambio=${DEMO_CHANGE}`);
});
