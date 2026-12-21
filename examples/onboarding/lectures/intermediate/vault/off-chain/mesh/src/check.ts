// Proves the provider works before anything is built on top of it: no contract,
// no wallet, no transaction. Its two values come from `.env`. Run it with
// `node src/check.ts` on Node 22.6 or newer.
// #region check
import { BlockfrostProvider } from "@meshsdk/core";

// Read `.env` into process.env. Node does this natively, no library needed.
// It looks in the folder you run from, so run this from your workspace root.
try {
  process.loadEnvFile();
} catch {
  throw new Error("no .env here. Run this from your workspace root: node off-chain/src/check.ts");
}

// This script runs on your machine, so it may hold the key. The browser app
// built later in that lecture may not, which is why the name has no VITE_ prefix.
// Mesh sends no header when it is given a URL, so the key goes in the host name.
const key = process.env.BLOCKFROST_API_KEY ?? "";
const provider = new BlockfrostProvider(`https://${key}.cardano-preview.blockfrost-m1.demeter.run`);
const address = process.env.MY_ADDRESS ?? "";

try {
  const params = await provider.fetchProtocolParameters();
  console.log("connected. current epoch:", params.epoch);

  const utxos = await provider.fetchAddressUTxOs(address);
  console.log(`${utxos.length} UTxOs at this address`);
} catch (error) {
  console.error("the provider refused:", JSON.parse(String(error)).data?.message ?? error);
}
// #endregion check
