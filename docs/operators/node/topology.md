---
id: topology
title: Topology
sidebar_label: Topology
sidebar_position: 5
description: Overview and configuration of cardano-node topology and peer discovery.
keywords: [Get-started, run the node, installation, networking, p2p, peer to peer, cardano-node, cardano node]
---

The topology file tells `cardano-node` where to find peers. It specifies local roots (peers to always stay connected to), a syncing strategy (bootstrap peers or a Genesis snapshot), public roots as fallbacks, and when to switch to ledger-based peer discovery.

## Topology file reference

This example shows a mainnet relay in Genesis mode. Start with the [published topology and peer snapshot](./running-cardano.md#networks-and-configuration-files) for your network. Keep the published `peerSnapshotFile` and `useLedgerAfterSlot` values. In `localRoots`, use your block producer’s address and port.

```json
{
  "localRoots": [
    {
      "accessPoints": [
        { "address": "192.0.2.10", "port": 6000 }
      ],
      "advertise": false,
      "hotValency": 1,
      "warmValency": 2,
      "trustable": true,
      "behindFirewall": false,
      "diffusionMode": "InitiatorAndResponder"
    }
  ],
  "bootstrapPeers": [
    { "address": "backbone.cardano.iog.io",               "port": 3001 },
    { "address": "backbone.mainnet.cardanofoundation.org", "port": 3001 }
  ],
  "peerSnapshotFile": "peer-snapshot.json",
  "publicRoots": [
    {
      "accessPoints": [],
      "advertise": false
    }
  ],
  "useLedgerAfterSlot": 200620811
}
```

The published topology also includes `bootstrapPeers` for Praos mode. In [Genesis mode](#ouroboros-genesis), the node ignores them.

### Local roots

Local roots are peers the node tries to keep as hot or warm connections — typically your own relays (for the block producer) or your block producer (for relays). Set `advertise` to `false` to keep their addresses out of peer sharing.

| Field | Description |
|-------|-------------|
| `hotValency` | Number of hot (active) connections to maintain from this group. The deprecated `valency` field is an alias. |
| `warmValency` | Target number of established connections, including hot peers. Defaults to `hotValency`. Where enough peers are available, setting `warmValency` to `hotValency + 1` allows for a backup ready for promotion. |
| `advertise` | Whether to share this peer's address via peer sharing. Set `false` for your block producer. |
| `trustable` | Marks this local root group as trusted for bootstrap synchronization and `LocalRootsOnly` mode. Defaults to `false`. |
| `behindFirewall` | If `true`, the node will not initiate connections to these peers — they must connect in. Available since `cardano-node 10.7`. Default `false`. |
| `diffusionMode` | `"InitiatorAndResponder"` (default) or `"InitiatorOnly"`. Available since `cardano-node 10.2`. Overrides `DiffusionMode` in `config.json` for peers in this group only. |

:::tip Block producer topology
Your [block producer](../block-producer/deployment.md#block-producer-topology) must connect **only** to your own relays. Set `"useLedgerAfterSlot": -1` and `"bootstrapPeers": null` in its topology and leave `publicRoots` empty. Omit `peerSnapshotFile` and keep [peer sharing](#peer-sharing) disabled.

With these settings, the node uses [`LocalRootsOnly` mode](https://github.com/IntersectMBO/ouroboros-network/blob/9ab031737294234d46656eed750c9a8159abc93a/cardano-diffusion/lib/Cardano/Network/PeerSelection/Governor/Types.hs#L84-L92). Every established peer must be a trusted local root for Genesis sync to progress. Set `"trustable": true` on each group of your own relays.
:::

**Reloading topology without restarting:** send `SIGHUP` to the node process. For the [systemd setup](./running-cardano.md#running-as-a-systemd-service) described in this guide, run:

```bash
sudo systemctl reload cardano-node.service
```

This re-reads the topology file, restarts DNS resolution, and reloads block forging credentials. If credential files are missing, restore them and reload again. Before reloading a standby producer, stop the original producer to avoid both forging at once.

### Ledger peers and public roots

`useLedgerAfterSlot` controls when the node switches to discovering peers from the ledger stake distribution. Before that slot it uses `publicRoots` (or `bootstrapPeers`, if configured). Set to `-1` to disable ledger peer discovery entirely.

`publicRoots` are fallback peers used before `useLedgerAfterSlot` is reached or when ledger peers are unavailable.

**Big ledger peers** are the subset of ledger peers whose pools collectively hold 90% of total stake. They are used preferentially during Genesis sync due to their stronger economic incentive to remain honest.

## Syncing strategy

### Bootstrap peers — Praos mode

In Praos mode, the node uses a fixed list of trusted relays from the founding organizations to sync before it has enough chain state to discover peers from the ledger on its own. This is the `bootstrapPeers` list.

```json
"bootstrapPeers": [
  { "address": "backbone.cardano.iog.io",               "port": 3001 },
  { "address": "backbone.mainnet.cardanofoundation.org", "port": 3001 }
]
```

Set `"bootstrapPeers": null` to disable. When enabled, the node requires at least one trustable peer source — either a non-empty `bootstrapPeers` list or a local root group with `"trustable": true` — or it will refuse to start.

The node traces two sync states:

- **`TooOld`** — the node's chain is more than 20 minutes behind. The node disconnects from all non-trusted peers and syncs only from bootstrap peers and trustable local roots.
- **`YoungEnough`** — the node is caught up and connects to the wider network normally.

### Ouroboros Genesis — trustless sync {#ouroboros-genesis}

Ouroboros Genesis is a trustless syncing protocol that supersedes bootstrap peers. The published mainnet, preprod and preview configurations use Genesis mode.

In the enveloped `config.json`, check this setting under `Configuration.Consensus`:

```json
"ConsensusMode": "GenesisMode"
```

In Genesis mode the node ignores `bootstrapPeers`. The published topology points to a peer snapshot:

```json
"peerSnapshotFile": "peer-snapshot.json"
```

To generate a replacement snapshot, query a fully synced node on the same network:

```bash
cardano-cli query ledger-peer-snapshot --out-file peer-snapshot.json
```

The snapshot contains big ledger peers at a specific slot. Check that `Point.blockPointSlot` is at least `useLedgerAfterSlot` before installing the snapshot.

## Peer connection targets

Peer targets are set under `Configuration.Network` in the enveloped `config.json`. Check your effective targets with `cardano-node config resolve --config config.json --topology topology.json`. Example deadline targets:

```json
{
  "DeadlineTargetNumberOfRootPeers": 60,
  "DeadlineTargetNumberOfActivePeers": 20,
  "DeadlineTargetNumberOfEstablishedPeers": 30,
  "DeadlineTargetNumberOfKnownPeers": 150,
  "DeadlineTargetNumberOfActiveBigLedgerPeers": 5,
  "DeadlineTargetNumberOfEstablishedBigLedgerPeers": 10,
  "DeadlineTargetNumberOfKnownBigLedgerPeers": 15
}
```

These **deadline targets** apply when the node considers itself caught up. In Praos mode they are always in effect; in Genesis mode they apply once the node has synced.

**Constraint:** `known >= established >= active >= 0` must hold for both the regular and big-ledger sets, or the node will fail to start.

| Target | Description |
|--------|-------------|
| `DeadlineTargetNumberOfActivePeers` | Hot connections to local roots, ledger/public root peers, and peer-sharing peers (excludes big ledger peers). Should be at least the number of hot local roots configured in the topology file. |
| `DeadlineTargetNumberOfEstablishedPeers` | Warm + hot connections (same peer set as above). |
| `DeadlineTargetNumberOfKnownPeers` | Cold + warm + hot connections (same peer set). |
| `DeadlineTargetNumberOfActive/Established/KnownBigLedgerPeers` | Same three tiers, but for big ledger peers specifically. |
| `DeadlineTargetNumberOfRootPeers` | Minimum known peers filled from local roots and ledger/public roots before peer sharing is used to fill the rest. |

When using bootstrap peers, all targets must be large enough to accommodate the full bootstrap peer list.

### Peer sharing

Peer sharing lets nodes exchange peer addresses with each other, helping the network self-heal and fill peer slots without relying solely on ledger-registered nodes.

`PeerSharing` defaults to `true` on relays and `false` when the node is started with block production credentials. An explicit setting under `Configuration.Network` in `config.json` overrides this default.

Peer sharing has two levels of permission before an address is disclosed:

- **Node level** — peer sharing must be enabled for the node to respond to peer sharing requests.
- **Per-peer level** — `advertise: true` must be set on a local root entry for that peer's address to be shareable. The remote node must also consent during the handshake.

Both conditions must hold for an address to be shared. Set `advertise: false` for your block producer and any private infrastructure.

:::note
Peer sharing is an organic discovery mechanism on top of ledger peers and local roots — it is not a replacement for them. If your node has spare peer capacity after filling ledger and root peers, peer sharing fills the remainder up to `DeadlineTargetNumberOfKnownPeers`.
:::

For good block propagation, relays benefit from connections to peers distributed globally. Consider [arranging reciprocal local root connections](https://forum.cardano.org/c/staking-delegation/156) with operators in under-represented regions (South America, Asia Pacific). Do **not** mark these peers as `trustable` — that designation is only for your own infrastructure.

### Genesis sync targets

These targets apply when a Genesis relay falls behind. A block producer in `LocalRootsOnly` mode uses its trusted relays for sync and does not need to meet the big ledger peer minimum.

```json
{
  "SyncTargetNumberOfRootPeers": 0,
  "SyncTargetNumberOfActivePeers": 5,
  "SyncTargetNumberOfEstablishedPeers": 10,
  "SyncTargetNumberOfKnownPeers": 150,
  "SyncTargetNumberOfActiveBigLedgerPeers": 30,
  "SyncTargetNumberOfEstablishedBigLedgerPeers": 40,
  "SyncTargetNumberOfKnownBigLedgerPeers": 100,
  "MinBigLedgerPeersForTrustedState": 5
}
```

During sync, the node bulk-downloads and validates blocks from big ledger peers. `SyncTargetNumberOfActiveBigLedgerPeers` should not be a small number — Ouroboros Genesis guarantees convergence to the honest chain as long as at least one active peer is honest. If active big ledger peers drop below `MinBigLedgerPeersForTrustedState`, the node pauses until enough connections are re-established.

The sync targets must independently satisfy `known >= established >= active >= 0`.

Once the node deems itself caught up, it transitions back to the deadline targets.

:::note Small or private networks
The sync targets above are mainnet-scale.
On a small or private network (for example a testnet with a handful of relays) they cannot be met, and the node stays in `PreSyncing`: `MinBigLedgerPeersForTrustedState` (default 5) is never reached, so the node never enters the trusted state that releases sync.

Lower `MinBigLedgerPeersForTrustedState` to at most the number of big ledger peers the network has, and lower the big-ledger sync targets to match.
Lowering `SyncTargetNumberOfActiveBigLedgerPeers` alone is not enough: `MinBigLedgerPeersForTrustedState` is the gate.

```json
{
  "MinBigLedgerPeersForTrustedState": 1,
  "SyncTargetNumberOfActiveBigLedgerPeers": 1,
  "SyncTargetNumberOfEstablishedBigLedgerPeers": 1,
  "SyncTargetNumberOfKnownBigLedgerPeers": 1
}
```

This weakens the Genesis guarantee, which relies on a larger active big-ledger set, so use it only on networks you control.
Keep `known >= established >= active >= 0`, and raise the values to match your real peer pool.
:::

### Binding addresses and IPv6 reachability

`--host-addr` and `--host-ipv6-addr` are command-line options, not `config.json` fields:

```bash
cardano-node run --host-addr 0.0.0.0 --host-ipv6-addr ::
```

They set the local addresses the node binds its listening sockets to.
`--host-ipv6-addr` also selects the DNS lookup family: without it the node resolves only A records, so peers given as domain names never yield IPv6 addresses.

Neither option gates outbound connections to literal IPv6 addresses.
If a Genesis peer snapshot lists a peer by its IPv6 address, the node dials it whether or not `--host-ipv6-addr` is set.
On a host with no IPv6 route that dial fails with `Network is unreachable`.

:::tip Diagnostic
If `Net.ConnectionManager.Remote.ConnectError` reports `Network is unreachable` for IPv6 peers, check your host’s IPv6 routing.
:::
