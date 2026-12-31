---
id: deployment
title: Block Producer Deployment
sidebar_label: Deployment
description: Issue the operational certificate and securely transfer credentials from your air-gapped machine to the block producer.
---

import CodeBlock from "@theme/CodeBlock";
import InstallCredentials from "!!raw-loader!@site/static/scripts/install-credentials.sh";

:::info version reference
This document was written in May 2026 with reference to cardano-node and cardano-cli v11
:::

This page covers issuing the operational certificate and securely moving credentials from your air-gapped machine to the block producer. Complete [Key Generation](/docs/operators/block-producer/block-producer-keys) first.

:::note Configuration management is out of scope
This page describes manual deployment steps suitable for a single operator managing a small number of nodes. Production operators running larger infrastructures typically manage configuration with dedicated tooling — [cardano-parts](https://github.com/input-output-hk/cardano-parts) (IOG's own Nix-based deployment framework), [sops-nix](https://github.com/Mic92/sops-nix) or [sops](https://github.com/getsops/sops) for secret management, Ansible, Puppet, or similar. Those workflows are out of scope here; consult the relevant project documentation.
:::

## Issue the operational certificate

The op cert is signed on the air-gapped machine using the cold key. You need the KES verification key — where it comes from depends on your setup:

- **Standard setup** — `kes.vkey` was generated in [Key Generation](/docs/operators/block-producer/block-producer-keys#step-1--generate-all-keys-on-the-air-gapped-machine)
- **KES agent** — export it from the running agent: see [KES Agent — key generation workflow](/docs/operators/block-producer/kes-agent#key-generation-workflow)

### Check the certificate counter

For a new pool's first certificate, use the `cold.counter` created with the cold keys. It starts at `0`. Skip to [Sign the certificate](#sign-the-certificate).

For rotation or recovery, query a **synced node** on the pool's network using a current or archived `node.cert` issued with the same cold key.

```bash
cardano-cli query kes-period-info --op-cert-file node.cert
```

`qKesNodeStateOperationalCertificateNumber` is the counter recorded on-chain. `qKesOnDiskOperationalCertificateNumber` is the number in the certificate you queried. [Praos accepts](https://github.com/IntersectMBO/ouroboros-consensus/blob/259e00754b326a1e645b94c084815aab7f3797c2/ouroboros-consensus-protocol/src/ouroboros-consensus-protocol/Ouroboros/Consensus/Protocol/Praos.hs#L648-L669) the recorded number or one higher.

- If the chain reports a number, use that number plus one. For example, if the chain shows `7` and the current certificate shows `8`, issue the replacement with `8` again. A block using `9` would be rejected.
- If the on-chain value is `null`, confirm the pool, network and sync status. If the pool has never minted a block, use `0`. If the result is unexpected, stop and investigate.

On the **air-gapped machine**, check the next issue number with `jq -r '.description' cold.counter`. Each `issue-op-cert` advances this file even if the pool never mints a block with the certificate.

If the number matches, keep the file and [sign the certificate](#sign-the-certificate). If the file is missing, shows no number or gives a different number, back up any existing `cold.counter`. Set `nextCounter` to the issue number determined above and recreate the file using the pool's cold verification key.

```bash
cardano-cli node new-counter \
  --cold-verification-key-file cold.vkey \
  --counter-value "${nextCounter:?Set nextCounter to the verified issue number}" \
  --operational-certificate-issue-counter-file cold.counter
```

### Sign the certificate

On your **air-gapped machine**, set `kesPeriod` to the number calculated in [Step 2 of Key Generation](/docs/operators/block-producer/block-producer-keys#step-2--determine-the-current-kes-period):

```bash
cardano-cli node issue-op-cert \
  --kes-verification-key-file kes.vkey \
  --cold-signing-key-file cold.skey \
  --operational-certificate-issue-counter-file cold.counter \
  --kes-period "${kesPeriod:?Set kesPeriod to the period from the synced node}" \
  --out-file node.cert
```

Back up the updated `cold.counter` alongside your cold signing key before transferring the hot credentials.

After transfer and before activation, run `cardano-cli query kes-period-info --op-cert-file node.cert` on the synced node using the new certificate. Verify the KES validity interval and both counter values. The CLI can report a counter error even when it exits with status `0`.

Reusing a number does not revoke the previous certificate. Ensure only one producer can forge for the pool.

## Securely transfer credentials to the block producer

For initial setup, copy the following files from the air-gapped machine to the block producer.

| File | Required without KES agent | Required with KES agent |
|------|:-:|:-:|
| `node.cert` | ✓ | ✓ |
| `vrf.skey` | ✓ | ✓ |
| `kes.skey` | ✓ | — (agent holds it) |

The cold key (`cold.skey`) and counter (`cold.counter`) **stay on the air-gapped machine**.

### Transfer methods

**Encrypted USB stick**

Write the credential files to a USB stick encrypted with LUKS or VeraCrypt. Mount it on the block producer, copy the files, then unmount and wipe the stick.

**magic-wormhole**

[magic-wormhole](https://github.com/magic-wormhole/magic-wormhole) transfers files end-to-end encrypted using a short human-pronounceable code. No shared secrets or SSH keys required. This is suitable for transfers between networked machines (e.g. a build host to the block producer), not from a true air-gapped machine:

```bash
# on the sending machine
wormhole send credentials.tar.gz.age  # encrypted as shown below

# on the block producer
wormhole receive  # enter the sender's code when prompted
```

**sops / age**

Encrypt the files with [age](https://github.com/FiloSottile/age) before moving them, using the block producer's public key:

```bash
# on the block producer — skip key generation if you already have this key
sudo install -d -m 700 /root/.age
sudo age-keygen -o /root/.age/key.txt
# copy only the public key to the air-gapped machine
sudo age-keygen -y /root/.age/key.txt
```

On the **air-gapped machine**, set `BP_PUBLIC_KEY` to the verified public key. In the `files` list, omit `kes.skey` when using the KES agent and omit `vrf.skey` during routine KES rotation. Transfer the archive only if the command succeeds and prints a SHA-256 checksum.

```bash
(
  set -euo pipefail
  files=(node.cert vrf.skey kes.skey)
  tar -czf - -- "${files[@]}" |
    age -r "${BP_PUBLIC_KEY:?Set the verified public age recipient}" -o credentials.tar.gz.age
  sha256sum credentials.tar.gz.age
)
```

Anyone with the [public recipient key](https://github.com/FiloSottile/age#usage) can encrypt a replacement archive. On the **block producer**, set `EXPECTED_SHA256` to the 64-character checksum printed on the air-gapped machine. Obtain it through a separate trusted channel.

Save <a href="/scripts/install-credentials.sh" download="install-credentials.sh">install-credentials.sh</a> once in a private directory on the block producer. Review the helper before using it. If `/run/secrets` already exists, check that root owns it, only root can write to it and both your account and `cardano` can traverse it.

<details>
<summary>Review install-credentials.sh</summary>

The helper verifies the checksum, decrypts the archive in a private temporary directory and reads the requested files with [GNU tar](https://www.gnu.org/software/tar/manual/html_node/Writing-to-Standard-Output.html). It checks that all requested files are nonempty before installing any of them.

<CodeBlock language="bash" title="install-credentials.sh">{InstallCredentials}</CodeBlock>

</details>

Copy `credentials.tar.gz.age` into the helper's directory. From that directory, run **one** command as your regular account. The helper always installs `/run/secrets/node.cert`.

| Task | Command |
|---|---|
| First setup with a KES key file | `bash install-credentials.sh "$EXPECTED_SHA256" vrf.skey kes.skey` |
| First setup with the KES agent | `bash install-credentials.sh "$EXPECTED_SHA256" vrf.skey` |
| Rotate a KES key file | `bash install-credentials.sh "$EXPECTED_SHA256" kes.skey` |
| Rotate with the KES agent | `bash install-credentials.sh "$EXPECTED_SHA256"` |

If installation fails, verify all the files and their permissions before reloading the node or activating the key. The helper replaces files one at a time.

[sops](https://github.com/getsops/sops) is a higher-level option that integrates with age, PGP, or cloud KMS and works well if you manage server secrets in a git repository.

Files in `/run` are temporary. Arrange to restore these credentials securely before the service starts after each reboot.

## Set file permissions

The `age` example above sets permissions during installation. If you copied the credentials manually, run only the commands for the files you transferred.

```bash
sudo chown cardano:cardano /run/secrets/node.cert
sudo chmod 444 /run/secrets/node.cert

sudo chown cardano:cardano /run/secrets/vrf.skey
sudo chmod 400 /run/secrets/vrf.skey

# Only when using a KES key file instead of the KES agent
sudo chown cardano:cardano /run/secrets/kes.skey
sudo chmod 400 /run/secrets/kes.skey
```

## Configure the systemd unit

Add the credential flags to the `ExecStart` line in `/etc/systemd/system/cardano-node.service`:

```ini
ExecStart=/usr/local/bin/cardano-node run \
  --config        /etc/cardano/config.json \
  --topology      /etc/cardano/topology.json \
  --database-path /var/lib/cardano/db \
  --socket-path   /run/cardano/node.socket \
  --host-addr     0.0.0.0 \
  --port          6000 \
  --shelley-kes-key                 /run/secrets/kes.skey \
  --shelley-vrf-key                 /run/secrets/vrf.skey \
  --shelley-operational-certificate /run/secrets/node.cert
```

If using the KES agent, replace `--shelley-kes-key /run/secrets/kes.skey` with `--shelley-kes-agent-socket /run/kes-agent/service.socket`.

Configure the [block producer topology](#block-producer-topology) below and restrict the node port to your relays before you reload and start:

```bash
sudo systemctl daemon-reload
sudo systemctl restart cardano-node
```

## Block producer topology

The block producer must not be reachable from the public internet. Replace the example addresses with your own relays and keep [peer sharing](../node/topology.md#peer-sharing) disabled.

Set `"trustable": true` on every relay group in the producer's `localRoots`. In Genesis mode, the producer can get stuck in `PreSyncing` if it connects to a relay that it does not trust.

```json
{
  "localRoots": [
    {
      "accessPoints": [
        { "address": "YOUR-RELAY-1-IP", "port": 3001 },
        { "address": "YOUR-RELAY-2-IP", "port": 3001 }
      ],
      "advertise": false,
      "hotValency": 2,
      "warmValency": 2,
      "trustable": true
    }
  ],
  "bootstrapPeers": null,
  "publicRoots": [],
  "useLedgerAfterSlot": -1
}
```
