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

## pump.fun and charity fees

The admin page can launch on **pump.fun** (default) or Raydium LaunchLab. On pump.fun you can add a creator fee split: a chosen share (1 to 99%) of the coin's creator fees goes to a charity's Solana wallet, the rest to the launcher. The split is set in the launch transaction and shown on the public page. **Lock the charity split** (button after launch) permanently revokes the fee-sharing authority.

- Copy the charity wallet only from the charity's official donation page and confirm it with them. Never use an address from a third party.
- Fees wait in the coin's fee vault until someone pays out (`payOutPumpFees`); a payout UI is not built yet.
- Not yet tested end to end: pump.fun may only exist on mainnet (needs real SOL), and the bundle needs `npm install` + `npm run build` on Railway first.
- Charity fundraising has legal and tax rules in many places; make only claims that are true.

## Festive map features
Blinking lights across the top, a countdown to Christmas, a glowing trail showing where Santa has flown, click any stop for its status (and who won, in demo), sparkles behind the sleigh and a gift burst when he lands, a night shade showing where the sun is down right now, 🎄 pins for holders, and map buttons: Follow Santa, Night, Holders, Reset. Motion is off for visitors who ask their device for reduced motion.
