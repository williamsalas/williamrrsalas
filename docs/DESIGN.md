# Design principles

What William decided about the site and the fishing game, so that new work fits without asking again. The words are in [GLOSSARY.md](../GLOSSARY.md). When he decides something new, change it here in the same PR.

## The site

- The homepage is a game first, not a resume. Who William is stays in the title and the "Hi" card. The compendium, and the card of a species' first catch, can add one aside: a sentence or two in italics, in William's own voice, about what the fish has to do with him. Titles, date ranges and bullets were tried in the compendium and removed. Later catches of a species show neither its note nor its aside, so that they stay quick.
- The game loads fast on a phone: about 60 KB gzipped for the whole page, with no engine, no React and no image or sound downloads. [ADR 1](adr/0001-fishing-game-without-react-or-an-engine.md) has the reasons.

## Art

- Chunky, low-detail 8-bit pixel art that matches the first sprites. A detailed redraw of the fish, boat, fisherman, collie and cards was tried and turned down. There are no large portraits.
- The scenery is the exception: simple above the waterline, detailed below it, in all four seasons.
- The collie's only hat is the santa hat, in winter. A captain's hat for completion was removed on purpose.

## The game

- Fishing needs only one tap or one key at a time, and a first completion takes about five minutes.
- Every species has its own fight. A mistake adds strain, and only the third one snaps the line.
- Prompts can look strange, as with the bonus species, but they never mislead. The line and the fish always tell the truth.
- Seasons change the look and never the fish. There is no day and night.
- Sound is made in code, starts off, and only repeats what the screen shows. There is no music.
- Scenes that interrupt, such as the landing, are short and can be skipped. Reduced motion skips them.
- An update never costs a visitor their save.

## The aquarium

- It is the visitor's own collection. It starts empty, only they fill it, and it never holds a fish they didn't catch.
- It is bright blue and the same in every season, as a reward next to the murky lake.
- Left out on purpose: feeding, decorating, sharing and music. Treasure is the one decoration, because golden fish unlock it.
