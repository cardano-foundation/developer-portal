// What the page leaves to the reader. This file is type-checked, not run.
import type { Address, DatumHash } from "@evolution-sdk/evolution"
import { client } from "../setup"
declare const scriptAddress: Address.Address
declare const datumHash: DatumHash.DatumHash

// #region datums
// Inline datum: already attached to the fetched UTXO
const utxos = await client.getUtxos(scriptAddress)
const inline = utxos[0].datumOption          // present when the output carries an inline datum

// Datum hash: resolve the datum behind it through the provider
const datum = await client.getDatum(datumHash)
// #endregion datums
