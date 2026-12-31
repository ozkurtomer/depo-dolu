# Collection and notifications

The collector is scheduled twice a day (00:17 and 12:17 Turkey time). It is a best-effort service: source failures, hosting delays and delivery providers can delay an alert. It observes published prices; it does not predict future price changes.

## Data checks

The parser accepts known provinces only. Validation requires at least 75 distinct region rows, all three fuel prices in each row, reasonable absolute prices, and a VAT-included/VAT-excluded ratio of about 1.20 whenever both are published (a shifted column would break it). Large price moves are accepted: a former hard 20% jump guard stalled collection for weeks during a real LPG hike. Moves above 20% are now written to `data/anomalies.json` and the collector opens a `veri-anomalisi` issue so you can review them. A missing province retains its previous entry. These checks reduce obvious bad data; they cannot prove that an upstream price is correct.

No-price-change runs leave price timestamps alone. The collector can also repair a previously stored missing value without calling it a price change. `updatedAt` is therefore the last stored data update, not a collection heartbeat.

## Durable delivery

1. Collection writes price data and appends the changes to `data/notifications.pending.json`.
2. The workflow commits and pushes the data and queue before sending anything.
3. The sender records successful FCM topics and Telegram batches separately.
4. A final workflow step commits delivery progress even if some deliveries failed.
5. The next scheduled run attempts unfinished deliveries, even if prices did not change.

The queue contains public price data and delivery markers, never tokens. Missing channel credentials disable that channel: messages are logged and considered skipped. Configuring a new channel does not replay old alerts. Failed configured channels leave unfinished entries and a failed workflow result.

This is **at-least-once** delivery, not exactly-once delivery. A process crash or failed push after a provider accepted a message can cause a duplicate. Successful deliveries already committed to the repository are not repeated. Monitor failed workflows and resolve permanent provider errors instead of leaving a growing queue.

`--send PATH --dry-run` previews queued messages without acknowledging them. Direct `--test` sends labelled real messages and does not modify price data. Do not use it against a public channel accidentally.

## Local offline check (from repository root)

```bash
dotnet run --project collector/DepoDolu.Collector -- --data .local-data --dry-run
dotnet test collector/DepoDolu.sln
```

## Static pages and the web deployment

`.github/workflows/pages.yml` builds the app, then `app/tools/prerender.mjs` writes one static page per province and fuel (`bursa/motorin/`), an all-provinces table (`fiyatlar/`), `sitemap.xml` and `robots.txt` from the committed `data/`. Pushes made by the collector with `GITHUB_TOKEN` do not trigger other workflows, so Pages also runs four times a day (00:20, 06:20, 12:20 and 18:20 Turkey time). The app itself always reads live JSON; only the static summaries and share previews can lag behind until the next deployment.

The web app is installable (manifest + `public/sw.js`). The service worker caches the app shell only. Price data is never cached by it; when offline the app shows the last stored prices with an explicit banner. Bump `CACHE` in `sw.js` when a non-hashed file such as an icon changes.

