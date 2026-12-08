/**
 * Server-side proxy to the Blockfrost-compatible API for the paywall. The
 * browser calls /api/blockfrost/<path>; this route adds the API key, which
 * never leaves the server.
 */
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const BASE_URL = "https://cardano-preprod.blockfrost-m1.dmtr.host";

// A key from another network's port answers with that network's data,
// whatever the host name says. Checked once, against preprod's network magic.
const PREPROD_MAGIC = 1;
let keyChecked = false;

// Only the calls the paywall makes: protocol parameters for building the
// payment, and a wallet address's UTxOs for the preprod check. Anything else
// is refused, so the route cannot spend your quota on other queries.
const ALLOWED_PATHS = [/^epochs\/latest\/parameters$/, /^addresses\/addr_test1[0-9a-z]+\/utxos$/];

export async function GET(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const path = (await params).path.join("/");
  if (!ALLOWED_PATHS.some(pattern => pattern.test(path))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const setKey = NextResponse.json({ error: "Set BLOCKFROST_API_KEY to a preprod API key." }, { status: 500 });
  const apiKey = process.env.BLOCKFROST_API_KEY;
  if (!apiKey) return setKey;

  // Forward only the paging parameters the UTxO query uses.
  const query = new URLSearchParams();
  for (const key of ["page", "count"]) {
    const value = req.nextUrl.searchParams.get(key);
    if (value && /^\d{1,3}$/.test(value)) query.set(key, value);
  }

  const init = { headers: { project_id: apiKey }, cache: "no-store" as const };
  try {
    if (!keyChecked) {
      const genesis = await fetch(`${BASE_URL}/genesis`, init);
      if (!genesis.ok) {
        return new NextResponse(await genesis.text(), {
          status: genesis.status,
          headers: { "Content-Type": "application/json" },
        });
      }
      const { network_magic } = (await genesis.json()) as { network_magic?: number };
      if (network_magic !== PREPROD_MAGIC) return setKey;
      keyChecked = true;
    }
    const upstream = await fetch(`${BASE_URL}/${path}${query.size ? `?${query}` : ""}`, init);
    return new NextResponse(await upstream.text(), {
      status: upstream.status,
      headers: { "Content-Type": "application/json" },
    });
  } catch {
    return NextResponse.json({ error: "The provider is unreachable." }, { status: 502 });
  }
}
