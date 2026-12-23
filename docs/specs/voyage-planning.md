# Passage planning, race planning and race start

Status: **draft, to be reviewed**. Nothing here is built yet. Next step: a mock-up with made-up data, in its own branch (see [Phases](#10-phases)).

Covers both repositories: `ocearo-ui` (screens) and `ocearo-core` (calculation, voice, storage).

## 1. What we want

Ocearo shows where the boat is and what is around it. It does not yet help to decide **where to go, when to leave and which way**. Three features, on one shared engine:

| Feature | The question it answers | Where |
|---|---|---|
| **Prepare my day** | "Today I go to Saint-Martin-de-Ré. When do I leave, which way, with what wind?" | Logbook, new *Prepare* tab |
| **Race planning** | "Here is the course. What is the theoretical best route, and how long does it take?" | Logbook, *Prepare* tab, *Race* type |
| **Race start** | "Where is the line, which end is better, when do I go?" | 3D view, in `racing` mode |

A plan is the first page of the day's logbook: prepared the evening before, followed during the day, compared with what really happened in the evening.

## 2. What already exists

| Piece | Where | Reused for |
|---|---|---|
| Polars, draft (0.90 m board up, 1.90 m down), manoeuvre penalties | core `config/boats/dufour310gl.json` | Boat speed, depth limit |
| SHOM depth grids, 5 to 20 m on the coast, chart datum | core `src/bathymetry/` (`sampleRegion`) | Water under the keel |
| Tide extremes over 7 days, chart datum | `signalk-tides` API | Tide height at any time |
| Wind forecast grid, 48 h, hourly | UI `3dview/meteo/windField.js`, `globe/globeForecast.js` | Routing |
| Current forecast, Mercator, ~8 km | UI `3dview/meteo/currentField.js` | Routing, with its limits (section 9) |
| Laylines, two-tack solution | UI `useLaylines.js`, `compass/tacking.js` | Race, start |
| Waypoints, routes, active route | Signal K resources and course APIs, UI `SignalKService.js` | Following the plan |
| Buoys and beacons (OpenSeaMap) | UI `3dview/seamarks/` | Dangers, race marks |
| Voyage recording and replay | UI `replay/` | Planned against sailed |
| Racing mode, tactical advice, voice with priorities | core `analyses/racing.js`, `voice/` | Start countdown |

**Missing:** a routing engine, a plan object, harbour data, any notion of a start line, and a forecast on the server (each screen downloads its own today).

**To put right first:**

- The UI and the core have **two different polars** (`public/boats/default/polar/polar.json` and `dufour310gl.json`). A plan and a performance figure would disagree. The core's becomes the only source, served to the screens.
- `racing.js` reads `maneuverPenalties.tack`, the file says `tackSeconds`: the boat's own penalties are ignored and the defaults used.
- The depth grids need the `7z` command on the server to be extracted.

## 3. Prepare my day

### 3.1 The crew's path

1. Open *Logbook → Prepare*. The departure is where the boat is.
2. Type or pick the destination: harbour, anchorage, saved waypoint or a point on the map.
3. Choose the day and, if wanted, a limit: *arrive before*, *back before*, *not before*.
4. Ocearo answers with **one recommended departure**, and shows why.
5. Adjust: move the departure time along the timeline, drag the route, lock a waypoint.
6. *Save to logbook*, then *Follow* at departure.

### 3.2 The screen

```
┌ Prepare ─────────────────────────────────────────────────────────┐
│ La Rochelle ──► Saint-Martin-de-Ré        [ Today ▾ ] [ + stop ] │
├──────────────────────────────┬───────────────────────────────────┤
│                              │  Leave at 09:40                   │
│        3D chart              │  Arrive around 12:10 (11:50–12:40)│
│   route coloured by          │  14.2 NM · 2 h 30 · 1 tack        │
│   water under the keel       │  Under sail 85 % · motor 15 %     │
│   wind arrows at the time    │  Wind W 12 kn, gusts 17, then 15  │
│   the boat gets there        │  Least water: 2.1 m at 11:35      │
│                              │  Last departure: 10:50            │
│                              │  ⚠ Harbour gate: hours to check   │
├──────────────────────────────┴───────────────────────────────────┤
│ 06    08    10    12    14    16    18    20                     │
│ tide  ▁▂▄▆█▇▅▃▁                                                  │
│ wind  → 8   → 12   ↗ 15   ↗ 18                                   │
│ leave ░░░░██████░░░░░░░░   green: fits · grey: does not, and why │
├──────────────────────────────────────────────────────────────────┤
│ Return ○ none ● same day ○ later   [Save to logbook]  [Follow]   │
└──────────────────────────────────────────────────────────────────┘
```

The times and distances are examples, not a calculation.

- The **departure bar** is the heart of the screen. Every half hour of the day is tried; a tap on a grey slot says what blocks it ("0.4 m short at the entrance at 13:20").
- The 3D chart is the existing one. Moving the time slider moves the boat along the route, with the tide, wind and sails of that moment.
- On a phone: result first, then timeline, then chart.

### 3.3 What decides the departure

Checked in this order. The first four rule a departure out, the others rank what is left.

1. **Water under the keel** all along the route, at the time the boat gets there.
2. **Harbours**: sill, gate hours and entrance depth, on departure and on arrival.
3. **Clearance under bridges**, with the tide (the Île de Ré bridge on this very route).
4. **The crew's limits**: maximum wind and gusts, daylight only, arrive before.
5. Duration, share under sail, comfort (wind angle, wind against current), margin before the gate closes.

Water under the keel = tide height at that time + charted depth − draft − safety margin (default 0.5 m, plus an allowance for waves when they are forecast). With a lifting keel both draughts are tried, and the plan says where the board must be up.

### 3.4 In the logbook

Saving a plan writes one logbook entry of type `plan`: route, times, forecast used and its time, tides, crew limits, and a checklist (fuel, water, weather read, safety gear). In the evening the page shows planned against sailed: times, distance, average speed, engine hours.

## 4. Race planning

1. Create the race: name, day, start time, boats' classes if wanted.
2. Lay the course: start line, marks **with the side to leave them on**, gates, finish line, forbidden areas. From the map, from existing buoys, from typed coordinates or from a GPX file. A course can be saved and reused.
3. Ocearo computes the **theoretical route** for the start time: tacks and gybes, time at each mark, sail to carry on each leg.
4. Compare: routes for a start ±30 min, for the wind 20 % weaker or stronger or shifted by 10°, and "left side" against "right side" of each beat.
5. During the race: distance and time to the mark, gain or loss on the plan, and a new route on request.

Result per leg: heading, wind angle, expected speed, sail and reefs, duration, current, next manoeuvre.

The spread between the wind variants is shown with the result: a route that only wins if the forecast is exact is not a safe choice.

**Rules.** Most racing rules restrict outside help during a race. A *race rules* switch freezes the plan at the preparatory signal: no new routing and no forecast download. The crew decides, with the sailing instructions in hand.

## 5. Race start

### 5.1 What it says

- **Time to the gun**, set by one tap on a signal, with *sync* (round to the minute) and *+1 / −1 min*. Sequences: 5-4-1-0, 3-2-1-0, free.
- **Time to burn** = time to the gun − time to reach the line. This is the "when do I go":
  - more than 0: too early, slow down or sail further;
  - about 0: **go**;
  - less than 0: late, by that many seconds.
- **Distance to the line** from the bow, square to the line.
- **Favoured end** and by how much, in boat lengths. For a line of length L, off square to the wind by an angle θ, the gain is L × sin θ.
- **Over the line** (OCS): red, spoken, with the way back.

The time to reach the line uses the boat's present speed, then the polar for the heading sailed, with an acceleration measured from the boat's own starts (default value until there are some).

### 5.2 Setting the line

Tap *Pin* when passing the pin end, *Boat* when passing the committee boat; or pick two marks on the map. The GPS antenna is not the bow: the distance from antenna to bow is a boat setting. The wind used is the average of the last minutes, with the shift shown.

### 5.3 The 3D view

```
          wind
           │
   PIN ●━━━▼━━━━━━━━━━━━━━━━● COMMITTEE      favoured end lit green
        ╲   zone of doubt   ╱                (width = GPS accuracy)
         ╲   ░░░░░░░░░░░   ╱
          ╲               ╱   laylines to both ends
           ╲    ▲ boat   ╱
            ╲   ┆ ghost: where we are at the gun
   ┌──────────────────────────────┐
   │   1:24        GO IN 0:18     │  big, readable from the helm
   │   line 85 m   pin +1.5 len   │
   └──────────────────────────────┘
```

- Camera behind the boat, looking at the line; a tap switches to the view from above.
- The line is a curtain on the water: grey before, green when "go", red when over.
- A **ghost boat** stands where we will be at the gun if nothing changes. It must touch the line at zero.
- Other boats from AIS keep their usual drawing.
- At the gun the view turns into the first leg, with its laylines.

### 5.4 The voice

Minutes, then 30, 20, 10, 5, 4, 3, 2, 1; "Go" when the time to burn reaches zero; "Over the line". During the last minute only the start and real dangers are spoken.

## 6. The engine

In `ocearo-core`: every screen shows the same plan, the voice can follow it, and it keeps running with the screens off. In a **worker thread**: a calculation must never delay an alarm.

**Method: time-dependent shortest path on a grid.** Isochrones suit the open sea; along a coast, islands, shoals and gates cut them into pieces, whereas a grid takes them in naturally.

- State: cell and heading, so that each tack costs its real time.
- Cost of a step: distance ÷ speed over the ground, with the wind, current and tide **of the moment the boat is there**.
- Speed: polar × an efficiency (default 85 %, then learnt from the boat's own log), plus the current. Under a chosen speed (default 3 kn) the engine takes over, unless *sail only*.
- Each step reads the shallowest charted depth between the two cells, not only their centres.
- Two passes: coarse for the whole day of departures, then fine around the best ones. The route is then simplified into a few waypoints and **checked again on the original depth grid**.
- Cells without a survey are not sailed through. If there is no other way, the leg is drawn dashed and marked *not checked*.

Waiting is not part of a route: trying every departure time covers it. An anchorage where one waits for the tide is a stop, added by the crew.

First estimate for a 30 NM square at 200 m: about 77,000 cells and 1.2 million states with 16 headings. Whether a Raspberry Pi 5 does a whole day in an acceptable time is **not known**: to be measured at the start of phase 2. Target: under 10 s for the first answer, under 60 s for the full day, with progress shown.

## 7. Data

### 7.1 The plan

```json
{
  "id": "uuid",
  "type": "day | race",
  "name": "La Rochelle – Saint-Martin-de-Ré",
  "status": "draft | saved | followed | done",
  "from": { "name": "", "position": {}, "harbourId": "" },
  "to": { "name": "", "position": {}, "harbourId": "" },
  "stops": [],
  "constraints": {
    "notBefore": "", "arriveBefore": "", "daylightOnly": true,
    "maxWind": 20, "maxGust": 28, "depthMargin": 0.5, "propulsion": "mixed | sail | motor"
  },
  "departure": "2026-07-04T07:40:00Z",
  "legs": [{
    "from": {}, "to": {}, "start": "", "end": "", "heading": 0,
    "twa": 0, "tws": 0, "speed": 0, "sails": "", "reefs": 0, "motor": false,
    "minDepth": 0, "minDepthAt": "", "checked": true
  }],
  "alternatives": [],
  "sources": { "wind": "", "windIssued": "", "tideStation": "", "depth": [], "current": "" },
  "race": { "start": {}, "marks": [{ "position": {}, "side": "port" }], "finish": {}, "forbidden": [] },
  "routeId": "Signal K route once followed"
}
```

SI units and UTC on the wire, as in Signal K; `maxWind` and `maxGust` are shown here in knots for reading and stored in m/s.

Plans live in the plugin's data directory. *Follow* writes a standard Signal K route and makes it active, so that other apps and the autopilot see it. Ocearo never engages the autopilot by itself.

### 7.2 Harbours

No free source was found in the project for sill heights and gate hours, and **a wrong gate time is worse than none**. So:

- name and position come from OpenStreetMap, kept offline;
- depth of the entrance comes from the depth grid;
- sill height, gate rule (for example "from HW −x to HW +y"), VHF channel and air draft are **typed by the crew**, with the source and the date;
- until then the plan says *hours to check* and never makes them up.

### 7.3 Forecasts

The server downloads and keeps wind, gusts, waves and current for the area, and every screen reads that copy. A plan keeps the forecast it was made with. When a newer one changes the arrival by more than 20 minutes, or breaks a limit, Ocearo says so.

## 8. HTTP API (ocearo-core)

| Endpoint | Method | |
|---|---|---|
| `/plans` · `/plans/:id` | GET, POST · GET, PUT, DELETE | Saved plans |
| `/plans/compute` | POST | Start a calculation, returns a job |
| `/plans/jobs/:id` | GET, DELETE | Progress and result, cancel |
| `/plans/:id/follow` | POST | Write and activate the Signal K route |
| `/harbours` · `/harbours/:id` | GET · PUT | Search, crew's notes |
| `/race/courses` | GET, POST, PUT, DELETE | Saved courses |
| `/race/start` | GET, PUT | Line, countdown, sync |
| `/boat` | GET | Dimensions, polars |

Reading for every account, writing for those with write access, as the rest of the plugin. The countdown is held by the server, so that the helm's screen, the chart table and the voice agree. Each screen measures its offset from the server's clock.

## 9. Limits to state on screen

- **A planning aid, not a passage plan checked by a skipper.** Same notice as the rest of Ocearo.
- **Currents.** The model has a cell of about 8 km: it does not see the stream in a narrow pass. Routes through one carry a warning.
- **Depths.** Surveys are dated, sandbanks move. Outside the SHOM grids the relief is too coarse to clear a route near the coast: *not checked*.
- **Tide.** Prediction only; pressure and wind move the real level by some tens of centimetres.
- **Not in the data today:** traffic lanes, regulated areas, fishing gear, works. The crew can draw forbidden areas.
- **GPS at the start.** A few metres of error, more than what decides a start: the line is drawn with its zone of doubt.
- **Offline.** Planning works on what was downloaded; the age of the forecast is always shown.

## 10. Phases

| Phase | Content | Done when |
|---|---|---|
| **0. Mock-up** | The three screens in the app, made-up data, no calculation. Branch `feature/voyage-planning-mockup` | The screens are approved, at 1280×720, on a phone and in red night mode |
| **1. My day, simple** | One polar source, plans saved, harbours, route drawn by hand, times, depth and tide checked, departure bar | A real trip prepared on board, water under the keel compared with the sounder |
| **2. Routing** | Engine, forecasts on the server, best route and departure | Tests of section 11 pass, times measured on the Pi 5 |
| **3. Start** | Line, countdown, time to burn, 3D view, voice | A start practised on the water with two buoys |
| **4. Race** | Courses, marks and sides, wind variants, planned against sailed | A club race replayed from its recording |

Phase 3 depends on nothing in phase 2 and can come before it.

## 11. Tests

- Open water, steady wind: same time as distance ÷ polar speed, for a reach, a beat and a run.
- An island on the way: the route goes round it, never across.
- A shoal that only opens near high water: departures ruled out at low water, accepted at high water, with the right limit to within a few minutes.
- Foul then fair tide: the departure that waits for the fair tide wins.
- No survey: the leg is *not checked*, never green.
- Harbour without gate hours: the warning is there.
- Start: still boat, boat on the line, boat over it, line square and 10° off, GPS lost during the countdown.
- A calculation running does not delay an alarm.

## 12. To decide

| Question | Proposal |
|---|---|
| Which phase first after the mock-up? | 1, then 3: useful every day, then the start, both without the heavy engine |
| Safety margin under the keel | 0.5 m by default, set per boat |
| Wind limits by default | 20 kn, gusts 28 kn |
| Start: which boats? | Own boat only first; the fleet through AIS is rarely complete |
| Plan the return with the outward trip? | Yes, offered by default for the same day |
| Where does the mock-up live? | In the app itself, behind a setting, so that the 3D scene is the real one |