Before prerendering, `app/tools/make_share_images.py` (Pillow, the app's Barlow font) writes a 1200×630 share image per province and fuel to `og/`; city pages point `og:image` at it. Without the images the generic cover is used. `/harita/` is a standalone price map built from the province coordinates in `app/src/app/trip.ts`.

Optional visit counter: create a free site on [GoatCounter](https://www.goatcounter.com/) and set the repository variable `GOATCOUNTER_CODE` (for `depodolu.goatcounter.com`, the code is `depodolu`). The next Pages deployment adds the cookie-free counter to web pages only; the Android app never includes it. Remove the variable to turn it off. Keep [PRIVACY.md](PRIVACY.md) in step.

## Data health

`.github/workflows/health.yml` runs `tools/health_check.mjs` hourly. It opens one issue labelled `veri-sagligi` when the collector has not succeeded for 27 hours, failed three times in a row, or no price has changed for seven days (a likely source-page change), and closes it when things recover. The GitHub mobile app notifies you about the issue. For a Telegram message as well, set the repository variable `TELEGRAM_ADMIN_CHAT_ID` to your own chat ID; it reuses `TELEGRAM_BOT_TOKEN`.

## Android widget and price alarm

`PriceWorker` (WorkManager) runs hourly while the app has a home screen widget or a price alarm, reads the selection the web layer stored in Capacitor Preferences (`depodolu.settings.v1`) and fetches `latest.json`. It updates `PriceWidget` and sends one local notification on the `alarm` channel when the alarm province/fuel reaches the target; it notifies again only after the price has risen above the target. `widget.service.ts` asks the native `DepoDoluWidget` bridge to refresh whenever settings change. Background timing is controlled by Android and can be delayed by battery saving.

## Price-change announcements

`data/announcements.json` holds upcoming, sourced price announcements, kept separate from observed list prices. Add one from the GitHub mobile app via **Actions → Zam duyurusu ekle → Run workflow** (fuel, TRY/L change, effective time in Turkey time, source, optional HTTPS link, optional Telegram post). `tools/add_announcement.mjs` validates input, replaces a duplicate fuel/time entry and removes entries older than a day. The app shows an announcement as "expected" until the effective time plus three hours, and hides it for a province once that province's price has changed. Only add announcements with a named source.

**Automatic detection.** `detect.yml` scans around noon and in the evening, 12:00–15:59 and 18:00–23:59 Turkey time (`dotnet run … -- --detect`). GitHub can delay scheduled runs by several hours, so there are several triggers during the day and those that land outside those windows do nothing. When a fuel story's feed summary has no amount, it also reads that article's paragraphs. It reads the RSS feeds listed in `NewsDetector.Feeds` and adds an announcement only when at least two publishers give the same fuel, amount and effective date, then sends one push per fuel topic (`--send-announcements`; delivery state in `data/announcements.pending.json`). A newer "cancelled" or "no change expected" story, or an even split between amounts, suppresses it. News estimates can differ from the pump price by a few kuruş. To stop automatic messages, disable the workflow; to remove a wrong announcement from the app, delete it from `data/announcements.json` (a push already sent cannot be recalled).

## Native app status

The Android project lives in `app/android/` (Capacitor 8, API 36) with icons, notification icon and channel; add `google-services.json` for push and follow [the Android guide](ANDROID.md). iOS is not set up yet. Web users receive no native push permission prompt; they can follow the Telegram channel. The separate Chrome extension uses Chrome alarms and local notifications rather than Firebase; see [its setup and test guide](../extension/README.md). To publish a new version to the Chrome Web Store, follow the [release guide](../extension/STORE.md).

## Fork configuration

- Change the repository and public web URLs in `app/src/app/config.ts`, and the sharing metadata in `app/src/index.html`.
- Update the web deployment base path in `.github/workflows/pages.yml`.
- Add `FIREBASE_SERVICE_ACCOUNT` and/or `TELEGRAM_BOT_TOKEN` as Actions secrets; `TELEGRAM_CHAT_ID` is a repository variable.
- Optional X (Twitter) summary: add `X_API_KEY`, `X_API_SECRET`, `X_ACCESS_TOKEN` and `X_ACCESS_SECRET` (OAuth 1.0a user context with write permission) as secrets. All four are required; otherwise X is skipped like any unconfigured channel. A test post is sent only with `--test --x`.
- Optional: `GOATCOUNTER_CODE` (web visit counter) and `TELEGRAM_ADMIN_CHAT_ID` (data health alerts to you) as repository variables.
- Place `google-services.json` inside `app/android/app/` (git-ignored). For CI APKs with push, store its content in the `GOOGLE_SERVICES_JSON` secret.
- Configure GitHub Pages to use GitHub Actions. Review permissions and run the workflow manually once before relying on scheduled checks.

## Angular 19 build compatibility

`app/package.json` pins the transitive `schema-utils` 4.x range to 4.3.3 through a scoped npm override. Later schema-utils 4.8.1 requires webpack ^5.112.0, while Angular 19.2.27 pins webpack 5.105.0. npm 10 on Linux otherwise tries to replace the locked webpack and rejects `npm ci` as inconsistent.

Do not remove this override without checking the complete build-tool dependency tree. Revisit it with an Angular/build-tool upgrade. Keep `npm ci` in CI; do not bypass dependency validation with `--force` or an unlocked install.

For this fix, the original failure was reproduced on Linux with Node 22.23.3/npm 10.9.9. The corrected lock is generated and checked with the same versions, including `npm ls schema-utils webpack`, the app tests and the production build.

## Refreshing the README demo GIF

`docs/demo.gif` shows the live web app, so prices in it age. After a UI change or a big price move, regenerate it with `pip install pillow` and `python3 tools/make_demo_gif.py` (needs Google Chrome). Use `--lang en-US --out docs/demo-en.gif` for an English version.

`.github/workflows/retry.yml` retries failed runs on `main` by itself: up to three attempts for CI, the web demo, CodeQL and the health check, and one fresh collector run ten minutes after a failed scheduled one.
