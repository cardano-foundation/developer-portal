// What the page leaves to the reader. This file is type-checked, not run.
declare const txHex: string
declare const bodyHex: string

// #region inspect
import { Transaction, TransactionBody } from "@evolution-sdk/evolution"

const tx = Transaction.fromCBORHex(txHex)          // the whole transaction
const body = TransactionBody.fromCBORHex(bodyHex)  // or just the body
// read inputs, outputs, fee, mint, and the validity interval off the decoded body
// #endregion inspect
