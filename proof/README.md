# Proof

What the numbers in the [README](../README.md) came from. All photographed in Chrome on 5 December 2026.

| Folder | What | How to open it yourself |
|---|---|---|
| [lighthouse/](lighthouse) | The Lighthouse report of the median run (of 5) per page and build, HTML and JSON | Open the HTML, or drop the JSON on the [Lighthouse viewer](https://googlechrome.github.io/lighthouse/viewer/) |
| [traces/](traces) | Chrome traces with screenshots: `*-load.json.gz` the first 5 s of the load, `*.json.gz` the whole visit (scrolling, taps, the prerenders as extra frames) | Chrome DevTools, Performance panel, "Load profile" |
| [screenshots/lighthouse/](screenshots/lighthouse) | The top of each Lighthouse report | |
| [screenshots/traces/](screenshots/traces) | Each load trace on the same 0–5 s range, with the DevTools summary of main-thread time; `*-visit.jpg` the whole visit | |
| [screenshots/pages/](screenshots/pages) | Every page of every build, full length, at 390 and 1280 px | |

Traces are made with tracing on, which slows a page down: they show where the time goes, the numbers come from the
untraced runs.
