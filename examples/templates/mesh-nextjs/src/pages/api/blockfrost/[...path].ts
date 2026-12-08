// Server-side proxy to the Blockfrost-compatible API. The browser calls
// /api/blockfrost/<path>; this route adds the API key, which stays on the server.
import type { NextApiRequest, NextApiResponse } from "next";
import { network, type Network } from "@/config";

// Only the calls the app makes. Anything else is refused, so the route cannot
// be used to spend your provider quota on arbitrary queries.
const ALLOWED_PATHS = new Set(["epochs/latest/parameters"]);

// A key from another network's port answers with that network's data,
// whatever the host name says. Checked once, against the network's magic.
const NETWORK_MAGIC: Record<Network, number> = { mainnet: 764824073, preprod: 1, preview: 2 };
let keyChecked = false;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const segments = req.query.path;
  const path = Array.isArray(segments) ? segments.join("/") : "";
  if (!ALLOWED_PATHS.has(path)) {
    return res.status(404).json({ error: "Not found" });
  }

  const setKey = { error: `Set BLOCKFROST_API_KEY to a ${network} API key.` };
  const apiKey = process.env.BLOCKFROST_API_KEY;
  if (!apiKey) return res.status(500).json(setKey);

  const baseUrl = `https://cardano-${network}.blockfrost-m1.dmtr.host`;
  const headers = { project_id: apiKey };
  try {
    if (!keyChecked) {
      const genesis = await fetch(`${baseUrl}/genesis`, { headers });
      if (!genesis.ok) {
        res.setHeader("Content-Type", "application/json");
        return res.status(genesis.status).send(await genesis.text());
      }
      const { network_magic } = (await genesis.json()) as { network_magic?: number };
      if (network_magic !== NETWORK_MAGIC[network]) return res.status(500).json(setKey);
      keyChecked = true;
    }
    const upstream = await fetch(`${baseUrl}/${path}`, { headers });
    if (upstream.ok) {
      // Protocol parameters change once per epoch.
      res.setHeader("Cache-Control", "public, s-maxage=300");
    }
    res.setHeader("Content-Type", "application/json");
    return res.status(upstream.status).send(await upstream.text());
  } catch {
    return res.status(502).json({ error: "The provider is unreachable." });
  }
}
