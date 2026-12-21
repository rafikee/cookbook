# cookbook

Rafik and Bayaan's family cookbook, a public website at **https://cookbook.barada.dev**.
Built 2026-12-20 to replace the "Family Cookbook" Claude artifact (82 recipes imported from
Apple Notes). Read `../CLAUDE.md` first for how barada.dev apps are deployed.

## What it is

A static site, no framework, **no build step**. nginx serves `site/` as-is.

```
site/
  index.html            shell: meta tags, tab bar, SVG picture symbols, <script> tags
  styles.css            all styles, including print and cook mode
  app.js                router + every view (home, section, recipe, cook mode, saved, to-try)
  sw.js                 service worker: network first, cache fallback (works offline)
  manifest.webmanifest  "Add to Home Screen" app
  recipes/<section>.js  the recipe data, one file per section
  recipes/backlog.js    the "To try" list (window.BACKLOG)
  fonts/ icons/         self-hosted Fraunces, Figtree, Noto Naskh Arabic; app icons
Dockerfile, nginx.conf  nginx:alpine, SPA fallback to index.html
scripts/dev-server.js   local preview with the same fallback
```

Routes: `/`, `/s/<section>`, `/r/<recipe-id>`, `/saved`, `/backlog`. Old artifact links
(`#recipe-id`) redirect to `/r/recipe-id`.

**Optimised for iPhone first.** Rafik cooks from his phone. Every change must look right at
390px wide, in light and dark mode, and in the installed home-screen app (safe areas, no
browser chrome). Desktop is a bonus.

**Slick UI matters to Rafik.** Keep the look: warm paper background, turmeric picture tiles,
carrot-orange actions, dill green for "done", Fraunces titles, iOS-style large titles,
glass tab bar, segmented control, bottom sheets. Don't add a UI framework.

## Adding or changing a recipe

This is the most common task. Add an object to the right `site/recipes/<section>.js` inside
its `window.R.push(...)`. Sections (in order): breakfast, lunch, dinner, soup, salads, sides,
snacks, party, baking, desserts, drinks, video. A new section also needs an entry in
`SECTIONS` in `app.js` and a `<script>` tag in `index.html`.

```js
{
  id: 'express-chicken-noodle-soup',   // URL slug, unique, never change it once live
  section: 'soup',
  name: 'Express chicken noodle soup',
  ar: 'شوربة',                          // optional Arabic name
  lede: 'One or two sentences.',
  serves: 4,                            // enables the servings scaler; or makes: 'One 9-inch pie'
  time: 'About 40 min',
  cooked: 'First cooked Dec 4, 2026',   // optional
  verdict: 'Turned out great',          // optional
  picture: 'soup',                      // optional SVG <symbol> id in index.html; defaults to the section's
  kind: 'video' | 'note',               // optional: video = the link is the recipe; note = tips only
  links: [{t:'Watch the video', url:'https://...'}],
  ingredients: [
    {h:'Spices'},                                  // group heading
    {q:2, u:'tbsp', item:'olive oil'},             // q scales with servings; decimals become ½ ¼ ⅓ etc.
    {text:'A pinch', item:'cayenne'},              // fixed text, never scaled
    {q:1, item:'lemongrass stalk', opt:'optional'} // opt shows in brackets
  ],
  steps: [
    {h:'Sauce'},                                    // sub-heading inside the method
    {t:'<b>Bold lead.</b> Then the instruction.', min:8},  // min adds a timer button (0.5 = 30 sec)
    {tag:'Optional', t:'...'}
  ],
  tips: [{h:'Season last', p:'Why.'}]
}
```

`t` in steps is trusted HTML (only `<b>` is used). Everything else is escaped.

Write recipes the way the existing ones are written: short bold lead per step, plain
instructions, real quantities, timers on anything that's actually timed.

## Household notes (for recipe content)

- Bayaan likes turnip only in small amounts. Mention it inside a recipe's ingredient line
  where turnip appears (as the soup does), **never as a banner or note on the home page**.
  Rafik had an "At our table" turnip banner removed on 2026-12-20: personal notes don't
  belong in the cookbook's chrome.
- **Bayaan does like mushrooms.** An old note said otherwise and was wrong; never add a
  mushroom warning back.
- Rafik finishes soups with black pepper and Dan-O's seasoning. He stopped using parsley in
  his chicken soup.
- Printing: Rafik likes a 2-page sheet, prep page then cook page, black and white, lots of
  white space. The recipe page's Print button does this via `@media print` in `styles.css`
  (ingredients on page 1, method and tips on page 2). Keep it that way.

## Features worth knowing before you change app.js

- **Cook mode** (`openCook`): full-screen, one step per card, swipe or buttons, keeps the
  screen awake with the Wake Lock API, ingredients in a bottom sheet, logs the cook at the end.
- **Timers**: several at once, survive reloads (`localStorage`), beep through Web Audio
  (unlocked on the tap that starts the timer, which iOS requires) and vibrate where supported.
  iOS cannot ring a timer while the app is closed; that would need push notifications.
- **Per-device state** in `localStorage`, all keys prefixed `cb:`: `cb:<id>` (ticks, servings,
  tab), `cb:saved`, `cb:recent`, `cb:log` (dates cooked), `cb:timers`. Nothing is sent anywhere.
  There is no backend and no login: the site is public on purpose.
- **Service worker** is network-first with no version number, so a deploy shows up on the next
  load and the app still opens with no signal. Don't switch it to cache-first without adding
  cache versioning, or phones will keep serving old recipes.
- No hashed asset names, so nginx sends `Cache-Control: no-cache` (ETag revalidation) for
  everything except fonts.

## Checking your work

Render it, don't just read the code:

```bash
node scripts/dev-server.js          # http://localhost:8765, with SPA fallback
```

Headless Chrome can't go below 500px wide (see `../new-app-runbook.md`); use Playwright with
the `iPhone 15 Pro` device profile, or the iframe harness from that runbook, and check light
and dark. Check: home, a section, search, a recipe with groups (`/r/fatayer`), a video recipe
(`/r/saj`), cook mode with a timer running, and the print preview.

Data sanity check after editing recipes:

```bash
node -e "global.window={R:[]};for(const f of require('fs').readdirSync('site/recipes'))require('./site/recipes/'+f);const ids=window.R.map(r=>r.id);console.log(ids.length,'recipes',ids.length-new Set(ids).size,'duplicate ids')"
```

## Deploying

Standard barada.dev pipeline (`../CLAUDE.md`, `../new-app-runbook.md`): `git push` to `main`
builds an arm64 image on GitHub Actions, pushes `ghcr.io/rafikee/cookbook`, and calls Coolify
to redeploy on the baradapi Pi. **A push to main is a production deploy.**

- Coolify project UUID: `poo4oz7ilswsfoiy7hedhvsb`
- Coolify app UUID: `3l29morahqfpxb7stt79ph37` (Docker-Image app, `ghcr.io/rafikee/cookbook:latest`)
- Host port on the Pi: `8104` → container 80
- GitHub: `rafikee/cookbook` (public)
- Tunnel: `cookbook.barada.dev` -> `host.docker.internal:8104` in `/etc/cloudflared/config.yml` on the Pi
- **The Pi never builds.** Don't deploy by hand there; push to main and let Actions build.
- Uptime Kuma monitor 25 `cookbook` (HTTP GET `/`, every 60s, 2 retries, ntfy, resend every 3h), on the Mac mini.
- Verify a deploy from this folder: `~/.claude/skills/newapp/scripts/verify-app.sh cookbook 3l29morahqfpxb7stt79ph37 8104`
