// #region providers
import { BlockfrostProvider, KoiosProvider, OgmiosProvider } from "@meshsdk/core"

// Demeter (hosted, Blockfrost-compatible API), key in the host name
const apiKey = process.env.BLOCKFROST_API_KEY
const bf = new BlockfrostProvider(
  `https://${apiKey}.cardano-preprod.blockfrost-m1.dmtr.host`
)

// Koios (community), pass the network
const koios = new KoiosProvider("preprod")

// Ogmios (self-hosted; Mesh has no single "Kupmios", pair it with Kupo for indexed reads)
const ogmios = new OgmiosProvider("ws://localhost:1337")
// #endregion providers
