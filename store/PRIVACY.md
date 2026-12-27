# Privacy Policy — Superteam Themes

_Last updated: 2026-12-27_

**Superteam Themes does not collect, transmit, or sell any personal data.**

## What the extension stores
All of your settings — dark-mode state, selected theme/preset, custom colors,
font size, hidden sections, per-page overrides, and wallpaper — are
saved **locally on your own device** using the browser's extension storage
API (`storage.local`). This data never leaves your machine and is never sent to us or any third
party.

## What the extension accesses
- The extension runs **only** on Superteam Earn pages (`superteam.fun/earn*`).
- It reads and restyles the page you are viewing to apply your chosen theme.
- That includes looking at the colours and pictures on the page, on your
  device, to keep it readable.
- It does **not** record or transmit your browsing history, form input,
  credentials, or any content of the pages you visit.

## Permissions and why they are needed
| Permission | Why |
|---|---|
| `storage` | Save your theme settings locally on your device. |
| `alarms` | Re-check the clock for time-based (scheduled) dark mode. |
| `host_permissions: superteam.fun/earn*` | Apply the theme on Superteam Earn pages only. |

On Firefox this is declared in the manifest as
`browser_specific_settings.gecko.data_collection_permissions: { "required": ["none"] }`
— Mozilla's machine-readable statement that the add-on collects and transmits
no data, which is what the sections above describe in words.

## Network
The extension **sends nothing** and contacts no server of its own. To tell a
dark logo from a light one it reads pictures the page already shows, from the
same address. Your browser normally answers from its cache; otherwise it
requests the picture again from the site that already served it. The result is
used on the page only and is not stored or sent. If you set a wallpaper via a URL, your browser loads that image directly from the URL you provide — the
extension does not proxy or record it.

## Third parties
No analytics, no tracking, no ads, no external services.

## Contact
Questions about this policy: https://github.com/deviverr/superteam-dark/issues
