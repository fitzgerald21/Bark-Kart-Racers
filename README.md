# Bark Kart Racers

A 3D dog kart racer that runs in the browser, made for phones.

**Play:** https://fitzgerald21.github.io/Bark-Kart-Racers/

Eight dogs, seven AI rivals, three laps, and four maps: Biscuit Bay, Counter Attack, Sweet Dreams and Golden Isle.

## Controls

| | Touch | Keyboard |
|---|---|---|
| Steer | Slide pad, arrow buttons or tilt | Arrow keys or A/D |
| Drift | Hold **Drift** in a turn, let go for a boost | Space |
| Use a treat | Tap the bowl (swipe down to throw a ball backwards) | E |
| Brake | **Brake** | Down |

You accelerate automatically. Gamepads work too. For tilt steering, allow motion access and lock your screen rotation.

## Changing the game

Edit the files in `src/`, not `index.html`, which is generated from them. You need Node and Python 3.

```sh
npm install
npm run build
python3 -m http.server   # then open http://localhost:8000
```

| File | What it holds |
|---|---|
| `page.html` | Page layout, menus and styles |
| `01-core.js`, `02-geo.js` | Maths and modelling helpers |
| `03-track.js`, `04-world.js` | Track system and Biscuit Bay |
| `05-dogs.js` | Dogs and karts |
| `06-fx.js`, `07-items.js` | Particles, pickups and their odds |
| `08-race.js` | Driving, rivals, difficulty and race rules |
| `08k-kitchen.js`, `08n-dream.js` | Counter Attack and Sweet Dreams |
| `08p-isle.js` | Golden Isle (spoilers: play it first) |
| `09-audio.js` | Music and sound effects |
| `10-main.js`, `11-ui.js` | Game loop, cameras, input and interface |

## Credits

Built with [three.js](https://threejs.org) (MIT). Fonts: Chango and Kanit (SIL Open Font License).
