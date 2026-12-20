// What the page leaves to the reader. This file is type-checked, not run.
import { provider } from "../setup"
declare const rewardAddress: string
declare const txHash: string

// #region delegation
// Delegation and reward balance for a stake address
const info = await provider.fetchAccountInfo(rewardAddress)   // { active, poolId, balance, rewards, ... }

// Call back once a submitted transaction is on-chain
provider.onTxConfirmed(txHash, () => console.log("confirmed"))
// #endregion delegation
