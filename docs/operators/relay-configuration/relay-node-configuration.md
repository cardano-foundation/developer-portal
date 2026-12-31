---
id: relay-node-configuration
title: Relay Node Configuration
sidebar_label: Relay Configuration
description: How to configure a Cardano relay node for stake pool operation.
---

A relay node accepts connections from the network and forwards blocks and transactions to your block producer. Restrict access to the block producer’s node port to your relays.

Before continuing, complete [Installing cardano-node](/docs/operators/node/installing-cardano-node) and download your network's configuration files as described in [Running cardano-node](/docs/operators/node/running-cardano).

:::tip Test on preprod first
Run through the full setup on the [Pre-Production testnet](/docs/developers/curriculum/start-building/networks-and-test-ada) before touching mainnet.
:::

## Relay topology

Your relay connects outward to:
- Your **block producer** — as a private `localRoots` entry, never advertised
- **Big ledger peers** — used for initial sync in Genesis mode via the published peer snapshot
- The **wider network** — via ledger peer discovery once synced

In your downloaded `topology.json`, replace only the `localRoots` array with the example below. Substitute your block producer’s address and port.

```json title="topology.json — localRoots value"
[
  {
    "accessPoints": [
      { "address": "192.0.2.10", "port": 6000 }
    ],
    "advertise": false,
    "hotValency": 1,
    "warmValency": 2,
    "trustable": true
  }
]
```

Key points:
- **`advertise: false`** on the block producer entry — its address must never be shared with the network.
- **`useLedgerAfterSlot`** should match the value in the official `topology.json` for your network. Do not set it to `-1` on a relay.
- Keep `peerSnapshotFile` unchanged and place the matching `peer-snapshot.json` beside `topology.json`.

See [Topology](/docs/operators/node/topology) for full field documentation, Genesis mode configuration, and peer connection targets.

## Mithril relay (optional, required for Mithril signing)

:::note
This section only applies if you are running a Mithril signer on your block producer to participate in Mithril snapshot certification. It is not required to operate a stake pool.
:::

The Mithril relay is a Squid forward proxy that runs on the Cardano relay machine. It routes traffic between the Mithril signer on your block producer and the external Mithril aggregator, keeping the block producer isolated from the public internet.

Key configuration points:

- **Listening port** — `3132` is recommended
- **Source restriction** — only the block producer's internal IP is allowed to connect
- **Destination restriction** — only HTTPS traffic to `*.mithril.network` is permitted
- **Header anonymization** — request headers are stripped to avoid disclosing information about the block producer
- **Caching** — disabled; the proxy only forwards traffic

After setting up the proxy, point the Mithril signer on the block producer at it by setting `RELAY_ENDPOINT=http://<relay-internal-ip>:3132` in the signer's environment.

For the complete setup including build commands, Squid configuration, and the systemd service unit, see [Set up the Mithril relay node](https://mithril.network/doc/manual/operate/run-signer-node/#set-up-the-mithril-relay-node) in the Mithril documentation.

**Further reading:**
- [Become a Mithril SPO](https://mithril.network/doc/manual/operate/become-mithril-spo)
- [Run a Mithril signer node](https://mithril.network/doc/manual/operate/run-signer-node)
