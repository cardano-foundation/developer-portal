---
id: monitoring-prometheus-grafana
title: Monitoring with Prometheus and Grafana
sidebar_label: Prometheus & Grafana monitoring
description: Set up cardano-tracer, Prometheus, and Grafana to monitor Cardano nodes with the new tracing system.
keywords: [monitoring, Grafana, Prometheus, cardano-tracer, tracing, metrics, SPO, stake pool]
---

This guide sets up end-to-end monitoring for a Cardano stake pool using the new tracing system (Node 10.2+): nodes forward metrics to `cardano-tracer`, which exposes a Prometheus endpoint, which Grafana visualizes.

:::note
The new tracing system is the default since **Node 10.2**. The examples use the enveloped configuration in **Node 11.2.4**. The node can also expose metrics directly on port 12798 through `PrometheusSimple`.
:::

## Architecture

```mermaid
flowchart LR
    R1["relay-1"] -->|"Unix socket over SSH tunnel"| TRACER
    R2["relay-2"] --> TRACER
    BP["block-producer"] --> TRACER
    TRACER["cardano-tracer<br/>exposes /metrics per node"] --> PROM["Prometheus"] --> GRAF["Grafana"]
```

`cardano-tracer` acts as an aggregator: one process collects traces and metrics from all your nodes, and exposes them via a single Prometheus HTTP endpoint. Prometheus scrapes that endpoint, and Grafana queries Prometheus.

