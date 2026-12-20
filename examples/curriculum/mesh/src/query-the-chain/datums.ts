// What the page leaves to the reader. This file is type-checked, not run.
import { provider } from "../setup"
declare const scriptAddress: string

// #region datums
// Inline datum: Mesh returns it directly on each fetched UTXO
const utxos = await provider.fetchAddressUTxOs(scriptAddress)
const inline = utxos[0].output.plutusData    // the inline datum (CBOR hex), when present
// #endregion datums
