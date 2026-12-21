# The fishing game uses plain TypeScript and a canvas

The fishing game will become the homepage, so it has to load fast on a phone. We build it as its own HTML page at `/fish`, with a plain TypeScript canvas for the scene and normal HTML for the compendium and other text. It does not share the React app's code, and it uses no game engine, because one screen with a fixed boat needs little of what an engine offers.

## Considered options

- **A React route, like `/btc`**: familiar, but it loads React and Font Awesome for a page that is mostly canvas, and it needs the `404.html` redirect.
- **A game engine such as Phaser**: useful for physics, cameras and many scenes, none of which this game has. It would be most of the download.

## Consequences

- Text that people or search engines need to read, such as a future biography, belongs in the HTML and not in the canvas.
- The repo has two styles of front-end code until the React homepage is retired.
