# SHADOWBORN · Blacksite 09

A third-person stealth game built with Three.js and Vite. Find Mira, Dev and Noor across three floors of a research facility, evade nine guards and escort the survivors to the green square outside. Leave early after a rescue, save all three or get captured.

## Field guide

You have three detachments per mission. Each lasts 30 seconds and ends immediately on recall. Guards see your abandoned body while you scout. Use the body radar to watch for trouble. Each trip allows five distinct patrol tags and two interactions with light relays or intercoms. Scanning reveals nearby civilians through walls. You must approach in person to escort them.

| Input | Action |
| --- | --- |
| WASD or arrows, drag | Move and rotate camera |
| Shift, Ctrl, Space | Sprint, sneak, jump |
| Q, F, V | Detach or recall, scan, read a violet memory |
| E, C | Interact or take lift up, take lift down |
| R | Possess a nearby guard once for up to ten seconds |
| X | Exchange position and spend all remaining charges before starting an escort |
| B | Send the body forward for two seconds |
| Tab, Esc | Map, pause |

Try the west entrance first. The north lift serves every floor. Rest behind cover if the exposure bar rises. A blackout shortens sight lines for 25 seconds. The entire mission can be completed on foot.

## Run locally

Use Node.js 22.12+ and a WebGL 2 browser.

```sh
npm ci
npm test
npm run dev
```

Run `npm run build` for the static production build in `dist/`. Run `npm run preview` to serve that build locally.

The mission simulation and automated tests run independently of the renderer. The game generates the environment and character models in code. Audio effects are opt-in. Mission progress lasts for the current run.
