// What the page leaves to the reader. This file is type-checked, not run.
declare const unit: string

// #region helpers
import { deserializeAddress, resolvePaymentKeyHash, resolveSlotNo, resolveFingerprint } from "@meshsdk/core"

// Address -> credentials
const { pubKeyHash, scriptHash, stakeCredentialHash } = deserializeAddress("addr_test1...")
const paymentKeyHash = resolvePaymentKeyHash("addr_test1...")     // payment key hash only

// Unit -> policy id + asset name (slice; unit = policyId + assetNameHex)
const policyId = unit.slice(0, 56)
const assetNameHex = unit.slice(56)

// Time -> slot for a network
const slot = resolveSlotNo("preprod")

// CIP-14 fingerprint
const fingerprint = resolveFingerprint(policyId, assetNameHex)
// #endregion helpers
