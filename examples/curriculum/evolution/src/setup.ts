// A client for the snippets that call one. The page builds it in providers.ts
// and leaves the wallet to the reader; here it only has to exist with the
// right type, since these files are type-checked and never run.
import { preprod, Client } from "@evolution-sdk/evolution"

export const client = Client.make(preprod)
  .withBlockfrost({
    baseUrl: "https://cardano-preprod.blockfrost-m1.dmtr.host",
    projectId: process.env.BLOCKFROST_API_KEY!,
  })
  .withSeed({ mnemonic: process.env.MNEMONIC! })