This example uses SSH tunnels for remote nodes. You can also use [direct TCP forwarding](./new-tracing-system/quick-start.md#forwarding-over-tcp) over a trusted private network. The forwarding protocol provides no authentication or encryption.

## Prerequisites

- Cardano nodes running Node 10.2+ (new tracing system enabled by default)
- A monitoring machine (can be one of your relays, or a dedicated host)
- `cardano-tracer` binary — build it alongside `cardano-node`:

```shell
# Cabal
cabal build cardano-tracer && cabal install cardano-tracer --installdir=$HOME/.local/bin --overwrite-policy=always

# Nix
nix build github:IntersectMBO/cardano-node#cardano-tracer
cp result/bin/cardano-tracer $HOME/.local/bin/
```

## Step 1 — Configure each node

In `config.json`, check the `Forwarder` and `EKGBackend` backends and set a node name. Merge these fields into `Configuration.HermodTracing`, preserving other backends (including `Stdout`) and namespace settings:

```json
{
  "TraceOptionNodeName": "relay-1",
  "TraceOptions": {
    "": {
      "severity": "Notice",
      "detail": "DNormal",
      "backends": [
        "EKGBackend",
        "Forwarder"
      ]
    }
  }
}
```

Set `TraceOptionNodeName` to a unique, descriptive name for each node (`relay-1`, `relay-2`, `block-producer`, etc.). This becomes the path component in the Prometheus endpoint URL and the `node_name` label in Prometheus.

Then add the tracer socket flag to your node's startup command:

```shell
cardano-node run \
  ... \
  --tracer-socket-path-connect /run/cardano-tracer/tracer.sock
```

:::caution
Enable `Forwarder` only when `cardano-tracer` is running and reachable. If traces accumulate without being consumed, the node buffers them in RAM. The buffer is bounded, but sustained disconnection will increase memory usage.
:::

## Step 2 — Configure cardano-tracer

On your **monitoring machine**, create `/etc/cardano/tracer-config.json`. Ensure `/run/cardano-tracer` exists at each boot and is writable by the tracer user.

```json
{
  "networkMagic": 764824073,
  "network": {
    "tag": "AcceptAt",
    "contents": "/run/cardano-tracer/tracer.sock"
  },
  "logging": [
    {
      "logRoot": "/var/log/cardano-tracer",
      "logMode": "FileMode",
      "logFormat": "ForMachine"
    }
  ],
  "rotation": {
    "rpFrequencySecs": 3600,
    "rpKeepFilesNum": 14,
    "rpLogLimitBytes": 104857600,
    "rpMaxAgeHours": 24
  },
  "hasPrometheus": {
    "epHost": "127.0.0.1",
    "epPort": 12789
  }
}
```

Replace `764824073` with your network's magic (mainnet shown). For other networks, find it in your `shelley-genesis.json`:

```shell
jq .networkMagic /path/to/shelley-genesis.json
```

Run `cardano-tracer`:

```shell
cardano-tracer --config /etc/cardano/tracer-config.json
```

Verify it is listening:

```shell
curl -s http://127.0.0.1:12789/
# Should list connected node names as hyperlinks
```

## Step 3 — Connect nodes to the tracer via SSH tunnels

For **same-machine** setups (tracer and node on the same host), no tunnel is needed — the socket path is shared directly.

For **remote nodes**, forward the tracer's socket over SSH from each node's machine. Run this as the node user because [OpenSSH creates the local socket with owner-only access by default](https://man.openbsd.org/ssh_config#StreamLocalBindMask). The node user needs write access to the local `/run/cardano-tracer` directory, and the remote user needs permission to connect to the tracer socket. Replace `monitor.example.com` with your monitoring machine’s address:

```shell
ssh -nNT \
  -L /run/cardano-tracer/tracer.sock:/run/cardano-tracer/tracer.sock \
  -o "ExitOnForwardFailure yes" \
  monitoring@monitor.example.com
```

:::tip
Start the SSH tunnel **before** starting the node. The node connects to the socket at startup; if the socket does not exist yet, it will fail to connect to the tracer.
:::

Add the SSH tunnel as a systemd service or include it in your node startup script so it reconnects automatically on restart.

## Step 4 — Install prometheus-node-exporter on each node

`prometheus-node-exporter` provides host-level metrics (CPU, memory, disk, network) that complement the Cardano application metrics from `cardano-tracer`.

```shell
# Debian / Ubuntu
sudo apt-get install -y prometheus-node-exporter
sudo systemctl enable --now prometheus-node-exporter

# Allow Prometheus to scrape it (replace with your monitoring machine IP)
sudo ufw allow proto tcp from "${MONITORING_IP:?Set the monitoring machine IP}" to any port 9100
```

## Step 5 — Install and configure Prometheus

On the **monitoring machine**:

```shell
sudo apt-get install -y prometheus
```

For a new installation, use the following `/etc/prometheus/prometheus.yml`. Merge the scrape jobs into any existing configuration.

```yaml
global:
  scrape_interval: 15s

scrape_configs:
  # Cardano application metrics — via cardano-tracer HTTP service discovery
  # Automatically discovers all connected nodes; no config change needed when adding nodes
  - job_name: cardano-node
    http_sd_configs:
      - url: http://127.0.0.1:12789/targets
    relabel_configs:
      - target_label: environment
        replacement: mainnet
      - source_labels: [node_name]
        target_label: instance

  # Host metrics from each node machine
  - job_name: node-exporter
    static_configs:
      - targets:
          - relay-1:9100
          - relay-2:9100
          - block-producer:9100
        labels:
          environment: mainnet
    relabel_configs:
      - source_labels: [__address__]
        regex: '([^:]+):9100'
        target_label: instance
        replacement: '$1'
```

The dashboard queries local series by `environment` and `instance`. [Target relabeling](https://prometheus.io/docs/prometheus/latest/configuration/configuration/#relabel_config) sets `instance` to the tracer’s `node_name` or the exporter hostname without the port. Use hostnames that match each node’s `TraceOptionNodeName` and replace `mainnet` in both jobs if needed.

Restart Prometheus and verify it is scraping:

```shell
sudo promtool check config /etc/prometheus/prometheus.yml && sudo systemctl restart prometheus
# Open http://localhost:9090/targets — all cardano-node targets should show "UP"
```

## Step 6 — Install Grafana

Follow the [Grafana Debian or Ubuntu installation guide](https://grafana.com/docs/grafana/latest/setup-grafana/installation/debian/) for the current repository signing key and package. Before starting Grafana, set `http_addr = 127.0.0.1` under `[server]` in `/etc/grafana/grafana.ini` for a local reverse proxy or SSH tunnel.

```shell
sudo systemctl enable --now grafana-server
```

Open `http://localhost:3000` over the [SSH tunnel](../deployment-scenarios/improve-grafana-security.md#option-1--ssh-tunnel-simplest-no-public-exposure) and log in (default: `admin` / `admin` — **change this immediately**).

Add Prometheus as a data source:

1. **Connections → Data sources → Add data source → Prometheus**
2. Set URL to `http://localhost:9090`
3. Click **Save & test**

Copy the data source UID from its settings URL. You will need it when importing the dashboard.

For hardening Grafana (HTTPS, disabling public registration), see [Improve Grafana Security](../../deployment-scenarios/improve-grafana-security).

## Step 7 — Import the dashboard

Download the dashboard JSON:

**[cardano-node-application-metrics.json](/grafana/cardano-node-application-metrics.json)**

Some panels reference the `mimir` data source UID. The dashboard has no import mapping, so set the Prometheus UID before importing.

```bash
read -r -p 'Prometheus data source UID: ' uid
jq --arg uid "${uid:?Enter the data source UID}" '
  walk(if type == "object" and .type == "prometheus"
       then .uid = $uid else . end)
  | (.templating.list[] | select(.type == "query")).datasource =
      {type: "prometheus", uid: $uid}
' cardano-node-application-metrics.json > cardano-dashboard.json
```

In Grafana: **Dashboards → New → Import dashboard → Upload JSON file**, select `cardano-dashboard.json`, then click **Import**.

After import, use the **Environment** and **Instance** dropdowns at the top of the dashboard to select your network and nodes.

### Dashboard panels

| Row | What it shows |
|---|---|
| Blocks, Slots, Epochs, and Quality | Chain tip, slot height, density, forks, block replay, late blocks |
| Forging | Leader slots, blocks forged, KES periods remaining, missed slots |
| Mempool and Transactions | Mempool size, tx submission rates, rejection rate |
| CPU, Memory, Disk, Info | GC, memory residency, host CPU/memory, node build info |

## Troubleshooting

**Panels show "No data"**

- Confirm `cardano-tracer` is running: `curl http://127.0.0.1:12789/`
- Confirm your node is connected: the tracer index page should list your node name
- Confirm Prometheus is scraping: check `http://localhost:9090/targets`
- Check metric names — some names changed between the old and new tracing systems. See the [metrics migration guide](/docs/operators/monitoring/new-tracing-system/metrics-migration) for the full rename table.

**Tracer shows no connected nodes**

- Check the socket path matches between node CLI (`--tracer-socket-path-connect`) and tracer config (`contents`)
- If using SSH tunnels, confirm the tunnel is up before the node starts
- Check firewall: the socket path must be accessible to both processes (same host or via tunnel)

**Node memory keeps growing**

- The `Forwarder` backend is enabled but `cardano-tracer` is not consuming traces
- Check the tracer is running and the socket connection is established

## Further reading

- [New Tracing System quick start](/docs/operators/monitoring/new-tracing-system/new-tracing-system)
- [cardano-tracer reference](/docs/operators/monitoring/new-tracing-system/cardano-tracer)
- [Metrics migration guide](/docs/operators/monitoring/new-tracing-system/metrics-migration)
- [Improve Grafana Security](../../deployment-scenarios/improve-grafana-security)
