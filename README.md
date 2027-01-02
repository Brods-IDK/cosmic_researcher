# Cosmic Researcher

A multiplayer VR exploration game that runs in the browser. You move by pushing off surfaces with your hands. It also plays on a computer or phone.

## Play it

You need [Node.js](https://nodejs.org) 18 or newer. In this folder:

```bash
npm install
npm start
```

Open http://localhost:8080. Anyone on the same server lands in the same public ship, or can use a 4-letter room code from the ship's computer.

### On a Quest

VR and microphones only work on `https://` addresses. The quickest way is a free temporary tunnel ([install cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/)). Keep `npm start` running and, in a second terminal:

```bash
cloudflared tunnel --url http://localhost:8080
```

Open the `https://….trycloudflare.com` address it prints in the Quest browser and press **Enter VR**. Friends can use the same address.

On your own Wi-Fi only, `HTTPS=1 npm start` also works: open `https://<your computer's IP>:8080` and accept the certificate warning.

### Keep it online

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/Brods-IDK/cosmic_researcher)

This puts the game on [Render](https://render.com) at its own `https` address, which works in a Quest. On the free plan it goes to sleep after 15 minutes with nobody playing, then takes about a minute to wake up. The free plan also limits downloads each month: a first visit uses about 21 MB, and return visits use almost nothing.

Any other host that runs Docker or Node with WebSockets works too. The `Dockerfile` listens on `PORT`. Run a single instance: rooms live in memory, so a restart ends the runs in progress. Players keep their coins and index.

## Controls

| | VR | Computer |
|---|---|---|
| Move | Push off floors and walls with your hands | WASD, Space |
| Turn | Right stick | Mouse |
| Scan | Hold right trigger | Hold left mouse |
| Use power | Hold left trigger | Hold right mouse |
| Choose a power | Look at the left watch, swipe it, then hold a finger on it for 1.75 s | Hold Q, scroll, hold left mouse |
| Take out a weapon | Reach to your waist with either hand and hold grip: primary on your left, secondary on your right, other in the middle. Let go to put it back | 1, 2 or 3. Press the same number to put it back |
| Use a weapon | Trigger of the hand holding it. Swing blades and bats | Hold left mouse |
| Heal | Hold a bandage or medkit on yourself or a teammate and hold its trigger for 1 s | The same with 3 and left mouse. Aim at a teammate to heal them |
| Press buttons | Poke, or point and pull the trigger | Click |
| Go home during a run | Panel above the left watch | H twice |
| Spawner, on your own planet | Tap the left watch to open the index, then point with your right hand and pull the trigger. Left stick turns what you hold | Q opens the index, left mouse places, scroll turns |

Powers are off while your left hand holds something. Guns show a red laser to where they will hit. Cave entrances are boarded up: burn the planks with Fire. The microphone light is in the bottom left corner.

## Planet Maker

Through the door by the big window on the ship. Name a planet, choose its size, sky, time of day and moons, and press **Create Planet**. On your planet, put a Planet Area or Cave Area in any empty hole, on the surface or in a cave, then add up to 10 Flora and 5 Fauna to each. Everything there is friendly, and caves are open. The gate takes you home. Each player has one planet, and **Visit planets** lists everyone else's.

A planet is saved in its maker's browser and sent to the server when they join. The server also keeps a copy in `DATA_DIR` (`.data` by default). Hosts without lasting storage, such as Render's free plan, forget that copy when they restart or go to sleep, and a planet comes back the next time its maker joins.

## Change things

- `public/shared/config.js`: every price, timer, damage number, upgrade and card.
- `public/shared/species.js` and `areas.js`: flora, fauna, planet areas and cave areas. `caves.js` shapes the cave systems, and `maker.js` holds the rules for planets that players make.
- `tools/bake/`: the scripts that sculpt the models. `npm run bake` rebuilds them.
- `npm test`: checks the rules and the server. `npm run preview`: builds a solo copy in `dist/`.

## Good to know

- Progress is saved in each player's browser, so a determined player can edit their own coins. Stop that with accounts and a database before a public release with rankings.
- Voice goes directly between players. Some networks block that; set `ICE_SERVERS` to a JSON list that includes a TURN server to fix it.
- Graphics quality is on the ship's computer, under Settings.
