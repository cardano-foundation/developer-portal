// What the page leaves to the reader. This file is type-checked, not run.
import { Client, mainnet } from "@evolution-sdk/evolution"

// #region hosted-kupmios
const client = Client.make(mainnet).withKupmios({
  ogmiosUrl: "https://ogmios.demeter.run",
  kupoUrl: "https://kupo.demeter.run",
  headers: {
    ogmiosHeader: { "dmtr-api-key": process.env.DEMETER_API_KEY! },
    kupoHeader: { "dmtr-api-key": process.env.DEMETER_API_KEY! }
  }
})
// #endregion hosted-kupmios
