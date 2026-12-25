---
id: going-to-production
title: Going to Production
sidebar_label: Going to production
description: "A checklist for taking a Cardano dApp from working on testnet to running on mainnet: testing, security, reliable transactions, optimization, and infrastructure."
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

Working on a testnet is not the same as being production-ready. Mainnet has real value, real users, and **irreversible** transactions. This page is a checklist for the jump: each item links to the canonical guide for that concern, so treat it as a map rather than a tutorial.

## 1. Test thoroughly

- **On-chain validators**: your validators are pure functions, so test them exhaustively with mock transactions. See [Testing](/docs/developers/curriculum/smart-contracts/testing), and use the fuzzer for property-based coverage ([Optimization](/docs/developers/curriculum/smart-contracts/advanced/optimization)).
- **Off-chain code**: test transaction building and submission too, with an in-memory emulator or devnet integration tests ([Local testing](/docs/developers/curriculum/start-building/local-testing)).
- **Rehearse on Preprod**: Preprod mirrors mainnet (same protocol parameters and epoch length). Do a full dry run of your user flow there before mainnet. See [Choose a network](/docs/developers/curriculum/start-building/networks-and-test-ada). Mainnet transactions cannot be reversed, so the burn-in happens here.

### Testnets are your staging environments

Mirror the staging progression you already use in web2, with the faucet as your Stripe test mode: valueless ADA to exercise real flows.

```mermaid
graph LR
    Dev[Local devnet\nseconds to iterate] --> Preview[Preview testnet\nnew features first, 1-day epochs]
    Preview --> Preprod[Preprod testnet\nproduction mirror, 5-day epochs]
    Preprod --> Mainnet[Mainnet\nreal ADA, real users]
    style Dev fill:#9E9E9E,color:#fff
    style Preview fill:#FF9800,color:#fff
    style Preprod fill:#2196F3,color:#fff
    style Mainnet fill:#4CAF50,color:#fff
```

