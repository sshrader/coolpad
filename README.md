# Santa Is Coming to Town

A Christmas coin run. An admin page sets up the coin, the public page shows Santa flying a world map, and every stop is a random airdrop to one holder.

**Status.** The coin can be launched from `/admin` on Raydium LaunchLab (devnet by default). Holder pins work with wallet signing. Airdrops and the holder check are still **demo mode**: winners are fake addresses and any signed wallet counts as a holder. The public page shows a DEMO badge.

## Run

    npm install && npm run build   # bundles the LaunchLab code into dist/launch.js
    npm start                      # http://localhost:3000, admin at /admin
    npm test

## Settings

| Name | Meaning |
|---|---|
| `ADMIN_TOKEN` | password for `/admin`, 8+ characters. Admin is off without it |
| `CLUSTER` | `devnet` (default) or `mainnet`: where the admin page launches the coin |
| `DEVNET_RPC_URL` | a private devnet RPC (kept on the server). Without it the browser uses the public devnet RPC, which limits sending |
| `RPC_URL` | a mainnet RPC. Needed on mainnet, and for the server to check the launch on either network |
| `PLATFORM_ID` | your own LaunchLab platform (optional). Without it launches use Raydium's platform and you earn no platform fee |
| `PUBLIC_URL` | the site's https address, written into the coin's metadata. Optional on Railway |
| `MODE` | `demo` (default) simulates holders and airdrops |
| `PORT` | set by Railway |
| `DATA_DIR` | where state is kept (`./data`). Add a Railway volume and point this at it, or a redeploy resets the run |

## Pages

- `/` the map: Santa, the stops, the coin card, the airdrop feed.
- `/admin` sign in, connect Phantom and launch the coin, set the timing, start or reset the run. You can also attach a coin that already exists.
- Holders add a pin on the map: sign a free message, enter a US ZIP, and only the ZIP area's middle (rounded to ~10 km) and the state are kept.

## Next

1. Run the devnet launch end to end (the launch code is ported from SpamPad but has not been bundled or run here yet).
2. Read real holders of the coin and pay each stop's winner from a Santa wallet. Pick winners with a public random value (a recent blockhash) so anyone can check the draw.
3. Mainnet, after a devnet run.
