# Design principles

What William decided about the site and the fishing game, so that new work fits without asking again. The words are in [GLOSSARY.md](../GLOSSARY.md). When he decides something new, change it here in the same PR.

## The site

- The homepage is a game first, not a resume. Who William is stays in the title and the "Hi" card. The compendium, and the card of a species' first catch, can add one aside: a sentence or two in italics, in William's own voice, about what the fish has to do with him. Titles, date ranges and bullets were tried in the compendium and removed. Later catches of a species show neither its note nor its aside, so that they stay quick.
- The game loads fast on a phone: about 60 KB gzipped for the whole page, with no engine, no React and no image or sound downloads. [ADR 1](adr/0001-fishing-game-without-react-or-an-engine.md) has the reasons.

## The BTC page

- A comma can be a decimal one or a thousands separator, so amounts and prices accept both. "1,234" could be either: it counts as thousands, and the page says so while it is being typed.
- A buy price is optional, and can be added or changed later. The page only fills in today's price for an amount in USD, because it needs one to convert it.
- Checkboxes for merging entries only show after "Merge entries", so that the amounts have room on a phone.
- The holdings are drawn as gold pixel art coins at the top of the page. A part of a coin is filled from the left, so half a bitcoin is half a coin. Most people have less than 1 BTC, so that one coin is drawn large and in more detail. Bags, chests and vaults only come in from 10 BTC on.
- The amount is the headline, as "0.0375 bitcoin". The page never counts it in coins or bags, and there are no bronze or silver coins: William turned both down.
- An entry can be marked as in a retirement account. Those are a separate tally below the total, with their own smaller coins, and the visitor can add them to the total instead. "Total Holdings" always shows both and the sum. With everything in retirement accounts, the headline is that total, labeled "Retirement", instead of an empty coin.
- Entries in and outside a retirement account can't be merged, because the result would count in the wrong tally.

## Art

- Chunky, low-detail 8-bit pixel art that matches the first sprites. A detailed redraw of the fish, boat, fisherman, collie and cards was tried and turned down. There are no large portraits.
- The scenery is the exception: simple above the waterline, detailed below it, in all four seasons.
- The collie's only hat is the santa hat, in winter. A captain's hat for completion was removed on purpose.

## Large screens

- A big screen shows more of the lake, not larger pixels. At 1440p the game used to be zoomed in so far that the lake bed didn't fit and the fish bunched up in the middle. Now big screens show about 240 rows of art, which fits the bed and the mountains. Phones, most laptops and 1080p keep the size they had.
- The lake is wider where there is room: the shores move apart, and the fishing zone grows from 180 up to 300 art pixels. The number of fish grows with it (6 to 10), so everyone gets the same chances. In a simulation, a first completion takes 4.3 minutes at every width.
- On a 4K screen that isn't scaled, the buttons, cards and texts are twice as large, so that it looks like 1080p.

## The game

- Everything in the game can be finished quickly, and it should be sticky. That is why bait costs only three catches.
- Fishing needs only one tap or one key at a time, and a first completion takes about five minutes.
- Every species has its own fight. A mistake adds strain, and only the third one snaps the line.
- Prompts can look strange, as with the bonus species, but they never mislead. The line and the fish always tell the truth.
- The hint sits right on top of the reel's meter, because in playtests nobody saw it below the buttons at the top. It stays in one place, so it can be read during a wild fight, and above the water, so it never covers a cue.
- The bobber stays on the line during a fight, like a real slip bobber. It goes under while the fish pulls, and slides down to a fish that is in the air.
- The callout says what to do in one word at the bobber, and the hint on the meter says why. A whole sentence at the bobber was tried: it covered the crew and the meter.
  - It has the meter's colors: yellow for "tap", red for "wait". The tuna's shows how many taps are left.
  - It is above the surface, except while a fish leaps: then it is in the water, where there is room on every phone.
  - It says nothing during a trick, such as the squirrel's fake calm, because that would give it away.
  - "Tap" and "wait" stay for good. The "..." before a bite stops after three catches, like the basic hints.
