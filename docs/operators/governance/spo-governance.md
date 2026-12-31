---
id: spo-governance
title: SPO Governance
sidebar_label: SPO Governance (CIP-1694)
description: How stake pool operators participate in Cardano's on-chain governance under CIP-1694.
keywords: [governance, SPO, stake pool, CIP-1694, hard fork, voting, Conway]
---

Cardano's Conway era introduced decentralized on-chain governance via [CIP-1694](https://cips.cardano.org/cip/CIP-1694). Three governance bodies share decision-making power: the **Constitutional Committee (CC)**, **Delegated Representatives (DReps)**, and **Stake Pool Operators (SPOs)**. Each body votes on a different subset of governance actions.

## What SPOs vote on

SPOs identify the pool with its **cold verification key** and sign the vote transaction with its **cold signing key**. The Yes share of counted stake must meet the applicable threshold. Check your network’s thresholds with `cardano-cli query protocol-parameters | jq '.poolVotingThresholds'`.

| Governance action | SPO threshold (mainnet) | Notes |
|---|---|---|
| Motion of no-confidence | 51% | Removes the current CC |
| Update committee / threshold | 51% | Adds or removes CC members or changes the approval threshold |
| Hard-fork initiation | 51% | Triggers a protocol upgrade |
| Protocol parameter changes relevant to security:<br/>maxBlockBodySize<br/>maxTxSize<br/>maxBlockHeaderSize<br/>maxValueSize<br/>maxBlockExecutionUnits<br/>txFeePerByte<br/>txFeeFixed<br/>utxoCostPerByte<br/>govActionDeposit<br/>minFeeRefScriptCostPerByte | 51% | Changes a protocol parameter |
| Info | [No ratification threshold](https://github.com/IntersectMBO/cardano-ledger/blob/cardano-ledger-conway-1.24.0.0/eras/conway/impl/src/Cardano/Ledger/Conway/Governance/Internal.hs#L335-L412) | [CIP-1694](https://cips.cardano.org/cip/CIP-1694#requirements) lists 100% for this advisory poll. Even a unanimous vote cannot ratify an Info action. |

SPOs **do not** vote on treasury withdrawals or constitutional amendments; those require DRep and CC approval. They also do not vote on most protocol-parameter changes, with one exception: the security-relevant parameters (block and transaction sizes, `maxBlockExecutionUnits`, fee parameters, `utxoCostPerByte`, `govActionDeposit`, and similar) need an additional SPO vote to change.

Find out more about the different roles at this dedicated [Governance Actions insight page](https://cardano.org/insights/governance-actions/).

Hard-fork initiation is the most common action requiring SPO votes. When the community is ready to upgrade the network, a hard fork proposal is submitted on-chain and SPOs cast an explicit on-chain vote (Yes, No, or Abstain) with their cold key; a Yes signals readiness. Running the upgraded node software is also required, but does not substitute for the on-chain vote.

## Step 1 — Find active proposals

Use `query gov-state` to list all active proposals, including those submitted during the current epoch.

```shell
cardano-cli conway query gov-state | jq '.proposals'
```

To list only hard-fork proposals, filter by action type.

```shell
cardano-cli conway query gov-state \
  | jq '[.proposals[] | select(.proposalProcedure.govAction.tag == "HardForkInitiation")]'
```

To see only proposals eligible for ratification, use `query proposals`. Even with `--all-proposals`, this command [excludes proposals submitted during the current epoch](https://github.com/IntersectMBO/cardano-cli/blob/aa9915b25feb652d278d6ffa9268de29498c9049/cardano-cli/src/Cardano/CLI/EraBased/Query/Option.hs#L752-L761).

```shell
cardano-cli conway query proposals --all-proposals
```

You can also browse active proposals in any of the [governance apps](https://cardano.org/apps/?tags=governance).

:::tip Check every action you can vote on before you start
If several proposals requiring SPO votes are live at the same time, you can vote on all of them in a **single transaction** — one trip to the air-gapped machine, one cold key signature. Take stock of the full list here, so you only unlock your cold key once.
:::

## Step 2 — Review the proposal

Every governance action must include an **anchor** — a URL pointing to a document describing the rationale, and a hash of that document. Verify the content before voting:

```shell
# Get the anchor URL and hash from the proposal
cardano-cli conway query gov-state \
  | jq '.proposals[] | {id: .actionId, url: .proposalProcedure.anchor.url, hash: .proposalProcedure.anchor.dataHash}'

# Download the document and verify its hash
curl -fL --proto =https "${anchorUrl:?Set anchorUrl to the HTTPS URL or IPFS gateway URL}" -o proposal.jsonld
b2sum -l 256 proposal.jsonld
# Hash must match the dataHash in the proposal
```

## Cold key security

:::danger Your cold key must never touch an internet-connected machine
Your pool's cold signing key (`cold.skey`) is the most sensitive credential you hold. If it is ever on a live system — even briefly — your pool is at risk. There are no exceptions.
:::

Keys must be:

- **Kept off live systems at all times.** Build transactions online, sign them offline, submit the signed result.
- **Encrypted at rest.** Store your cold key on an encrypted data volume (LUKS on Linux, or an encrypted container). A plaintext key on even an offline drive is a single point of failure.
- **Backed up in at least two independent encrypted locations.**

### Recommended: cardano-airgap

[cardano-airgap](/docs/operators/security/air-gap) is a Nix-built bootable ISO maintained by IntersectMBO. It ships pre-loaded with all Cardano tooling and has **never made a network request** — not during build, not during setup, not ever. It is already the tool of choice for many SPOs and Constitutional Committee members.

Alternatives: the [Frankenwallet](/docs/operators/security/air-gap) (encrypted bootable USB) or a [manually configured air-gapped machine](/docs/operators/security/air-gap).

### Signing workflow

1. **Online** — build the unsigned transaction (`vote-tx.raw`)
2. Transfer `vote-tx.raw` to the air-gapped machine via USB
3. **Air-gapped** — sign the transaction (see below)
4. Transfer only `vote-tx.signed` back to the online machine
5. **Online** — submit

## Step 3 — Cast your votes

A vote is scoped to a single governance action, but a transaction is not: you create **one vote file per action** and then include **as many vote files as you like in one transaction**. All of them are witnessed by the same cold key signature, so voting on five live proposals costs you exactly the same key handling as voting on one.

You will need:
- Your pool's cold verification key (`cold.vkey`) to create the votes
- Your pool's cold signing key (`cold.skey`) to sign the transaction (on the air-gapped machine)
- A funded payment key to cover the transaction fee (~0.2 ADA; each extra vote adds roughly 40 bytes to the transaction, so batching barely moves the fee)

**Create a vote file for each action** (can be done online, uses only the public `cold.vkey`). Give each one a distinct `--out-file` name so they do not overwrite each other:

```shell
# Action 1 — vote yes
cardano-cli conway governance vote create \
  --yes \
  --governance-action-tx-id "<TX_ID_1>" \
  --governance-action-index 0 \
  --cold-verification-key-file cold.vkey \
  --out-file spo-action-1.vote

# Action 2 — vote no
cardano-cli conway governance vote create \
  --no \
  --governance-action-tx-id "<TX_ID_2>" \
  --governance-action-index 0 \
  --cold-verification-key-file cold.vkey \
  --out-file spo-action-2.vote

# Action 3 — abstain
cardano-cli conway governance vote create \
  --abstain \
  --governance-action-tx-id "<TX_ID_3>" \
  --governance-action-index 0 \
  --cold-verification-key-file cold.vkey \
  --out-file spo-action-3.vote
```

Each vote file carries its own decision, so you can mix `--yes`, `--no` and `--abstain` freely across the actions in the same transaction.

**Build the unsigned transaction** (online) — repeat `--vote-file` once per vote:

```shell
cardano-cli conway transaction build \
  --tx-in "$(cardano-cli query utxo --address "$(< payment.addr)" --output-json | jq -r 'keys[0]')" \
  --change-address "$(< payment.addr)" \
  --vote-file spo-action-1.vote \
  --vote-file spo-action-2.vote \
  --vote-file spo-action-3.vote \
  --witness-override 2 \
  --out-file vote-tx.raw
```

If you are only voting on a single action, use a single `--vote-file` flag — everything else stays the same.

:::caution One vote file per action, and all-or-nothing
Do not include two vote files for the *same* governance action in one transaction — the build fails with a vote merging conflict. (Re-voting on an action is still possible; it just has to be a *later* transaction, which overwrites the earlier vote.)

The votes also travel together: if the transaction fails, none of them are recorded. Double-check every action ID and index before you take the transaction to the air-gapped machine.
:::

**Sign on the air-gapped machine** (cold key never leaves the air gap):

```shell
cardano-cli conway transaction sign \
  --tx-body-file vote-tx.raw \
  --signing-key-file cold.skey \
  --signing-key-file payment.skey \
  --out-file vote-tx.signed
```

**Submit** (back online):

```shell
cardano-cli conway transaction submit --tx-file vote-tx.signed
```

## Step 4 — Verify your votes

Once your transaction is on-chain, use `query gov-state` to check your pool's votes on all active proposals. The [ratification snapshot](https://github.com/IntersectMBO/cardano-ledger/blob/cardano-ledger-conway-1.24.0.0/eras/conway/impl/src/Cardano/Ledger/Conway/Rules/Epoch.hs#L306-L317) used by `query proposals` excludes votes cast during the current epoch, even on older proposals.

```shell
# stakePoolVotes is keyed by the hex-encoded pool ID, not the bech32 pool1... form
POOL_ID=$(cardano-cli conway stake-pool id \
  --cold-verification-key-file cold.vkey --output-hex)

# on cardano-cli < 10.9.0.0 use --output-format hex instead.

cardano-cli conway query gov-state \
  | jq --arg pool "$POOL_ID" \
      '[.proposals[] | select(.stakePoolVotes[$pool] != null)
            | {id: .actionId, vote: .stakePoolVotes[$pool]}]'
```

Check that each action ID you voted on appears with your chosen vote (`VoteYes`, `VoteNo` or `Abstain`).

## Opting out — delegating to alwaysAbstain

By default, an SPO who does not vote on a proposal has their stake counted against ratification. Delegating the pool's reward account to `alwaysNoConfidence` changes the default to Yes on motions of no confidence.

If you do not intend to follow governance closely, you can change this behaviour by delegating your reward account to the `alwaysAbstain` DRep. If you do not cast an explicit vote, this removes your stake from both the numerator and denominator of the ratification calculation, turning your non-participation into a genuine abstain rather than an implicit no.

:::warning Hard-fork votes still require an explicit on-chain vote
Hard-fork initiation requires SPOs to cast an explicit on-chain vote (Yes, No, or Abstain) with their cold key; the `alwaysAbstain` delegation does not cover it. If you delegate to `alwaysAbstain` and do not vote on a hard-fork proposal, your stake counts as a no vote on that action.
:::

This delegation must be made with the **reward account stake key** — the key registered as `--pool-reward-account-verification-key-file` in your pool registration certificate. An owner key affects the pool default only if it is also the reward account key, as in the [registration example](../block-producer/register-stake-pool.md).

Create the DRep delegation certificate using the reward account stake key (uses only the public key, so this can be done online):

```bash
cardano-cli conway stake-address vote-delegation-certificate \
    --stake-verification-key-file reward-stake.vkey \
    --always-abstain \
    --out-file drep-abstain.cert
```

Build and submit a transaction including the certificate:

```bash
# Online — build
cardano-cli conway transaction build \
    --tx-in "$(cardano-cli query utxo --address "$(< payment.addr)" --output-json | jq -r 'keys[0]')" \
    --change-address "$(< payment.addr)" \
    --certificate-file drep-abstain.cert \
    --witness-override 2 \
    --out-file drep-tx.raw

# Air-gapped — sign with the reward account stake key and payment key
cardano-cli conway transaction sign \
    --tx-body-file drep-tx.raw \
    --signing-key-file reward-stake.skey \
    --signing-key-file payment.skey \
    --out-file drep-tx.signed

# Online — submit
cardano-cli conway transaction submit --tx-file drep-tx.signed
```

To reverse the decision, submit a new delegation certificate to a specific DRep or remove the delegation entirely.

## Proving your identity to governance tools

Many governance platforms, voting interfaces, and SPO-aware services need to verify that you are the operator of a given pool before letting you take action. Rather than asking you to sign with your cold key, they use **Calidus keys** — on-chain registered hot keys that act on behalf of your pool.

Register a Calidus key once (using a cold-key signature from your air-gapped machine), then use it freely as a hot key for governance tools, explorer profiles, and dApp interactions — without the cold key ever leaving the air gap.

See [Calidus Keys](../../operator-tools/calidus-keys) for setup instructions.

## Key points

- **One vote per proposal per pool.** Submitting a second vote overwrites the first.
- **Many proposals per transaction.** One vote file per governance action, all of them in a single transaction, signed once with your cold key. Use it when several actions are live so you unlock your cold key once instead of once per proposal.
- **Votes expire with the proposal.** Proposals expire after a set number of epochs if the ratification threshold is not met.
- **No vote = implicit no.** Non-participating stake is excluded from the yes count but included in the total, which drags the ratification rate down. Delegate to `alwaysAbstain` to opt out genuinely.
- **Cold key security.** Your cold key is your pool's most sensitive credential. Never expose it on an internet-connected machine.

## Further reading

- [Submitting votes (cardano-cli full reference)](/docs/developers/curriculum/staking-governance/vote-and-propose#vote-on-an-action)
- [Governance queries](/docs/developers/curriculum/staking-governance/governance-operations#query-governance-state)
- [CIP-1694 specification](https://cips.cardano.org/cip/CIP-1694)
- [Governance apps](https://cardano.org/apps/?tags=governance)
