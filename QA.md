# Pico y placa browser review · 26 December 2026

## Scope and evidence

The live Cali route was exercised in the in-app browser on macOS before the fixes. Width checks covered 320, 375, 390, 680, 681, 768, 1024, 1280 and 1440 CSS pixels. The test included both themes, digit 0, a temporary favorite (removed), the reminder disclosure, city and vehicle switching, reload, and 20 sequential week/month actions. No page-wide horizontal overflow was observed at the measured widths. The console sample showed no warnings or errors after reload. These are interaction checks, not a concurrency or server capacity benchmark.

## Live findings and changes

| Priority | Reproduction and impact | Change |
| --- | --- | --- |
| High | From Cali choose Bogotá. The result changed but the URL, page title and guide stayed on Cali. Reload returned to Cali. | Navigate to the generated city page, passing vehicle type and non-default date only. Cross-city favorites use the same route. |
| High | Select Moto in Bogotá or Cali. A full calendar of unknown dates and an irrelevant tomorrow action obscured the explanation. | Show a city-specific motorcycle guidance panel and source links instead of car-derived controls. |
| Medium | Cycle next/previous month from Dec 26. The selection lands on Dec 1. | Keep the day when possible, clamp to the last valid day for shorter months, and mirror date and type changes in the URL. |
| Medium | At 320 px, 35 buttons had a dimension below 40 px before digit selection. The week wrapped into four plus three tiles with cramped labels. | Use full-width weekday rows below the breakpoint, larger controls and smaller grid gutters. Seven-column month cells can still be narrower than 40 px on very narrow phones. |
| Medium | Selecting a date low on the page leaves the result above the viewport. | Added an inline selected-date summary above the month. |
| Medium | Monthly regional-entry markers looked like ordinary restrictions. Free and unknown days depended heavily on color. | Added a regional legend, diamond, hollow circle and dash markers. |
| Low | Select Cali digit 0 and expand reminders. The label read “1 fechas”. | Use singular for one event. |

## Additional code review findings

- An invalid stored vehicle list could stop rendering. Malformed digits, duplicate favorites and unsupported records are now filtered.
- Incomplete rotation data could show indefinite loading or throw. Validate city records and offer a retry after invalid data or a ten-second timeout.
- Reminders previously ignored additional holidays supplied by the feed. They now use the calendar's holiday resolver. Loaded years are reused during navigation.
- A finished restriction could still be announced as active. The personal headline now changes at the end time.
- Service worker cache write failures could hide successful responses. HTTP 5xx responses previously bypassed fallback. Prefer cached data on server failure and avoid replacing schedule JSON with HTML.
- Direct index.html paths now resolve the correct page context.

## Verification and open items

Run `npm test` and `npm run build`. Fourteen Node tests passed, including mocked worker failures. A separate local jsdom harness exercised the seven generated pages, dark mode, city-specific headings, saved digits and favorites, links, and 100 date controls. A second 100-action run verified recovery from an invalid schedule through Reintentar. The production bundle was built with locally available Vite 8.2.0. Locked Vite 7.3.8 was unavailable.

The Mac blocked a local preview listener. Post-fix visual layout, actual cross-page navigation, native calendar alerts, physical touch, installation and offline updates still require live verification. After deployment, repeat the viewport checks, follow a city switch and reload, and reopen the installed app offline. Check the new asset hashes before reporting a regression. No load was generated against production beyond ordinary browsing.

Coverage remains time-limited. Cali ends Dec 31, Bogotá urban rules Jan 8 and Medellín Jan 11. Keep unknown dates unconfirmed until updated notices are verified. Favorites distinguish city, type and digit, so two physical vehicles sharing those properties use one profile. The favorite used for testing was removed. This review does not establish search rankings or exhaustive browser compatibility.
