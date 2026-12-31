---
id: generating-wallet-keys
title: Generating Wallet Keys
sidebar_label: Generating Wallet Keys
description: Generate the payment and stake keys needed to register a Cardano stake pool.
---

:::info version reference
This document was written in May 2026 with reference to cardano-node and cardano-cli v11
:::

A stake pool registration requires a funded wallet address. The address is a combination of a payment key (pays fees and deposits) and a stake key (receives rewards and anchors the pool registration).

:::warning Mainnet key management
These pages show the raw `cardano-cli` approach, which is appropriate for testnet. For mainnet, never generate payment or stake keys on an internet-connected machine. Production options:

- **[cardano-addresses](https://github.com/IntersectMBO/cardano-addresses) with a GPG-encrypted mnemonic on an air-gapped machine** — most secure; fully offline, hardware-independent, recoverable from mnemonic
- **Hardware wallet** (Ledger or Trezor via [cardano-hw-cli](https://github.com/vacuumlabs/cardano-hw-cli)) — keys never leave the device; convenient for signing transactions
:::

These examples use preprod in the Conway era. Set `export CARDANO_NODE_NETWORK_ID=1` on both machines. Set `CARDANO_NODE_SOCKET_PATH` on the synced online machine. See [Running cardano-node](/docs/operators/node/running-cardano#querying-the-node).

## Generate payment keys

Generate the keys on the air-gapped machine. Use a fresh directory to avoid overwriting existing keys. Stop if directory creation fails.

```bash
umask 077
mkdir "$HOME/pool-keys" && cd "$HOME/pool-keys" &&
cardano-cli address key-gen \
    --verification-key-file payment.vkey \
    --signing-key-file payment.skey
```

## Generate stake keys

```bash
cardano-cli latest stake-address key-gen \
    --verification-key-file stake.vkey \
    --signing-key-file stake.skey
```

Build the stake address:

```bash
cardano-cli latest stake-address build \
    --stake-verification-key-file stake.vkey \
    --out-file stake.addr
```

## Build the payment address

The payment address combines your payment key with your stake key so that ADA sent to it can contribute to delegated stake:

```bash
cardano-cli address build \
    --payment-verification-key-file payment.vkey \
    --stake-verification-key-file stake.vkey \
    --out-file payment.addr
```

## Fund the address

Copy `payment.addr`, `stake.addr` and the verification keys to the online machine. Keep the signing keys offline. Query the balance:

```bash
cardano-cli query utxo --address "$(cat payment.addr)" --output-text
```

On testnet, use the [Cardano faucet](https://docs.cardano.org/cardano-testnet/tools/faucet) to get test ADA. Select the Pre-Production testnet and paste your `payment.addr`.

Once funded, the balance query should show something like:

```
                           TxHash                                 TxIx        Amount
--------------------------------------------------------------------------------------
531f4bec36af503654c3c6fa34ecf07e5c29f67da8e2b84c8923b8c735b011c9     0        10000000000 lovelace
```

Next: [Register your stake address](/docs/operators/block-producer/register-stake-address).
