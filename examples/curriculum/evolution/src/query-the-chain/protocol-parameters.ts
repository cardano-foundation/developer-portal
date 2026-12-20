// What the page leaves to the reader. This file is type-checked, not run.
import { client } from "../setup"

// #region protocol-parameters
const params = await client.getProtocolParameters()
console.log(params.minFeeA, params.maxTxSize, params.keyDeposit, params.coinsPerUtxoByte)
// #endregion protocol-parameters
