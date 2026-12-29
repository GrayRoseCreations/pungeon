# Beware the Pungeon: Realm of the Badger King

A dice and card dungeon crawl by GrayRose Creations Games. Roll to build power, play cards to bend the odds, and set before you bust.

No install and no build step: it is plain HTML, CSS and JavaScript.

| Command | What it does |
| --- | --- |
| `npm start` | Runs the game at http://localhost:8000. Needs Python |
| `npm test` | Checks the rules, cards, badgers, loot and music. Needs Node.js 22 |
| `npm run simulate` | Plays whole runs to check how hard the game is |

- `js/data.js` has every card, badger, piece of gear and price. Change balance here, then run the simulator.
- `js/rules.js` runs fights and dungeon runs. It knows nothing about screens.
- `js/app.js` has the screens, `js/art.js` draws all the pixel art, and `js/audio/` makes all sound and music in code.

The rules come from "Beware the Pungeon - Consolidated Game Design Document" in Google Drive. Progress is saved in the player's browser.

Every push to `main` deploys the site to GitHub Pages. This needs Settings > Pages > Source set to "GitHub Actions".
