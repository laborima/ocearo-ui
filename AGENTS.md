# Ocearo: guide for coding agents

For any coding agent (Claude Code, Codex…) and any contributor. It covers **ocearo-ui**, the display; the goal and the rules also hold for [ocearo-core](https://github.com/laborima/ocearo-core), the voice and engine side.

## The goal

**Ocearo works on every boat, with all its features, in all the waters of the world.** The boat it is developed on is only one of them. Every change must be:

1. **Safe**: never a wrong value, never a silent alarm.
2. **Universal**: any boat, any equipment, any waters.
3. **Fast**: smooth on a Raspberry Pi 5, which also runs the Signal K server.
4. **Simple**: read at a glance, at sea, by a tired crew.

When two of them conflict, the first in the list wins.

## Safe

- A missing, stale or invalid value shows nothing, or says it is missing. Never a default, an estimate or sample data presented as real.
- An estimated or forecast value is marked as such.
- An alarm does not depend on the internet, on the AI or on the page that is open. If the display cannot sound it, it says so.
- What moves the boat or cuts equipment (autopilot, tack, gybe, switches) needs a deliberate action, a confirmation where a mistake is dangerous, and shows the server's refusal.
- The closest approach and the right of way are worked out in `app/components/utils/collision.cjs`, the same file as in ocearo-core: change both together.
- Signal K accounts and rights are respected. No password, token, boat name or home port in the code, the logs or the captures.

## Universal

**Boats**

- Sail or motor, monohull or multihull, one or several engines, tiller or wheel, fixed or lifting keel, with or without autopilot, radar or wind sensor.
- Never assume an instance name: engines, batteries and tanks can be called `port`, `main`, `0` or anything else. List what the server has.
- Dimensions, draft and polar come from "My boat" (`useBoat` in `app/components/boat/boatStore.js`), never from a constant for one boat. Any of them can be missing: hide what depends on it.
- The boat's profile and its polar are checked and worked out in `app/components/utils/boat.cjs`, the same file as in ocearo-core: change both together.
- Bomea is optional: everything works without an answer from it.
- Several sources or paths can give the same value (true or magnetic heading, the depth references, both course paths). Handle the usual ones and never mix references.
- Use standard Signal K paths and APIs first. Check with `useSignalKFeatures` that the server has an optional API, and hide the control when it does not.

**Waters**

- Both hemispheres, both sides of the 180th meridian, high latitudes.
- Buoyage of IALA regions A and B.
- With or without tide, water below chart datum, local chart datums. The tide coefficient is French: show it only where it means something.
- A local source (SHOM, EMODnet, a tide table) improves a region; the feature must also work elsewhere with a worldwide source, or say that there is no data here.

**Crews**

- Signal K values are SI. Convert at display only, with `utils/UnitConversions.js` and the units chosen in the settings.
- Every text goes through i18next and exists in all the files of `app/i18n/locales/`. No text written in a component.
- Local time and date formats, day and night themes, touch screens from the phone to the chart table.

## Fast on the Raspberry Pi 5

- The Pi draws with the reduced profile of `utils/RenderProfile.js` (30 fps at most, 75 % resolution, no antialiasing). A costly effect is lighter or off there.
- Measure the frame rate on a real Pi before and after a change to the 3D view. Without a Pi, say that it was not measured.
- No allocation, no new material and no React state in `useFrame`. Reuse geometries and materials, draw repeated objects as instances, free what is removed.
- Use `3dview/Line.js`, not the `<Line>` of drei, which recompiled its shaders at each render.
- Data arriving many times a second is kept in refs or a store, then published at a limited rate, as `AISContext.js` does.
- Load a heavy view only when it opens. Everything needed at sea works offline.

## Code

- Next.js static export, React, Three.js with React Three Fiber, Tailwind CSS 4, i18next. JavaScript, no TypeScript.
- No new dependency without the maintainer's agreement.
- Code, comments and documentation in English. The README also exists in French: keep both in step.
- Look for an existing hook, service or utility before writing one. Small changes, nothing beyond the request.
- Colours are the tokens of `app/globals.css` (`oBlue`, `oRed`, `hud-main`…), so that the day, dark and night themes work. The night theme stays red.

| Where | What |
|---|---|
| `app/components/3dview/` | The 3D scene: boats, sea, AIS, seamarks, compass |
| `app/components/boat/` | My boat: page, reminder, store |
| `app/components/alarms/`, `mob/` | Alarms and person overboard |
| `app/components/context/` | Live data, navigation, weather, tides |
| `app/components/services/` | Calls to Signal K |
| `app/components/utils/` | Calculations without display, each with its tests |
| `app/components/dashboard/`, `battery/`, `engines/`, `autopilot/`, `logbook/` | The other views |
| `e2e/` | Trials in a real browser |

## Before saying it is done

```bash
npm run lint
npm test
npm run build
npm run test:alarms    # after a change to alarms, position or connection
npm run test:display   # after a change to what is displayed
```

- A calculation comes with a test next to it (`*.test.mjs`), with cases from the southern hemisphere and across the 180th meridian when it uses a position.
- A new display is tried without its data, and on one of the other boats and waters of `e2e/profiles.mjs`.
- Say what was tested and what was not.
- Add a line to the `CHANGELOG.md` for what the crew will see, and update `TODO.md`.

## Git and releases

- One-line commit messages in English: `[Type] Description` or `Fix #123 - [Bug] Description`. Types: Feature, Bug, Setup, Cleanup, Migration, Security, Merge. No `Co-Authored-By`, no "Generated with".
- Work on a branch. **A push to `main` publishes**: npm when the version is new, the GitHub release and the website.
- Commit only the files of the change. Push, merge, tag or publish only when the maintainer asks.
