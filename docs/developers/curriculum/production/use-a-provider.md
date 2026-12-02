---
id: use-a-provider
title: Use a Provider
sidebar_label: Use a provider
description: "Set up a hosted Cardano query API with one skeleton for Demeter, Koios, and Nexus: create access, find your network's endpoint, make a first request, wire your SDK, and know the limits."
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

A [query API](/docs/developers/curriculum/production/connecting-to-the-chain#query-apis) is the fastest way to serve your application the chain: someone else runs the node and the indexer, and your SDK points at a URL. The three documented here are directly comparable, they answer the same REST-shaped reads and accept the same transaction submissions, so this page sets all three up with one identical skeleton: create access, find your network's endpoint, make a first raw request, point your SDK at it, and know the limits. Pick one tab and the rest of the curriculum works the same; switching later is a configuration change.

The differences that matter are operational, not functional: who operates it, how access is granted, and how usage is limited. Where they genuinely differ, the tabs say so.

:::warning Keep keys server-side
An API key identifies and bills *you*. Store it in an environment variable on your backend, never commit it, and never ship it in client-side code, where anyone can read it. The [frontend signs, backend submits](/docs/developers/curriculum/dapps/connect-a-wallet#frontend-signs-backend-builds-and-submits) pattern exists partly for this reason. Where a Demeter key sits in the host name, as in the Mesh example below, the whole URL is the secret.
:::

## Create access

<Tabs groupId="provider">
<TabItem value="demeter" label="Demeter" default>

Sign up at [console.demeter.run](https://console.demeter.run/) and create a **Blockfrost** port, selecting the network. Each port serves **one network**, and its page shows its API key. The port is a Blockfrost-compatible API, so the Blockfrost providers of the SDKs work against it. Use this tab for code written against [Blockfrost, which is shutting down](https://blog.blockfrost.io/blockfrost-is-shutting-down/).

</TabItem>
<TabItem value="koios" label="Koios">

Nothing to create for basic use: Koios is a community-run cluster and its **public tier needs no key**. For higher limits, generate a free auth token from your [Koios profile](https://koios.rest/) and send it as a `Authorization: Bearer <token>` header. The same token works across networks.

</TabItem>
<TabItem value="nexus" label="Nexus">

Sign up at [nexus.gerowallet.io](https://nexus.gerowallet.io/) and create an API key. Each key is scoped to **one chain and one network** (e.g. Cardano Preprod), so you make a key per chain and network you call; it starts with `nxs_`.

</TabItem>
</Tabs>

## Network endpoints

Each network has its own base URL, and your access is scoped to the network you set it up for (Koios excepted: same token everywhere, different URL per network).

<Tabs groupId="provider">
<TabItem value="demeter" label="Demeter" default>

| Network | Base URL |
| --- | --- |
| Mainnet | `https://cardano-mainnet.blockfrost-m1.dmtr.host` |
| Preprod | `https://cardano-preprod.blockfrost-m1.dmtr.host` |
| Preview | `https://cardano-preview.blockfrost-m1.dmtr.host` |

Paths start at the root, so the latest block is `/blocks/latest`.

</TabItem>
<TabItem value="koios" label="Koios">

| Network | Base URL |
| --- | --- |
| Mainnet | `https://api.koios.rest/api/v1` |
| Preprod | `https://preprod.koios.rest/api/v1` |
| Preview | `https://preview.koios.rest/api/v1` |

</TabItem>
<TabItem value="nexus" label="Nexus">

One base URL for every network; the network comes from your key's scope (and is accepted as a `?network=` query):

| Base URL | Network query |
| --- | --- |
| `https://nexus.gerowallet.io/api` | `CARDANO_MAINNET` · `CARDANO_PREPROD` · `CARDANO_PREVIEW` |

</TabItem>
</Tabs>

## Your first request

The same request three ways: ask for the chain tip (or latest block) with your key where the provider reads it. A JSON answer means access, endpoint, and network line up.

<Tabs groupId="provider">
<TabItem value="demeter" label="Demeter" default>

Authentication is the `project_id` header, the one Blockfrost clients send:

```bash
curl -H "project_id: $BLOCKFROST_API_KEY" \
  https://cardano-preprod.blockfrost-m1.dmtr.host/blocks/latest
```

```json
{
  "time": 1796218471,
  "height": 5481590,
  "hash": "02157cb75753e4d1ac633e8096f023401f669f485e31df1096300ae4a2b0876f",
  "slot": 140535271,
  "epoch": 329,
  "tx_count": 5,
  "fees": "1826840"
}
```

A library that cannot set a header can carry the key as the first part of the host name instead: `https://yourKey.cardano-preprod.blockfrost-m1.dmtr.host`.

</TabItem>
<TabItem value="koios" label="Koios">

No header needed on the public tier:

```bash
curl https://preprod.koios.rest/api/v1/tip
```

```json
[
  {
    "hash": "3448481b954a5e90adafc8c16784e787e73acb0aaead2ca13902b2172f3047a5",
    "epoch_no": 304,
    "abs_slot": 129752219,
    "block_no": 4997788,
    "block_time": 1785435419
  }
]
```

Koios is built on [PostgREST](https://postgrest.org/), so every endpoint supports column selection, filtering, ordering, and paging through query parameters; the [API usage guide](https://api.koios.rest/#overview--api-usage) covers the syntax.

</TabItem>
<TabItem value="nexus" label="Nexus">

Authentication is the `X-Api-Key` header:

```bash
curl -H "X-Api-Key: $NEXUS_API_KEY" \
  https://nexus.gerowallet.io/api/blocks/latest
```

A JSON block is returned. The same key format and base URL also serve Bitcoin and Midnight endpoints and Cardano market data.

</TabItem>
</Tabs>

## Point your SDK at it

You will rarely call the REST API directly: the SDK's provider does it behind the [interface](/docs/developers/curriculum/production/connecting-to-the-chain#a-provider-is-an-interface-not-just-a-service) you already use. Configure the one you set up (base URL and network must match your key):

<Tabs groupId="sdk">
<TabItem value="evolution" label="Evolution" default>

```typescript
import { preprod, Client } from "@evolution-sdk/evolution"

// Demeter (Blockfrost-compatible API)
const bf = Client.make(preprod).withBlockfrost({
  baseUrl: "https://cardano-preprod.blockfrost-m1.dmtr.host",
  projectId: process.env.BLOCKFROST_API_KEY!
})

// Koios
const koios = Client.make(preprod).withKoios({ baseUrl: "https://preprod.koios.rest/api/v1" })
```

</TabItem>
<TabItem value="mesh" label="Mesh">

```typescript
import { BlockfrostProvider, KoiosProvider } from "@meshsdk/core"

// Demeter (Blockfrost-compatible API). Mesh sends no key header
// to a custom URL, so the key goes in the host name
const apiKey = process.env.BLOCKFROST_API_KEY
const bf = new BlockfrostProvider(
  `https://${apiKey}.cardano-preprod.blockfrost-m1.dmtr.host`
)

// Koios, pass the network
const koios = new KoiosProvider("preprod")
```

</TabItem>
</Tabs>

Every query and submission from [Query the chain](/docs/developers/curriculum/start-building/query-the-chain) runs unchanged on any of the three.

## Limits

<Tabs groupId="provider">
<TabItem value="demeter" label="Demeter" default>

A free port serves 5 requests per second, with paid plans above it; current numbers are on [demeter.run/pricing](https://demeter.run/pricing). To keep a project free, [enroll it](https://demeter.run/free-tier) within 30 days of creating it. Demeter reviews each enrollment and suspends the ports of a project that is not enrolled. Beyond this API, the same project can hold Ogmios, Kupo, and UTxO RPC ports.

</TabItem>
<TabItem value="koios" label="Koios">

The public tier carries shared rate limits that protect the community cluster; an auth token raises them. Review the [limits](https://api.koios.rest/#overview--limits) before you integrate. Response times can vary by instance, since the cluster is served by independent community operators.

</TabItem>
<TabItem value="nexus" label="Nexus">

Access is gated by your subscription tier, and each key is scoped to one chain and one network — a request whose network disagrees with the key is rejected. Extras such as market data and IPFS are addon-gated. Current tiers and addons are on [nexus.gerowallet.io](https://nexus.gerowallet.io).

</TabItem>
</Tabs>

## The full references

Each provider's own documentation is the authority on its endpoints:

- **Demeter**: [demeter.run/docs/blockfrost](https://demeter.run/docs/blockfrost) for hosts, authentication, and limits; the endpoints it serves are in the [Mini-Blockfrost reference](https://docs.txpipe.io/dolos/apis/minibf), a subset of the Blockfrost API
- **Koios**: [api.koios.rest](https://api.koios.rest/), every endpoint with a runnable sample query
- **Nexus**: [nexus.gerowallet.io/docs](https://nexus.gerowallet.io/docs), covering Cardano, Bitcoin, and Midnight plus market data; a typed client is published as [`@adlabs/nexus`](https://www.npmjs.com/package/@adlabs/nexus)

## The same APIs, self-hosted

Two of the three APIs can run on infrastructure you own, so outgrowing a hosted tier does not mean leaving the API behind:

- **The Blockfrost-compatible API**: [Dolos](https://docs.txpipe.io/dolos) serves Mini-Blockfrost from a data node you run, set up on the [self-hosting](/docs/developers/curriculum/production/self-hosting) page. The full backend ([blockfrost-backend-ryo](https://github.com/blockfrost/blockfrost-backend-ryo)) and its [OpenAPI spec](https://github.com/blockfrost/openapi) are open source and run against your own node and db-sync.
- **Koios**: the [guild-operators suite](https://cardano-community.github.io/guild-operators/Build/grest/) deploys a full gRest instance (node, db-sync, PostgREST, HAProxy) with the same API, removing shared rate limits; you can also [contribute the instance back](https://github.com/cardano-community/koios-artifacts/tree/main/topology) to the community cluster.

Running your own serving layer, in these shapes and lighter ones, is the [self-hosting](/docs/developers/curriculum/production/self-hosting) page.

## Harden it for production

One hosted API is a single point of failure, and chatty code hits rate limits. Because every provider implements the same interface, failover and caching are composition, not migration: see [harden your provider](/docs/developers/curriculum/production/going-to-production#harden-your-provider) for the pattern in both SDKs.

## Next steps

- [Self-hosting](/docs/developers/curriculum/production/self-hosting): the same two workflows served from infrastructure you run
- [Going to production](/docs/developers/curriculum/production/going-to-production): the pre-mainnet checklist, including provider hardening
- [Builder Tools](/tools/?tags=api): the hosted providers in full, beyond the three set up here