- Any fish can swim in golden (2.5%) or shiny (1%), and never as both. Two achievements double these chances. All golden fish share one look. A shiny one gets colors of its own, and William picked each palette: the red snapper is Miami blue, for example. They are in `src/fish/shiny.ts`.
- Only one golden or shiny fish is in the lake at a time, counting the one on the line and the bonus species. While it is there, every new fish is a normal one.
- A golden or shiny fish is never a repeat: it is always a species that the visitor doesn't have in that variant yet. Once they have all of them, any species can return. That brings all the golden ones down from about three hours to under half an hour, and the shiny ones from about six hours to about one.
- Bait makes the hunt for golden and shiny fish less of a wait. Every three catches earn one throw, and the visitor holds one at most. It swaps every fish for new ones, and always brings a golden or shiny one that is missing, or any once none are.
  - It is earned and not on a timer, because the lake already refreshes itself while someone waits.
  - It is a button and not a tap on the collie, because barking would scare fish away and nobody would find it. The collie still barks at the throw. The button is on the rocks, where no fish swims, and comes with the first catch.
  - Until there is bait, the button is gray, says "Catch 2 more" and fills up with each catch. "Bait 1/3" was tried, but it read as having one bait. Bright gold means it can be thrown now, and parchment that it has to wait.
  - It can't be thrown while the line is out, or while a golden or shiny fish is in the lake. The one it brings comes from the edge at its own speed, and the bait is gone even if that fish gets away.
  - Three catches means a throw about every minute, and the first one within a visitor's first minute or so. With five it was every 1.7 minutes in a simulation.
  - In the same simulation, of a clumsy player, bait brings all golden fish down from 24 minutes to 12, and all shiny ones from 71 to 20. A first completion still takes about five. The price is that almost a third of all catches are golden or shiny.
- Golden and shiny fish swim in front of the others, so that none is hidden.
- A golden or shiny fish stays a shadow until that look of the species is in the compendium, even if the normal one was caught. Its tint and glitter show that it is special, and its colors are a surprise. There is no glitter on the line, where a flash can mean "tap now".
- Each variant has its own sticker, its own parade once every species has been caught in it (the bonus species isn't needed), and its own turn in the cheat: normal, then golden, then shiny.
- Seasons change the look and never the fish. There is no day and night.
- Sound is made in code, starts off, and only repeats what the screen shows. There is no music.
- Scenes that interrupt, such as the landing, are short and can be skipped. Reduced motion skips them.
- An update never costs a visitor their save.

## Achievements

- There are four, and each unlocks something:
  - Every species: golden fish show up twice as often (5%).
  - Every species in gold: shiny fish show up twice as often (2%).
  - Every species shiny: a shiny boat, in the sunset pink and orange that William picked. The visitor can turn it off.
  - Hidden, every golden species in the aquarium: the treasure.
- They are announced on the cards that were already there, never with a popup over the lake.
- The hidden one isn't mentioned in the compendium until it is earned. The card for every golden fish hints at it.
- An achievement stays once it is earned. The treasure itself still shows only while all the golden fish are in the aquarium.

## The aquarium

- It is the visitor's own collection. It starts empty, only they fill it, and it never holds a fish they didn't catch.
- It is bright blue and the same in every season, as a reward next to the murky lake.
- Left out on purpose: feeding, decorating, sharing and music. Treasure is the one decoration, because golden fish unlock it. Shiny fish don't.

## Tiny Atlas

- Visitors enter the regions from their AncestryDNA results, and each one becomes a tile on their board and a tiny world to walk around in. It is for anyone with results, so it starts at the region picker. William's own regions are the example.
- Each world is contained. The board is how you get from one to another, and the previous and next buttons swap directly. Walking from tile to tile was left out, because the edges of two regions never fit together.
- The board is a squashed map: north at the top, west on the left, with open sea in the gaps. Percentages are optional, and only make the base of a tile taller.
- It is for exploring. There are no goals, scores or ways to fail. A light goal could come later, once the worlds are nice to visit by themselves.
- Visitors can see which spots they have seen. Each world has a count that opens a list, where the seen ones can be read again, and the board has a diamond for each spot. A solid diamond is seen. It is saved in the browser, also for William's board. A spot is known by its title, so a new title makes it unseen again.
- A world shows the landscape, buildings, plants and animals of a place, and never people. Landmarks from different places in a region can stand side by side. That avoids costume stereotypes. A region that is named after a people gets a real town or quarter from their history.
- Every world has a note of two or three sentences, two or three spots with a fact each, and a link to the source of each fact. The facts come from Wikipedia where it has them, in our own words, and checked against the article. Say less when the sources disagree.
- Every world has one fixed mood, such as a midsummer evening in Sweden, instead of the real time and weather.
- Low-poly with flat colors and soft light, like a tabletop diorama. Everything is made in code. It doesn't look like the fishing game on purpose.
- The visitor is a mascot on two legs with a backpack: a bear, a cat or a collie. They share one body, are only for looks, and don't belong to any region.
- Sound is ambience made in code, such as wind and birds, and off until the visitor turns it on. There is no regional music, because of licenses and stereotypes.
- All 302 regions can be picked. One without a world gets a simple landscape that says it isn't built yet.
- On a phone the view comes first. All buttons are icons in one bar at the bottom left, next to Jump, and only the card is at the top. The note from arriving closes once the visitor walks on.
- It works on phones from the start, loads less than 300 KB compressed, and shows the worlds as text where there is no WebGL.
