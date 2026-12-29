# Bark Kart Racers

A 3D dog kart racer that runs in the browser, made for phones.

**Play:** https://fitzgerald21.github.io/Bark-Kart-Racers/

Eight dogs, seven AI rivals, three laps, and four maps: Biscuit Bay, Counter Attack, Sweet Dreams and Golden Isle.

## Controls

| | Touch | Keyboard | Controller |
|---|---|---|---|
| Steer | Slide pad, arrow buttons or tilt | Arrow keys or A/D | Stick or d-pad |
| Drift | Hold **Drift** in a turn, let go for a boost | Space or Shift | A, R or ZR |
| Use a treat | Tap the bowl (swipe down to throw backwards, up to throw a puddle ahead) | E, X or Enter (with Down or Up) | L, ZL, X or Y (with down or up) |
| Look back | **Look back** | C | Hold the right stick down |
| Brake | **Brake** | Down or S | B |
| Pause | Pause button | Esc | Plus |
| Menus | Tap | Arrows, Enter, Esc | Stick or d-pad, A, B |

Golden bones on the road each make you a little faster, up to ten; a hit or a fall costs three. Tap Drift as you leave a ramp or a roadside wedge for a trick boost.

Tap the bowl while it spins to stop it early. Finish in the top three to win a trophy for that map and difficulty, or enter the four-map cup from the map screen and race for points.

You accelerate automatically. Choose slide pad, arrow buttons or tilt on the dog screen, or in Settings from the title screen or mid-race. For tilt steering, allow motion access and lock your screen rotation.

## Controllers and two players

Pair a controller over Bluetooth or USB and press any button on it. The game treats the first button you press on the title screen as A, so press A there. If A and B feel swapped, change it in Settings.

With two controllers, choose **2 players** and press A on each. The screen splits in two, with player 1 on top and player 2 below. A keyboard can stand in for one controller, or two people can share one: WASD, Space and E on the left; arrows, `/` and Enter on the right. Two-player races do not count towards your records.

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
| `10-main.js`, `11-ui.js` | Game loop, cameras, split screen, input and interface |
| `10b-pads.js` | Controllers, menu navigation and two-player setup |

## Credits

Built with [three.js](https://threejs.org) (MIT). Fonts: Chango and Kanit (SIL Open Font License).
