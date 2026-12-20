// #region providers
import { preprod, Client } from "@evolution-sdk/evolution"

// Demeter (hosted, Blockfrost-compatible API)
const bf = Client.make(preprod).withBlockfrost({
  baseUrl: "https://cardano-preprod.blockfrost-m1.dmtr.host",
  projectId: process.env.BLOCKFROST_API_KEY!
})

// Kupmios (self-hosted Ogmios + Kupo)
const kupmios = Client.make(preprod).withKupmios({
  ogmiosUrl: "http://localhost:1337",
  kupoUrl: "http://localhost:1442"
})

// Koios (community)
const koios = Client.make(preprod).withKoios({ baseUrl: "https://preprod.koios.rest/api/v1" })
// #endregion providers
