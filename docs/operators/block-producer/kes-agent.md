---
id: kes-agent
title: KES Agent
sidebar_label: KES Agent
description: Run the KES agent to keep your KES signing key out of persistent storage and achieve forward secrecy on your block producer.
---

By default, `cardano-node` reads the KES signing key directly from disk. The KES agent is a separate process that holds the signing key in mlocked RAM instead — it never touches persistent storage. When the agent evolves the key at the start of each KES period, the previous evolution is deleted from memory. An attacker who later compromises the host cannot recover past signing keys.

KES agent support was introduced in `cardano-node` 10.7.1.

:::note System hardening
For the forward secrecy guarantee to hold, the signing key must not reach disk through other paths. Before running the KES agent, disable swap, hibernation, and core dumps on the block producer host. See the [KES agent guide](https://github.com/IntersectMBO/kes-agent/blob/master/doc/guide.markdown) for full hardening recommendations.
:::

## Setup

Install `kes-agent` and `kes-agent-control` from the [kes-agent releases](https://github.com/IntersectMBO/kes-agent/releases).

The agent needs `cold.vkey` on the block producer to validate op certs before activating new keys. Transfer it from the air-gapped machine — it is a public key and safe to copy to the block producer.

Create `/run/kes-agent` for the agent at each boot. Restrict the service socket to the agent and node accounts, and the control socket to the agent and its administrators. The service socket delivers the signing key.

### Configure KES timing on mainnet

`kes-agent` 1.4.0.0 [ignores the 20-second Byron slots](https://github.com/IntersectMBO/kes-agent/issues/109) when calculating the current KES period on mainnet. With the node's Shelley genesis file, the agent counts one-second slots from `systemStart` and can immediately discard a newly installed key as expired. The [source tagged `kes-agent-1.5.0.0`](https://github.com/IntersectMBO/kes-agent/blob/kes-agent-1.5.0.0/src/crypto/Cardano/KESAgent/KES/Evolution.hs#L56-L64) still uses a single slot length.

As a workaround, create `/etc/cardano/kes-agent-timing.json` for the agent only. Leave the node's genesis files unchanged. The [agent's JSON parser](https://github.com/IntersectMBO/kes-agent/blob/kes-agent-1.4.0.0/src/crypto/Cardano/KESAgent/KES/Evolution.hs#L26-L51) needs only the three fields below. The adjusted start time is the [Shelley transition time](https://forum.cardano.org/t/and-so-it-begins-reflections-on-this-first-shelley-epoch/37544) minus 4,492,800 seconds, so the first one-second slot has the correct slot number.

```json title="/etc/cardano/kes-agent-timing.json"
{
  "systemStart": "2020-06-07T21:44:51Z",
  "slotLength": 1,
  "slotsPerKESPeriod": 129600
}
```

These values are for mainnet only. For other networks, use the timing parameters for that network.

### Start the agent

For production, configure the [systemd service](https://github.com/IntersectMBO/kes-agent/tree/master/systemd) before generating the key. Switching from a foreground process to a service restarts the agent and loses its in-memory key.

On mainnet, set [`KES_AGENT_GENESIS_FILE`](https://github.com/IntersectMBO/kes-agent/blob/kes-agent-1.4.0.0/cli/AgentMain.hs#L362-L382) in [`/etc/kes-agent/kes-agent.env`](https://github.com/IntersectMBO/kes-agent/blob/kes-agent-1.4.0.0/systemd/etc/systemd/system/kes-agent.service#L4-L9), the environment file loaded by the upstream systemd unit.

```ini
KES_AGENT_GENESIS_FILE=/etc/cardano/kes-agent-timing.json
```

For a foreground test, run the agent directly.

```bash
kes-agent run \
  --service-address       /run/kes-agent/service.socket \
  --control-address       /run/kes-agent/control.socket \
  --cold-verification-key /etc/cardano/cold.vkey \
  --genesis-file          /etc/cardano/kes-agent-timing.json
```

Check that the node account can connect to the service socket. For the handbook's `cardano` account, `sudo -u cardano test -w /run/kes-agent/service.socket` should succeed.

## Key generation workflow

**On the block producer**, use an account with access to the control socket. Before generating a key, check the agent's clock.

```bash
kes-agent-control --control-address /run/kes-agent/control.socket info
```

Compare `Current KES period` with the [period calculated from a synced node](./block-producer-keys.md#step-2--determine-the-current-kes-period) on the same network. If they differ, check the host clock and the agent's timing file. Only proceed when the periods agree.

Generate the staged key. Only the verification key is written to disk — the signing key stays in mlocked RAM:

```bash
kes-agent-control \
  --control-address /run/kes-agent/control.socket \
  gen-staged-key \
  --kes-verification-key-file kes.vkey
kes-agent-control --control-address /run/kes-agent/control.socket info
```

Record the `VerKey` under **Staged KES SignKey**. Transfer `kes.vkey` to the air-gapped machine, then follow [Deployment](./deployment.md#issue-the-operational-certificate) through the file permissions step. On first setup, also transfer `vrf.skey`. Install `node.cert` in the running agent before starting the node:

```bash
kes-agent-control --control-address /run/kes-agent/control.socket install-key \
  --opcert-file /run/secrets/node.cert
kes-agent-control --control-address /run/kes-agent/control.socket info
```

Check that `install-key` succeeds. Under **Installed KES SignKey**, verify the new `OpCert number` and `VerKey` against the issued certificate number and the staged key. A failed installation can leave the previous key installed and discard the staged key.

If a standalone agent restarts, the certificate alone cannot restore the lost signing key. You need a backup agent or a new key and certificate. Plan for [recovery](https://github.com/IntersectMBO/kes-agent/blob/master/doc/guide.markdown#restart--recovery) before switching over.

## Node configuration

Replace `--shelley-kes-key` with `--shelley-kes-agent-socket` in your systemd unit:

```ini
ExecStart=/usr/local/bin/cardano-node run \
  --config        /etc/cardano/config.json \
  --topology      /etc/cardano/topology.json \
  --database-path /var/lib/cardano/db \
  --socket-path   /run/cardano/node.socket \
  --host-addr     0.0.0.0 \
  --port          6000 \
  --shelley-kes-agent-socket        /run/kes-agent/service.socket \
  --shelley-vrf-key                 /run/secrets/vrf.skey \
  --shelley-operational-certificate /run/secrets/node.cert
```

When switching from a key file, reload the systemd unit and restart the node as described in [Deployment](./deployment.md#configure-the-systemd-unit). For subsequent rotations, a connected node receives the new key without a restart.

### Verify delivery to the node

With `Consensus.KESAgent` tracing enabled at `Info`, look for a new `Consensus.KESAgent.ServiceClientReceivedKey` event in the node log after startup or rotation. This confirms that the node received a key. The [JSON event](https://github.com/IntersectMBO/ouroboros-consensus/blob/259e00754b326a1e645b94c084815aab7f3797c2/tracing/Ouroboros/Consensus/Tracing/Consensus.hs#L2376-L2377) omits the certificate number and verification key. Check the agent's installed `OpCert number` and `VerKey` using the [`info` command](#key-generation-workflow).

To confirm local block production, enable `Forge.Loop` tracing at `Info` and check for `Forge.Loop.ForgedBlock` at the next slot assigned to your pool.

## KES rotation

1. Run `gen-staged-key` on the block producer to generate a new key in the agent
2. Transfer `kes.vkey` to the air-gapped machine
3. [Check the certificate counter](./deployment.md#check-the-certificate-counter), issue the new op cert and transfer `node.cert` back to the block producer. [Set the file permissions](./deployment.md#set-file-permissions) and leave both `cardano-node` and `kes-agent` running.
4. Run `install-key` and `info` as in the [key generation workflow](#key-generation-workflow), then [verify delivery to the node](#verify-delivery-to-the-node).

The signing key never touches disk at any point in this process.

## Multi-agent setups

The KES agent supports backup agents and SSH socket forwarding for high-availability deployments where the agent runs on a separate host from the block producer. See the [KES agent guide](https://github.com/IntersectMBO/kes-agent/blob/master/doc/guide.markdown) for linear, ring, and web topologies.
