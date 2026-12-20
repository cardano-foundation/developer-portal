// What the page leaves to the reader. This file is type-checked, not run.
import { client } from "../setup"
declare const unit: string

// #region utxos
import { Address } from "@evolution-sdk/evolution"

// Any address
const utxos = await client.getUtxos(Address.fromBech32("addr_test1..."))

// Your wallet, and its total ADA
const mine = await client.getWalletUtxos()
const balance = mine.reduce((sum, u) => sum + u.assets.lovelace, 0n)

// Find UTXOs holding a specific asset, or the single UTXO holding an NFT
const withToken = await client.getUtxosWithUnit(Address.fromBech32("addr_test1..."), unit)
const nftUtxo = await client.getUtxoByUnit(unit)   // unit = policyId + assetNameHex
// #endregion utxos
