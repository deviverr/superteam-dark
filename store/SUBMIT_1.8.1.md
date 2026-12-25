# Submitting 1.8.1

| Store | Live on 25 Dec 2026 | File to upload |
|---|---|---|
| Chrome Web Store | 1.7, as "Superteam Earn Dark" | `superteam-themes-1.8.1.zip` |
| addons.mozilla.org | 1.8.0 | `superteam-themes-firefox-1.8.1.zip` |
| App Store (macOS, iOS) | 1.7.1, as "Superteam Earn Dark" | archive the Xcode project, build 10 |

Both zips are attached to the GitHub release.

## What's new

Chrome and Apple users come from 1.7, so their text also covers the rename.

**Chrome Web Store and App Store**

```
Superteam Earn Dark is now Superteam Themes. Your settings and saved themes stay.

- Updated for the current Earn site: hackathon pages and cards, the sponsor page, grant descriptions and the leaderboard are readable in all 8 themes.
- Accent-coloured labels have better contrast, including in AMOLED.
- Section hiding set for bounties or projects works on the new Bounties and Projects tabs.
```

**Firefox**

```
- Updated for the current Earn site: hackathon pages and cards, the sponsor page, grant descriptions and the leaderboard are readable in all 8 themes.
- Accent-coloured labels have better contrast, including in AMOLED.
- Section hiding set for bounties or projects works on the new Bounties and Projects tabs.
```

## Steps

**Chrome** (`STORE_LISTING.md`)
1. Upload the zip. The name and short description come from the package.
2. Replace the detailed description, which still uses the old name.
3. Replace the five screenshots and add the two images from `store/promos/`.
4. The permissions have not changed since 1.7.

**Firefox** (`AMO_LISTING.md`)
1. Upload the zip as a new version and paste the text above.
2. Replace the description, which still uses the old name, and the screenshots.
3. Paste the reviewer notes. The data collection answer stays "No".

**App Store** (`APPSTORE_LISTING.md`, `SAFARI.md`)
1. In Xcode, archive "Superteam Themes (macOS)" and "Superteam Themes (iOS)"
   with your team selected, then upload both.
2. Create version 1.8.1, change the app name and paste the text above.
3. The App Store screenshots need new captures: the live ones show the old name.

## What was tested

- Chrome 159 and Firefox 162, clean profiles, signed out, on the live site:
  toolbar, theme menu, popup, saved themes, font size, section hiding,
  per-page overrides, wallpaper, time mode, reload and factory reset.
- Text contrast in all 8 themes on the main page types. Some logo-coloured
  labels on the sponsor page keep the site's own low contrast.
- `web-ext lint`: 0 errors, 0 warnings, 0 notices.
- The macOS and iOS apps compile with Xcode 27.0. They were not run in Safari.
- Pages behind a login were not tested.
