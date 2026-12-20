// What the page leaves to the reader. This file is type-checked, not run.
import { client } from "../setup"
declare const signedTxCbor: string
declare const unsignedTxCbor: string

// #region submit
import { Transaction } from "@evolution-sdk/evolution"

// Submit signed CBOR (e.g. returned from a frontend wallet)
const signedTx = Transaction.fromCBORHex(signedTxCbor)
const txHash = await client.submitTx(signedTx)
const confirmed = await client.awaitTx(txHash)

// Estimate script execution units before submitting
const redeemers = await client.evaluateTx(Transaction.fromCBORHex(unsignedTxCbor))
// #endregion submit
