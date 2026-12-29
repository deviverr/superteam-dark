# Submitting 1.9.1

| Store | Live on 27 Dec 2026 | File to upload |
|---|---|---|
| Chrome Web Store | 1.7, as "Superteam Earn Dark" | `superteam-themes-1.9.1.zip` |
| addons.mozilla.org | 1.8.0 | `superteam-themes-firefox-1.9.1.zip` |
| App Store (macOS, iOS) | 1.7.1, as "Superteam Earn Dark" | archive the Xcode project, build 12 |

Both zips are attached to the GitHub release. 1.9.1 includes everything from
1.8.1 and 1.9.0. Neither was submitted, so skip both.

## What's new

Chrome and Apple users come from 1.7, so their text also covers the rename.

**Chrome Web Store and App Store**

```
Superteam Earn Dark is now Superteam Themes. Your settings and saved themes stay.

- New hackathon pages adapt to your theme on their own: pale panels, unreadable text and dark logos are corrected, and banner artwork keeps its original look.
- Updated for the current Earn site: hackathon pages and cards, the sponsor page, grant descriptions and the leaderboard are readable in all 8 themes.
- Accent-coloured labels have better contrast, including in AMOLED.
- Section hiding set for bounties or projects works on the new Bounties and Projects tabs.
- The toolbar no longer redraws itself in the background.
```

**Firefox**

```
- New hackathon pages adapt to your theme on their own: pale panels, unreadable text and dark logos are corrected, and banner artwork keeps its original look.
- Updated for the current Earn site: hackathon pages and cards, the sponsor page, grant descriptions and the leaderboard are readable in all 8 themes.
- Accent-coloured labels have better contrast, including in AMOLED.
- Section hiding set for bounties or projects works on the new Bounties and Projects tabs.
- The toolbar no longer redraws itself in the background.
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
2. Create version 1.9.1, change the app name and paste the text above.
3. The App Store screenshots need new captures: the live ones show the old name.

## What was tested

- Chrome 159 and Firefox 162, clean profiles, signed out, on the live site:
  toolbar, theme menu, popup, saved themes, font size, section hiding,
  per-page overrides, wallpaper, time mode, reload and factory reset.
- Automatic adaptation: made-up pages with colours the extension has no rules
  for, in both browsers.
- Live pages in Chrome, all 8 themes: home, Long Tail, Cypherpunk, Talent
  Olympics, the sponsor page and a public profile. Other hackathon pages were
  checked on 1.9.0 only.
- `web-ext lint`: 0 errors, 0 warnings, 0 notices.
- Not tested: running in Safari, Firefox for Android, pages behind a login.
