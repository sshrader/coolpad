# Santa Is Coming to Town

A Christmas coin run. An admin page sets up the coin, the public page shows Santa flying a world map, and every stop is a random airdrop to one holder.

**Status: demo mode.** Holders and airdrops are simulated, so you can see the whole experience on Railway. Nothing touches a blockchain yet. The public page shows a DEMO badge.

## Run

    npm start        # http://localhost:3000, admin at /admin
    npm test

## Settings

| Name | Meaning |
|---|---|
| `ADMIN_TOKEN` | password for `/admin`, 8+ characters. Admin is off without it |
| `PORT` | set by Railway |
| `DATA_DIR` | where state is kept (`./data`). Add a Railway volume and point this at it, or a redeploy resets the run |

## Pages

- `/` the map: Santa, the stops, the coin card, the airdrop feed.
- `/admin` sign in, save the coin, set the timing, start or reset the run.

## Next

1. Launch the coin from the admin page on Raydium LaunchLab (devnet first), reusing the SpamPad launch code.
2. Read real holders of the coin and pay each stop's winner from a Santa wallet. Pick winners with a public random value (a recent blockhash) so anyone can check the draw.
3. Mainnet, after a devnet run.
