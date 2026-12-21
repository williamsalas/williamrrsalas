# The fishing game uses plain TypeScript and a canvas

The fishing game is the homepage, so it has to load fast on a phone. We build it as its own HTML page, with a plain TypeScript canvas for the scene and normal HTML for the compendium and other text. It shares only the analytics loader with the React app, and it uses no game engine, because one screen with a fixed boat needs little of what an engine offers.

## Considered options

- **A React route, like `/btc`**: familiar, but it loads React and Font Awesome for a page that is mostly canvas.
- **A game engine such as Phaser**: useful for physics, cameras and many scenes, none of which this game has. It would be most of the download.

## Consequences

- Text that people or search engines need to read, such as the "hi" card, belongs in the HTML and not in the canvas.
- The repo has two styles of front-end code: the game at `/`, and the React app at `/about` and `/btc`. Moving between them loads a new page.
