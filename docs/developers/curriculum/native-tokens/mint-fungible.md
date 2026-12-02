---
id: mint-fungible
title: Mint a Fungible Token
sidebar_label: Mint a fungible token
description: Mint and burn a fungible native token on Cardano with Evolution, Mesh, or cardano-cli.
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

A fungible token is a native token minted with a quantity greater than one, where every unit is interchangeable. You define a [minting policy](/docs/developers/curriculum/native-tokens/minting-policies), mint the supply, and the tokens then move through ordinary transactions. Pick your tool below.

## What you'll build

- A signature-based minting policy
- A supply of one fungible token minted to your own address
- (Optional) a burn transaction that destroys some of them

## Prerequisites

- Test ADA on Preview or Pre-Production ([faucet](/docs/developers/curriculum/start-building/networks-and-test-ada))
- A provider key from Demeter ([choose your tools](/docs/developers/curriculum/start-building/choose-your-tools)) for the SDK tabs, or a running node for cardano-cli
- Min-ADA travels with tokens, keep a little ADA in the output ([why](/docs/developers/curriculum/native-tokens/overview#the-minimum-ada-requirement))

## Mint it

<Tabs groupId="sdk">
<TabItem value="evolution" label="Evolution" default>

```typescript
import { Assets, NativeScripts, ScriptHash, preprod, Client } from "@evolution-sdk/evolution"

const client = Client.make(preprod)
  .withBlockfrost({
    baseUrl: "https://cardano-preprod.blockfrost-m1.dmtr.host",
    projectId: process.env.BLOCKFROST_API_KEY!
  })
  .withSeed({ mnemonic: process.env.WALLET_MNEMONIC!, accountIndex: 0 })

const { paymentCredential } = await client.address()
const mintingPolicy = NativeScripts.makeScriptPubKey(paymentCredential.hash)   // signature policy, see Minting policies

const policyId = ScriptHash.toHex(ScriptHash.fromScript(mintingPolicy))
const assetName = "4d79546f6b656e"          // "MyToken" in hex

let assets = Assets.fromLovelace(0n)
assets = Assets.addByHex(assets, policyId, assetName, 1000n)   // quantity > 1

const tx = await client
  .newTx()
  .mintAssets({ assets })
  .attachScript({ script: mintingPolicy })
  .build()

const signed = await tx.sign()
await signed.submit()
```

The builder tracks the policy and calculates fees for you. A native policy takes no redeemer and no collateral: your key's signature satisfies it.

</TabItem>
<TabItem value="mesh" label="Mesh">

```typescript
import { MeshTxBuilder, ForgeScript, resolveScriptHash, stringToHex, BlockfrostProvider, MeshWallet } from '@meshsdk/core';

const apiKey = process.env.BLOCKFROST_API_KEY;
const provider = new BlockfrostProvider(
  `https://${apiKey}.cardano-preprod.blockfrost-m1.dmtr.host`
);
const wallet = new MeshWallet({
  networkId: 0,                          // 0 = preprod/preview testnet
  fetcher: provider,
  submitter: provider,
  key: { type: "mnemonic", words: process.env.WALLET_MNEMONIC!.split(" ") },
});
await wallet.init();

const changeAddress = await wallet.getChangeAddress();
const forgingScript = ForgeScript.withOneSignature(changeAddress);

const policyId = resolveScriptHash(forgingScript);
const tokenName = "MeshToken";

const txBuilder = new MeshTxBuilder({ fetcher: provider });
const unsignedTx = await txBuilder
  .mint("1000000", policyId, stringToHex(tokenName))   // quantity > 1
  .mintingScript(forgingScript)
  .changeAddress(changeAddress)
  .selectUtxosFrom(await wallet.getUtxos())
  .complete();

const signedTx = await wallet.signTx(unsignedTx);
const txHash = await wallet.submitTx(signedTx);
```

`ForgeScript.withOneSignature` derives a signature policy from your address.

</TabItem>
<TabItem value="cardano-cli" label="cardano-cli">

Full key, address, and node setup is in [Your first transaction](/docs/developers/curriculum/start-building/your-first-transaction). The token-specific steps:

Signature policy (`policy/policy.script`):

```json
{ "keyHash": "<policy key hash>", "type": "sig" }
```

Get the policy ID, then build, sign, and submit (token name hex-encoded):

```bash
cardano-cli latest transaction policyid --script-file policy/policy.script > policy/policyID

cardano-cli latest transaction build-raw \
  --fee $fee \
  --tx-in $txhash#$txix \
  --tx-out "$address+$output+$amount $policyid.$tokenname" \
  --mint "$amount $policyid.$tokenname" \
  --minting-script-file policy/policy.script \
  --out-file matx.raw
# calculate-min-fee, rebuild with the fee, then:
cardano-cli latest transaction sign \
  --signing-key-file payment.skey --signing-key-file policy/policy.skey \
  --tx-body-file matx.raw --out-file matx.signed
cardano-cli latest transaction submit --tx-file matx.signed
```

For calculating the fee, see [Offline builds](/docs/developers/curriculum/start-building/transaction-building#offline-builds-air-gapped).

</TabItem>
</Tabs>

## Burn tokens

Burning is minting with a negative quantity, authorized by the same policy.

<Tabs groupId="sdk">
<TabItem value="evolution" label="Evolution" default>

```typescript
// same imports, client, mintingPolicy, policyId, and assetName as "Mint it" above
let burn = Assets.fromLovelace(0n)
burn = Assets.addByHex(burn, policyId, assetName, -500n)

const tx = await client
  .newTx()
  .mintAssets({ assets: burn })
  .attachScript({ script: mintingPolicy })
  .build()

await (await tx.sign()).submit()
```

</TabItem>
<TabItem value="mesh" label="Mesh">

```typescript
// same imports, provider, wallet, forgingScript, policyId, and tokenName as "Mint it" above
const txBuilder = new MeshTxBuilder({ fetcher: provider });
const unsignedTx = await txBuilder
  .mint("-500", policyId, stringToHex(tokenName))   // negative quantity burns
  .mintingScript(forgingScript)                     // same policy that minted
  .changeAddress(await wallet.getChangeAddress())
  .selectUtxosFrom(await wallet.getUtxos())
  .complete();

const signedTx = await wallet.signTx(unsignedTx);
const txHash = await wallet.submitTx(signedTx);
```

</TabItem>
<TabItem value="cardano-cli" label="cardano-cli">

```bash
cardano-cli latest transaction build-raw \
  --tx-in $txhash#$txix \
  --tx-out "$address+$output+$remaining $policyid.$tokenname" \
  --mint "-500 $policyid.$tokenname" \
  --minting-script-file policy/policy.script \
  --out-file burn.raw
# sign with payment.skey + policy.skey, then submit
```

</TabItem>
</Tabs>

## Next steps

- [Mint an NFT](/docs/developers/curriculum/native-tokens/mint-nft): quantity 1, plus CIP-25 metadata and a time-lock
- [Token metadata & registry](/docs/developers/curriculum/native-tokens/metadata-registry): give your token a name, ticker, and decimals
- [Lock and spend](/docs/developers/curriculum/smart-contracts/lock-and-spend): lock tokens at a script address to build escrows, swaps, or token sales
