# Legacy Rusty Durable Object exports — 8 December 2026

Seven official Cloudflare Durable Object SQLite exports have been copied into `backups/legacy-do-exports/` in the persistent Vercel workspace. Each ZIP passed ZIP integrity checks and its extracted `main.sqlite` passed `PRAGMA integrity_check`.

| Namespace | Durable Object ID | Export size | SHA-256 | Stored KV rows |
| --- | --- | ---: | --- | ---: |
| Main `7fa4a4fb…` | `0502ca3d…6ca23ef` | 279,582 | `c1e8934114ed37e4bc0c983d6183bfcbfeb2c4a9e873a45feea19b7833b83460` | 594 |
| Main `7fa4a4fb…` | `13442cbd…15f3421c` | 49,846 | `29ce6b70443d1e1d33c6ef76a185c3b167fe604fa8efe849c481490244811cef` | metadata only |
| Main `7fa4a4fb…` | `df968c9a…2e3556` | 78,662 | `988a26eec0f6ef968489a6fbfd17e241984721758087eda31fdf60921a7194c4` | 1 |
| Main `7fa4a4fb…` | `eb08b053…d676df` | 1,364,622 | `fe506ebd69e6a70154583ccceb3c19eb6a6f6ec432a45b6a3df7678e7cbd69ff` | 166 |
| Main `7fa4a4fb…` | `f29b0fdc…311dcc` | 185,854 | `f6873a776f941b78b1818f6eb14028d6a60283bd119db3aae2e8a544adc9302c` | 7 |
| Main `7fa4a4fb…` | `fc7eee74…ac4cb0` | 202,334 | `1df70766085bac8a830a1803a302f3ff68c294d49db93a12780932e3accfb82d` | 1 |
| Audit `65a73101…` | `ffac7f3e…dce3ced6` | 144,606 | `317c6f8a507578d6fdd874d05d7d563e60cfd94aebc6f393d6e68b8717fb5cd5` | 10 |

The main namespace inventory showed seven objects with stored data. Six have been exported and verified; the remaining object `90fc7a95cf37c22bf5fc8e1c66735dd2adfcc93661f6878a012072e1c497ac82` could not be transferred because the Cloudflare export response exceeded the execution tool's body/memory limit (`h2 protocol error: error reading a body from connection`). The audit namespace's one stored object is included. No object or namespace has been deleted or modified.

The individual ZIP hashes are repeated in `backups/legacy-do-exports/SHA256SUMS.txt`. The full source archive has its own `SHA256SUMS.txt` and archive A/B checksums. Keep the old Worker and Durable Object namespaces inert and preserved until the final large export is safely copied and verified.
