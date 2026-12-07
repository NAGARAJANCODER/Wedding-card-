# Priya & Naveen — Wedding Invitation

A single-page, scroll-driven wedding invitation. No build step and no libraries.

## Run it locally

```bash
npm start            # then open http://localhost:8642
```

Open it through the server (not by double-clicking `index.html`): a few browser features behave
better over HTTP. To deploy, upload the whole folder to any static host (Netlify, Vercel, GitHub Pages, cPanel…).

## The story — 4 screens

1. **The big announcement** — the parents' speech bubbles appear, then scrolling opens the envelope.
   "What's the surprise?" glides on to Screen 2. The couple's names appear nowhere before Screen 2 (not even the tab title).
2. **Scratch to reveal** — a heart-shaped gold-foil scratch card (touch or mouse) reveals the names; "Tap to reveal" fallback.
   Screens 3–4 stay hidden until the reveal.
3. **The wedding — Event 1 of 2** — Holy Matrimony, Thu 10 Dec 2026, 10:30 AM, Jewett Memorial Baptist Church, Ongole;
   Reception & Lunch at Sri Bachala Balayya Function Hall, Near Railway Station, Ongole.
4. **The reception — Event 2 of 2** — untie the ribbon; the card writes "An invitation for you" and a beating heart appears,
   then Sat 12 Dec 2026, 7:00 PM onwards, King's Crown Convention, Attapur, Hyderabad — followed by the compact
   "Save both dates" summary and "Replay the surprise".

## Files

| File | What it holds |
|---|---|
| `index.html` | All visible text |
| `css/scroll.css` | Colours, layout, animations (colour tokens at the top) |
| `css/fonts.css` | Font declarations |
| `js/scroll.js` | Envelope, scratch card, ribbon, calendar + map links, replay |
| `assets/fonts/` | Cormorant Garamond (one file + italic), Great Vibes, Lato 400/700 — SIL Open Font License |
| `assets/images/avatars/parent-1.jpg`, `parent-2.jpg` | The two parent avatars (replace with same names to change) |
| `assets/images/floral-corner.svg` | Corner flourish on Screen 1 |
| `server.js` | Tiny static server for `npm start` |

## Editing

- **Map searches and calendar data:** `MAPS` and `EVENTS` near the top of `js/scroll.js`.
  Calendar entries have no end time on purpose (none was given) — add one there if the family confirms it.
  Confirm the Google Maps pins before sharing.
- **Scratch threshold:** `SCRATCH_THRESHOLD` in `js/scroll.js` (fraction of the heart to scratch).

A full backup of the earlier, larger version of this folder is in `wedding-card-backup-2026-12-07.zip` on the Desktop.
