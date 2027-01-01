# Tiny Atlas uses Three.js, and builds its worlds from data

Tiny Atlas shows small 3D worlds. It uses plain Three.js on its own HTML page, without React or a game engine. Each finished world is one data file, and a shared kit of parts turns it into geometry in the browser.

## Considered options

- **Babylon.js or PlayCanvas**: full engines with physics and cameras. The worlds are small and nearly flat, so a height function and a few circles and boxes are enough to walk on and bump into.
- **React Three Fiber**: adds React to a page that is mostly canvas.
- **Unity or Godot**: a much larger download.
- **Models made in Blender**: nicer details, but a download for each world, and too much work for 302 regions.

## Consequences

- Three.js is most of the download, about 140 of 200 KB compressed. Only `atlas.html` loads it.
- A new world needs no changes to the engine. A new landmark does need a new part, in `landmarks.ts`, `buildings.ts` or `things.ts`. `props.ts` puts all parts in one list.
- Everything in a world is merged into a few meshes. That keeps a board of many tiles fast, but single trees can't move. Only parts that turn, such as the sails of a windmill, get a mesh of their own.
- The same seed always gives the same world, so the tile on the board matches the world inside.
