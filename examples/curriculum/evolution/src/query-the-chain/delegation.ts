// What the page leaves to the reader. This file is type-checked, not run.
import type { RewardAddress, TransactionHash } from "@evolution-sdk/evolution"
import { client } from "../setup"
declare const rewardAddress: RewardAddress.RewardAddress
declare const txHash: TransactionHash.TransactionHash

// #region delegation
// Which pool a reward address delegates to, and its reward balance
const delegation = await client.getDelegation(rewardAddress)   // { poolId, rewards }

// Wait for a submitted transaction to appear on-chain (poll every 3s)
const confirmed = await client.awaitTx(txHash, 3000)
// #endregion delegation
