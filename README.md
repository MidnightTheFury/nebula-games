# Nebula

The Nebula games site. `index.html` is the whole site in one file. Open it from your computer or paste it into an online HTML editor; it lists everything in the `games` folder here.

- Add a game: upload `Name.html` and a `Name.png` (or .jpg/.jpeg) cover into `games/`.
- Folder games: `games/Name/index.html` plus their files. A `*.pack.zip` inside is unpacked when the game starts.
- Flash games: a folder with `index.html`, `game.swf` and an empty `include-_ruffle` file; they share the Flash player in `games/_ruffle`.
- GBA/GB/NES/SNES: `games/Name.gba` (etc.) plus a cover.
- `site.json`: announcement, theme, maintenance mode, and pinned/hidden/tags per game.
