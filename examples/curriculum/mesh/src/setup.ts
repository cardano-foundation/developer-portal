// A provider for the snippets that call one. The page builds it in
// providers.ts; here it only has to exist with the right type, since these
// files are type-checked and never run.
import { BlockfrostProvider } from "@meshsdk/core"

export const provider = new BlockfrostProvider(
  `https://${process.env.BLOCKFROST_API_KEY}.cardano-preprod.blockfrost-m1.dmtr.host`
)
