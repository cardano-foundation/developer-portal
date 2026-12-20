// What the page leaves to the reader. This file is type-checked, not run.
import { provider } from "../setup"
declare const signedTxCbor: string
declare const unsignedTxCbor: string

// #region submit
// Submit signed CBOR (e.g. returned from a frontend wallet)
const txHash = await provider.submitTx(signedTxCbor)
provider.onTxConfirmed(txHash, () => console.log("confirmed"))

// Estimate script execution units before submitting
const redeemers = await provider.evaluateTx(unsignedTxCbor)
// #endregion submit
