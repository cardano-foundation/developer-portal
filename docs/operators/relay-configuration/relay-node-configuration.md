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

## Limit repeated inbound connections with Fail2Ban (optional)

[Fail2Ban](https://manpages.ubuntu.com/manpages/jammy/man5/jail.conf.5.html) is one way to limit repeated inbound connections to your relay. You can also use [Reaction](https://reaction.ppom.me/) or [CrowdSec](https://docs.crowdsec.net/docs/log_processor/scenarios/intro/) to detect frequent reconnects in the relay's logs and block the source IP, or use [nftables](https://netfilter.org/projects/nftables/manpage.html) to rate-limit connection attempts directly at the firewall.

This example uses two Fail2Ban rules (jails) to block an IP address on the relay's TCP port for one hour after 30 inbound connections in 30 seconds or 300 in 10 minutes.

Blocking frequent reconnects can reduce the load on your relay during a [distributed denial-of-service (DDoS) attack](https://www.cloudflare.com/learning/ddos/what-is-a-ddos-attack/).

### Log inbound connections

This example assumes the systemd service setup described in [Running cardano-node](../node/running-cardano.md#running-as-a-systemd-service). On Debian or Ubuntu, install Fail2Ban and its systemd journal support.

```bash
sudo apt-get install fail2ban python3-systemd
```

In `/etc/cardano/config.json`, add this entry inside the existing [`TraceOptions`](../monitoring/new-tracing-system/quick-start.md#node-side-configuration-of-new-tracing-traceoptions) object under `Configuration` → `HermodTracing`. Keep the other entries and separate them with commas.

```json
"Net.ConnectionManager.Remote.IncludeConnection": { "severity": "Debug" }
```

Restart one relay at a time. Check that new connections appear in the journal with a direction and a peer IP address.

```bash
sudo systemctl restart cardano-node
sudo journalctl -u cardano-node -f -o cat -g 'Remote.IncludeConnection'
```

Wait for an `Inbound` entry, then press Ctrl+C to stop following the journal. If none appear, check that the relay accepts incoming connections and that tracing sends logs to stdout.

These logs contain peer IP addresses. Restrict access and review your journal's [retention and rate limits](https://www.freedesktop.org/software/systemd/man/latest/journald.conf.html).

### Configure the filter and jails

Save the following filter as `/etc/fail2ban/filter.d/cnode-inbound.conf`. Keep the second pattern indented.

```ini title="/etc/fail2ban/filter.d/cnode-inbound.conf"
[INCLUDES]
before = common.conf

[Definition]
_daemon = cardano-node(?:-start)?
_ns = Net\.ConnectionManager\.Remote\.IncludeConnection
failregex = ^%(__prefix_line)s(?:\[[^]]*\])?\[[\w.-]+:%(_ns)s\]\([^)]+\)\s+TrIncludeConnection Inbound <ADDR>:\d+\s*$
            ^%(__prefix_line)s\{(?=.*"ns"\s*:\s*"%(_ns)s")(?=.*"provenance"\s*:\s*"Inbound").*"remoteAddress"\s*:\s*\{[^{}]*"addr(?:ess)?"\s*:\s*"<ADDR>"

[Init]
journalmatch = _SYSTEMD_UNIT=cardano-node.service
```

The two patterns match plain text and JSON logs. If you customized the systemd unit name or `SyslogIdentifier`, adjust `journalmatch` or `_daemon` respectively.

Save both jails below in `/etc/fail2ban/jail.d/cardano.local`. If your relay listens on a different port, replace `3001` in both jails.

```ini title="/etc/fail2ban/jail.d/cardano.local"
[cnode-burst]
enabled = true
filter = cnode-inbound
backend = systemd[journalflags=1]
port = 3001
protocol = tcp
bantime = 1h
bantime.increment = false
findtime = 30s
maxretry = 30

[cnode-flood]
enabled = true
filter = cnode-inbound
backend = systemd[journalflags=1]
port = 3001
protocol = tcp
bantime = 1h
bantime.increment = false
findtime = 10m
maxretry = 300
```

Use your relay's logs to tune the example values. Each jail counts connections from one IP address over a time window (`findtime`). When the count reaches `maxretry`, the jail blocks that IP for `bantime`. Peers behind the same public IP share the limit.

:::caution Before enabling bans
Consider adding dedicated, stable IP addresses for your own block producer and trusted relays to `ignoreip` in both jails. Avoid exempting an address shared with untrusted peers.

Check that your firewall action honors the relay port. An all-ports action or an enabled `recidive` jail can also block access to SSH.
:::

### Enable and verify the jails

Keep your existing SSH jail. Test the configuration, then load the new jails and check their status.

```bash
sudo fail2ban-client -t && sudo systemctl enable --now fail2ban && \
  sudo fail2ban-client reload
sudo fail2ban-client status cnode-burst
sudo fail2ban-client status cnode-flood
```

Run both `status` commands again after a few inbound connections. `Total failed` should increase in both jails. It counts matching connections, including successful ones.

**Repeat this check after each cardano-node upgrade.** If the log format changes and the filter stops matching inbound connections, update the regular expressions in `cnode-inbound.conf` and reload Fail2Ban.

To unblock a trusted peer, replace the example IP below and unban it in both jails.

```bash
sudo fail2ban-client set cnode-burst unbanip 192.0.2.10
sudo fail2ban-client set cnode-flood unbanip 192.0.2.10
```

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
