# To do

What is done is in the [CHANGELOG](CHANGELOG.md). The work on the voice and the engine side is in the [TODO of ocearo-core](https://github.com/laborima/ocearo-core/blob/main/TODO.md).

## Navigation

- **Passage planning, race planning and race start**: see [the specification](https://github.com/laborima/ocearo-ui/blob/feature/voyage-planning/docs/specs/voyage-planning.md) (branch `feature/voyage-planning`).
- **Anchoring**: show the chain length advised for the depth and the tide.
- **Sails**: recognise the sail and the reef in use from the camera (ocearo-vision).

## Every boat, all waters

Gaps with the goal set in [AGENTS.md](AGENTS.md). Those of the voice and the engine side are in the TODO of ocearo-core.

- **Engine view** (`MotorView.js`): list the engines the server has, whatever their number and their name. Today two at most, and only when called `0`, `1`, `port`, `starboard` or `main`. Same for the battery and the fuel tank shown there, always number 0.

## Signal K data not used yet

Compared with the API of Signal K server 2.38 on 2026-12-29. Each one is shown only when the server or the boat provides it.

With what most boats already have:

- **GPS quality** (`navigation.gnss.*`): satellites and precision (HDOP), with a warning when the position gets worse, above all at anchor.
- **Weather warnings** (`/signalk/v2/api/weather/warnings`): gale warnings in a banner. To check: which weather providers give them, and for which waters.
- **Limits set in Signal K** (`meta.zones`): colour the gauges with the zones of the server, already received but ignored.
- **Notes and regions** (`resources/notes`, `resources/regions`): dangers, anchorages and restricted areas on the chart, with a warning on entering. `getNotes` and `getRegions` exist in `SignalKService.js`, nothing calls them.
- **Wanted arrival time** (`course/targetArrivalTime`): give the time, see the speed to keep, for a tidal gate for example. Goes with passage planning.
- **Rate of turn and trip log** (`navigation.rateOfTurn`, `navigation.trip.log`): curved predicted path in 3D and distance of the day.

With more equipment:

- **Radar** (`/signalk/v2/api/vessels/self/radars`): tracked targets (ARPA) next to the AIS ones first, then the echo around the boat in 3D, range and gain. Needs a supported radar and a provider such as `@marineyachtradar/signalk-plugin` with mayara-server. Measure the cost of the echo on the Raspberry Pi 5 before keeping it.
- **Bluetooth sensors** (`/signalk/v2/api/ble`): list of the sensors heard (temperature, battery, gas) and their state.
- **Solar, chargers and shore power** (`electrical.solar`, `electrical.chargers`, `electrical.shore`): the whole energy balance in the battery view.
- **Switches** (`electrical.switches`): lights and pumps from the screen, with a confirmation for what matters to safety.

## Seen on B&G, Raymarine and Garmin

Compared on 2026-12-29, from their public documentation. Radar and race start are listed above.

Safety:

- **Shallow water ahead**: warn before getting there, from the course, the tide and the draft of My boat. Only where the depths are known, and say so elsewhere.
- **Areas to avoid around vessels**: draw where the collision would happen if the boat steered there, on top of who must give way.
- **Alert ashore**: a message on the telephone when the boat leaves her place, the battery gets low or the bilge pump runs. Needs internet on board; say on the screen when it cannot be sent.
- **AIS safety messages** (types 12 and 14): show those sent by the authorities or other vessels. To check: whether Signal K passes them on.

Sailing:

- **Laylines with the current and the recent wind shifts**: today they ignore both.
- **Wind history**: direction and speed over the last minutes and hours, to tell a passing shift from a lasting one.
- **Autopilot and polar**: offer the pilot the best wind angle of the polar, always with a confirmation. Not with an estimated polar unless the crew agrees.

Comfort:

- **Watch**: read the main figures and acknowledge an alarm from a smartwatch.
- **Webcams**: the two supplied show one place in France. Leave them empty by default, hide the menu entry until one is set, and accept the cameras on board.

## Performance on the Raspberry Pi

- **Moored**: draw the 3D view on demand instead of continuously.
- **Second screen**: KIP on the DSI screen costs the 3D view 6 to 7 fps (11 → 17-18 fps with KIP paused), as both share the GPU. Leads: a KIP dashboard without animated widgets, a single Chromium for both screens, Wayland (labwc) instead of X11.
