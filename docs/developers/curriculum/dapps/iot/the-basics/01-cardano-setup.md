---
id: 01-cardano-setup
title: Cardano Setup
sidebar_label: 01 - Cardano Setup
description: Install VESPR, switch to the Preprod testnet, create a wallet, and request tADA from the faucet.
---

Set up a Cardano wallet on the Preprod testnet so the workshops have somewhere to send and receive funds. The workshops use [VESPR](https://vespr.xyz/), but any Cardano wallet that supports Preprod will work.

## Install VESPR

VESPR is a browser-extension and mobile wallet for Cardano. Install the extension for your browser from the store linked on the [VESPR download page](https://docs.vespr.xyz/vespr/user-guide/getting-started/download-vespr).

## Create a wallet

After installing the extension, open it, click **Create a new wallet**, and set a password. VESPR creates the wallet first and then reminds you on the home screen to back up its 12-word recovery phrase. Do that before you continue, and keep the phrase somewhere safe - anyone who has it controls the wallet.

- Create a fresh wallet for these workshops; don't reuse a mainnet wallet.
- Write down the recovery phrase and never share it.

## Request tADA

tADA is the testnet version of ADA, used to pay fees on Preprod.

1. **Switch to Preprod.** Open VESPR → **Settings** → **Active Network** → **PreProd**. The row then shows "You are currently on a test network".
2. **Copy your receive address.** **Wallet** tab → **Receive** → **Copy**. The address starts with `addr_test1...`; if it starts with `addr1...`, you are still on Mainnet.
3. **Hit the faucet.** Go to [docs.cardano.org/cardano-testnets/tools/faucet](https://docs.cardano.org/cardano-testnets/tools/faucet), select **Preprod Testnet** as environment, **Receive test ADA** as action, paste your address, and click **Request funds**.

Within a few seconds, the faucet sends a generous amount of tADA to your wallet, more than enough for every workshop in this section.

## Sending and receiving tADA

Now that you have tADA in your wallet, practise sending and receiving - you'll need this flow constantly when testing IoT projects that interact with the chain.

:::tip CardanoThings PingPong wallet
For testing transaction flows on Preprod, send tADA to the CardanoThings **PingPong** wallet - it auto-refunds your transaction (minus the network fee) within ~60 seconds. Perfect for exercising flows without finding a friend with a Preprod wallet.

Address: `addr_test1qpvla0l6zgkl4ufzur0wal0uny5lyqsg4rw7g6gxj08lzacth0hnd66lz6uqqz7kwkmx07xyppsk2cddvxnqvfd05reqf7p26w`

Preprod-only.
:::

To send tADA: open VESPR → **Send**, paste the recipient address (use the PingPong address above to test), enter an amount, confirm. The transaction takes a few seconds to land.

## Checking transactions

Once you've sent or received tADA, verify it on a block explorer using the transaction hash.

### What is a transaction hash (txhash)?

A transaction hash (or txhash, transaction ID) is a unique identifier for a single transaction on the chain - a fingerprint. On Cardano they're 64-character hexadecimal strings (no `0x` prefix), e.g.:

```
d4d57c0339eb955c4c5f80d87779bbf6b820aa0387b2349adf2f7c7ce074c909
```

Every Cardano transaction has a unique txhash you can use to look up its details.

### Finding your transaction hash

This works with any wallet:

1. Go to [preprod.cardanoscan.io](https://preprod.cardanoscan.io/) and paste your receive address into the search bar.
2. The **Transactions** tab lists every transaction of the address with its hash.
3. Copy the txhash with the icon next to it.

In VESPR, the **Activity** list on the home screen also opens each transaction on CardanoScan.

### Looking up transactions on CardanoScan

Once you have a txhash, look it up on [Preprod CardanoScan](https://preprod.cardanoscan.io/):

1. Go to [preprod.cardanoscan.io](https://preprod.cardanoscan.io/).
2. Paste the txhash into the search bar.
3. The transaction view shows:
   - Sender and receiver addresses
   - Amount transferred
   - Transaction fee
   - Block number and timestamp
   - Status (confirmed / pending)

This is especially useful when testing IoT projects - you can verify that transactions were sent and received as expected.

CardanoScan is the explorer these workshops use, but several others work too: [Adastat](https://adastat.net/), [Cexplorer](https://cexplorer.io/), [pool.pm](https://pool.pm/). They differ in features and UI but all let you look up transactions, addresses, and other on-chain data.

## Further Resources

- [VESPR user guide](https://docs.vespr.xyz/vespr/user-guide/getting-started) - install, create a wallet, receive ADA.
- [Cardano Testnets faucet](https://docs.cardano.org/cardano-testnets/tools/faucet) - get tADA on Preprod.
- [Cardano.org](https://cardano.org/) - official Cardano site.
- [Preprod CardanoScan](https://preprod.cardanoscan.io/) - block explorer for the Preprod testnet.
- [Adastat](https://adastat.net/) - explorer for transactions, addresses, blockchain data.
- [Cexplorer](https://cexplorer.io/) - detailed blockchain explorer (transactions, addresses, epochs).
- [pool.pm](https://pool.pm/) - explorer + NFT viewer.
- [Lido Nation](https://lidonation.com/) - articles and resources on Cardano and blockchain in general.

---

*Adapted from the [CardanoThings](https://cardanothings.io/workshops/01-basics/cardano-setup) workshop series, originally produced under [Project Catalyst Fund 11](https://projectcatalyst.io/funds/11). Source code: [github.com/CardanoThings/Workshops/Workshop-01](https://github.com/CardanoThings/Workshops/tree/main/Workshop-01).*
