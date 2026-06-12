# The Making of Music City

*Wing III · The American Ground · The War Room Atlas · 1779–2026*

**[▶ Open the live visualization](https://ashbybrewer.github.io/making-of-music-city/)**

Nashville from Fort Nashborough to the boom — first volume of the Cumberland Series.

## What you're looking at

A large-scale historical atlas of Nashville: ~4,650 procedurally placed settlement dots on real Cumberland geography, five interactive lenses, a 23-event dispatch feed, ten era dossiers, and a downtown-core inset — from the 1779 stockade through the railroad, the Ryman, the 1998 tornado, and the tower-crane present.

## How to explore

Scrub 247 years on the slider. Switch lenses for settlement, music, race & neighborhood, economy, and infrastructure readings; open era dossiers and the dispatch feed for the texture.

## Sourced vs. modeled

Every figure on the board is labeled for what it is. Archival and census-derived numbers carry **SOURCED**; constructed indices, interpolations, and forecasts carry **MODELED**. The line is never blurred.

## Build

The entire piece is one self-contained `index.html` — React 18 and all data inlined, only fonts load from a CDN. No servers, no API keys, no install. Open it anywhere, it runs forever.

The original JSX source lives in `src/`. To rebuild from source, use the esbuild pipeline in [war-room-atlas](https://github.com/ashbybrewer/war-room-atlas):

```
node build/build.mjs src/<file>.jsx
```

## Authorship

Designed and directed by **William Brewer** (Nashville, Tennessee). Built in collaboration with AI (Anthropic's Claude). The research direction, historical judgment, error-catching, and product decisions are the human contribution — the framing says so honestly, because that honesty is the point.

Part of [**The War Room Atlas**](https://github.com/ashbybrewer/war-room-atlas) — interactive instruments for reading power.

Licensed MIT — free to use, adapt, and teach with.