For the fastest loop, run a [local devnet](/docs/developers/curriculum/start-building/local-testing#local-devnets). **Preview** receives protocol upgrades first (1-day epochs), best for testing new features. **Preprod** is the final rehearsal above. Get test ADA and explorer links from [Choose a network](/docs/developers/curriculum/start-building/networks-and-test-ada).

## 2. Secure it

- **Guard the vulnerability classes**: datum hijacking, double satisfaction, token forgery, resource exhaustion. See [Smart contract security](/docs/developers/curriculum/smart-contracts/security), and sharpen your eye on the [CTF](/docs/developers/curriculum/smart-contracts/security/ctf).
- **Get an audit**: for any contract holding meaningful value, a professional audit is standard practice before mainnet. Testing finds the bugs you thought of; audits find the ones you didn't. See [Audits](/docs/developers/curriculum/smart-contracts/security#audits) for the process and how to prepare.
- **Keep keys and secrets safe**: the frontend should only sign; build and submit on a backend ([frontend signs, backend submits](/docs/developers/curriculum/dapps/connect-a-wallet#frontend-signs-backend-builds-and-submits)). Never ship provider API keys in client-side code. Review [key & wallet security](/docs/developers/curriculum/fundamentals/core-concepts/wallets-and-keys#working-with-wallets-in-code). For backends that custody keys controlling real value, the operator cold-key playbook applies too: see the [secure transaction workflow](/docs/operators/security/secure-workflow) (build online, sign offline, submit online) and an [air-gapped environment](/docs/operators/security/air-gap).

## 3. Make transactions reliable

The most common production failure mode is a transaction rejected because an input was already spent or an indexer lagged.

- **Retry safely**: structure build → sign → submit so retries re-read chain state instead of replaying a stale UTxO. See [resilient submission](/docs/developers/curriculum/start-building/transaction-building#resilient-submission-retry-safe).
- **Chain multi-step flows**: build dependent transactions up front without waiting for confirmation between steps. See [transaction chaining](/docs/developers/curriculum/production/transaction-chaining) for the concept and [chaining transactions](/docs/developers/curriculum/start-building/transaction-building#chaining-transactions) for the code.
- **Handle errors structurally**: distinguish recoverable (stale input, provider hiccup) from terminal (insufficient funds) failures. See [Error handling](https://github.com/IntersectMBO/evolution-sdk).

### Harden your provider

A single managed API is a single point of failure, and chatty code can hit its rate limits. Two patterns fix this, and both rest on the same idea: a **provider is a pluggable data source behind a common interface**, so you can swap providers without touching transaction-building code.

- **Failover**: try the next provider when one errors, so a single outage doesn't take you down.
- **Caching**: memoize slow-changing reads (protocol parameters, asset metadata) for a short window to cut redundant calls.

Neither SDK ships failover, so you write it once. This helper does the same work with each provider in turn until one succeeds:

```typescript
async function withFailover<P, T>(
  providers: P[],
  work: (provider: P) => Promise<T>,
  timeoutMs = 15_000
): Promise<T> {
  const errors: unknown[] = []
  for (const provider of providers) {
    const timeout = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("Provider timed out")), timeoutMs)
    )
    try { return await Promise.race([work(provider), timeout]) }
    catch (error) { errors.push(error) }
  }
  throw new AggregateError(errors, "All providers failed")
}
```

Wrap the whole build, not a single read, so everything in the transaction comes from the same provider:

<Tabs groupId="sdk">
<TabItem value="evolution" label="Evolution" default>

```typescript
import { Assets, Client, mainnet } from "@evolution-sdk/evolution"

const seed = { mnemonic: process.env.WALLET_MNEMONIC!, accountIndex: 0 }
const clients = [
  Client.make(mainnet).withBlockfrost({
    baseUrl: "https://cardano-mainnet.blockfrost-m1.dmtr.host",
    projectId: process.env.BLOCKFROST_API_KEY!
  }).withSeed(seed),
  Client.make(mainnet).withKoios({
    baseUrl: "https://api.koios.rest/api/v1"
  }).withSeed(seed)
]

const tx = await withFailover(clients, (client) =>
  client
    .newTx()
    .payToAddress({ address: recipient, assets: Assets.fromLovelace(2_000_000n) })
    .build()
)
```

Pointing at your own indexer or node beyond the four built-in providers is an advanced, internal path.

</TabItem>
<TabItem value="mesh" label="Mesh">

```typescript
import { BlockfrostProvider, KoiosProvider, MeshTxBuilder } from "@meshsdk/core"

const providers = [
  new BlockfrostProvider(
    `https://${process.env.BLOCKFROST_API_KEY}.cardano-mainnet.blockfrost-m1.dmtr.host`
  ),
  new KoiosProvider("api") // "api" is Mainnet
]

const unsignedTx = await withFailover(providers, async (provider) =>
  new MeshTxBuilder({
    fetcher: provider,
    // Without this, Mesh falls back to built-in parameters when the provider cannot answer
    params: await provider.fetchProtocolParameters()
  })
    .txOut(recipient, [{ unit: "lovelace", quantity: "2000000" }])
    .changeAddress(address)
    .selectUtxosFrom(await provider.fetchAddressUTxOs(address))
    .complete()
)
```

To read from a private indexer, node, or GraphQL source, write your own provider. See Mesh's [custom provider](https://meshjs.dev/guides/custom-provider) and [production deployment](https://meshjs.dev/guides/production-deployment) guides.

</TabItem>
</Tabs>

## 4. Optimize

- **On-chain cost (ExUnits)**: smaller, faster validators mean lower fees and more headroom under the per-transaction and per-block limits. See [Optimization](/docs/developers/curriculum/smart-contracts/advanced/optimization) and the [execution-cost model](/docs/developers/curriculum/smart-contracts/choose-a-language#what-you-pay-for-execution-costs).
- **Off-chain efficiency**: coin selection and change management affect transaction size and UTxO fragmentation. See [Performance](https://github.com/IntersectMBO/evolution-sdk).

## 5. Choose your infrastructure

Decide how your dApp will read and submit to the chain: a hosted query API (fastest to ship) or infrastructure you run (most control). [Connecting to the chain](/docs/developers/curriculum/production/connecting-to-the-chain) maps the options and the axes to decide by; [use a provider](/docs/developers/curriculum/production/use-a-provider) and [self-hosting](/docs/developers/curriculum/production/self-hosting) set up whichever you choose.

## 6. Smooth the on-ramp

Production also means users who may not have a wallet or any ADA. Lower the barrier:

- **Wallet-as-a-Service**: let users create a non-custodial wallet with social login ([connect a wallet](/docs/developers/curriculum/dapps/connect-a-wallet#no-browser-extension-wallet-as-a-service)).
- **Transaction sponsorship**: pay fees on behalf of users so they can transact before holding ADA ([sponsored transactions](/docs/developers/curriculum/dapps/sponsored-transactions)).

## Checklist

- [ ] Validators and off-chain code covered by tests; full flow rehearsed on Preprod
- [ ] Security reviewed; audit done for value-bearing contracts
- [ ] Frontend signs only; provider keys server-side
- [ ] Transactions are retry-safe; errors handled by category
- [ ] On-chain and off-chain paths optimized within limits
- [ ] Infrastructure chosen (managed vs self-hosted) and load-appropriate
- [ ] Onboarding path decided (browser wallet, WaaS, sponsorship)

## Next steps

- [Connecting to the chain](/docs/developers/curriculum/production/connecting-to-the-chain): pick your stack with the full map in view
- [Ship to Production overview](/docs/developers/curriculum/production/overview): the Scale arc, if production load needs Hydra or batching
