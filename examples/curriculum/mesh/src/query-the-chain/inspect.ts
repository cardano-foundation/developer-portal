// What the page leaves to the reader. This file is type-checked, not run.
declare const txHex: string

// #region inspect
import { BlockfrostProvider, TxParser } from "@meshsdk/core"
import { CSLSerializer } from "@meshsdk/core-csl"

const apiKey = process.env.BLOCKFROST_API_KEY
const fetcher = new BlockfrostProvider(
  `https://${apiKey}.cardano-preprod.blockfrost-m1.dmtr.host`
)
const txParser = new TxParser(new CSLSerializer(), fetcher)

// txHex from building, or fetcher.fetchTxInfo(txHash).tx.cborHex from chain
const body = await txParser.parse(txHex)   // pass providedUtxos as 2nd arg if no fetcher

console.log("inputs:", body.inputs.length, "outputs:", body.outputs.length)
console.log("fee:", body.fee, "mints:", body.mints?.length ?? 0)
// #endregion inspect
