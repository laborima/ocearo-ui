## [2.5.0] - 2027-01-02

### Added

- **Open a voyage from Bomea**: "Open in Ocearo" on a voyage of the logbook replays it in the 3D view, from the server's or this display's recording, or else from the track Bomea keeps.

## [2.4.0] - 2027-01-02

### Added

- **My boat**: model, type, dimensions, keel, draft and polar are entered once, for all the screens and the voice of ocearo-core (its next version is needed; otherwise each screen keeps its own). By hand, from Signal K or from the Bomea catalogue (experimental), which is never needed: without an answer, or without this boat in it, everything can be entered by hand. The boat drawn in 3D is a separate choice.
- **Your own polar**: import a polar file (table or Expedition format). A polar calculated by Bomea is marked "estimated".
- **Complete Bomea**: the data it does not have can be given to it, only when the crew asks, after seeing what is sent.
- **AIS vessels once zoomed out**: bigger marks, coloured by right of way, with their names. A tap on one opens her card, as in the boat view.
- **Courses and collisions on the zoomed out map**: where every vessel and our boat will be in the next minutes (6 to 60, by the height of the view) and, for a collision course, the closest point.
- **A page for a second screen** (`/ocearo-ui/panel.html`): a still picture of the boat with the time, position, depth, speed, heading, wind, pressure, battery, tide and alarms. No 3D nor animation: the computer stays free for the main screen. `?lang=fr&theme=auto` sets its language and theme.

### Changed

- **The chart at the scale of the boat**: − and + moved the vessels and the chart closer without their size, and boats looked up to 2.8 times too big for their berths. They now move the view away or closer, up to the globe, and everything stays true. The setting "AIS length scaling" is gone. Far away, AIS vessels are still drawn bigger.
- **Nicer 3D view on a Raspberry Pi**: smooth masts, rigging and hulls, and the sand and light of the seabed, which only the other computers had. Depths written on the chart are easier to read.
- **The forecast bar of a large screen** is smaller and over the tide, out of the way of the boat.
- **The zoomed out view only shows what was chosen**: the forecast wind follows the wind layer of the boat view, the rain and the recorded voyages are off until asked for, and the AIS vessels follow the AIS layer.
- **Distant AIS vessels are drawn bigger** in the boat view, to be seen and tapped.
- **No boat by default**: every boat got the polar of a Dufour 310 and a draft of 2 m. Until yours is entered, laylines and performance are hidden, and the danger zones too when Signal K does not give the draft. A reminder says so. The Dufour 310 can be chosen in My boat; its lifting keel draws 2.10 m, not 1.90 m.

### Fixed

- **The 3D view that stayed empty** now and then on a Raspberry Pi, most often as its browser opened, comes by itself.
- **Bomea that does not answer** no longer leaves the settings waiting.

## [2.3.1] - 2026-12-29

### Fixed

- **A network cut while the display loads** no longer leaves the 3D view, a page or a boat model missing: what was lost is downloaded again once the network is back, without reloading.

## [2.3.0] - 2026-12-29

### Added

- **Less text over the 3D view**, when wanted: full (as before), essential (no sail draft, tiller angle nor times ahead, the best course written once) or minimal (lines and main values, no advice nor names). In the layers menu and in the settings. Alarms, right of way and avoidance are written at every level.
- **The display says when it cannot sound the alarms**: "Touch the screen to hear the alarms", as soon as it opens instead of at the first alarm. A screen started with the sound allowed (kiosk) no longer needs a touch after a restart.
- **Display trials in a real browser** (`npm run test:display`): AIS vessels without a name or minutes late, every page in French and German with incomplete data; crews from La Rochelle, the United States, Canada, the Baltic and Fiji, each with its boat (Bomea included), tide, units and screen; three screens on one boat. They and the alarm trials must pass before a release is published.
- **Alarm trials in a real browser** (`npm run test:alarms`): person overboard, collision, dragging anchor, distress beacon, server and position lost.

### Changed

- **One collision calculation for the display and the voice** of ocearo-core: they give the same closest point and the same right of way.
- **Lighter 3D view of our own boat**: the fixed parts of the boat, the compass and the trim marks are drawn together, with the same look. A detailed boat imported from Bomea gains the most.
- **Lighter 3D view with many AIS vessels**: distant ones are drawn with a simpler model that looks the same from there.
- **New name in the App Store**: "Ocearo – 3D sailing display".

### Security

- **The weather page (Windy) no longer gets the exact position** of the boat, only the area, within some 5 km.
- **Buoys and beacons**: the backup server is the one of OpenStreetMap France, instead of a Russian one.

### Fixed

- **AIS vessels without a name** are shown by their MMSI instead of "unknown".
- **An AIS vessel heard again after ten minutes of silence** keeps her name, type and size: she came back as "unknown", with the default 3D model.
- **AIS vessels no longer cross the screen at full speed** to catch up when their positions come minutes apart, as from an internet feed, nor go back and forth between two AIS sources.
- **The 3D view no longer empties** while one of its elements (label, vessel, ghost boat) is loading.
- **Tide in feet** for those who read their depths in feet or fathoms: it stayed in metres.
- **Lateral buoys of the Americas, Japan, South Korea and the Philippines** (IALA region B) are green to port and red to starboard when only their AIS signal, or a chart without their colours, describes them: they had the colours of Europe.
- **Hull of the Bomea boats**: it takes the colour chosen in the settings, and turns orange while you must give way. Deck, stripes and bottom keep their own colours.
- **A Bomea boat whose 3D model is neither kept in the browser nor reachable** is replaced by the default boat: there was no boat at all.
- **Error messages of ocearo-core** are translated.
- **Autopilot modes of Signal K v2**: "windApparent" is translated, with its icon and the wind angle.
- **Boats that only know their magnetic course** had no collision alert on the display.
- **On a touchscreen, the first touch now turns the sound on**: it took two.
- **Tidal coefficient** of signalk-tides with tide tables is shown.
- **Ten languages were partly in English** (guide, vessel panel, destination): they are complete.
- **"Debug mode" is now called "Demo mode"** in the settings: it fills the screens with example values.
- **Autopilot without a Signal K v2 provider**: its target could be a few seconds old.

## [2.2.3] - 2026-12-28

### Added

- **Alarms are acknowledged once for the whole boat**, from the display: each alarm has its button, and the other screens and ocearo-core follow. Needs a Signal K server with the notifications API; with an older one, the sound is silenced on the display, as before.
- **Voyages recorded by the server** are listed in the logbook, replayed and drawn on the globe, the same on every screen, with those only this display has. With `@signalk/tracks-plugin`; wind and depth during the replay with a history plugin.
- **Whole swing track at anchor**, through the restarts of the server, with `@signalk/tracks-plugin`.
- **Speed, wind and depth curves already filled** when the display opens, with a history plugin.

These plugins are optional: without them, or with an older server, everything works as before.

### Changed

- **Without internet**, the weather page and the other pages from the internet say so and open by themselves once the network is back, instead of the error page of the browser.
- **Alarm messages** are shown in full.

### Security

- **Libraries** at their latest versions, with no known vulnerability.

### Fixed

- **Alarms during the replay of a voyage** are shown and heard; a person overboard, a distress beacon or an emergency ends the replay. The collision watch is paused meanwhile, and the replay bar says so.
- **The display sounds the alarms that ocearo-core does not say**: voice set not to speak them, voice out of order, or a watch that no longer works. Needs ocearo-core 1.4.2; with an older one, as before.
- **A stopped vessel that sends no course** is taken into account for the collision alert and for the course to steer.
- **A failure of the 3D view or of an app** no longer takes the whole display down: the alarms go on and the view is tried again by itself.
- **The server or the GPS position lost** is shown, with a sound, after ten seconds. Alongside, the lost server is shown without a sound.
- **The anchor circle followed the boat** when the server had no anchor. It now stays where the anchor button was pressed, in grey, and the display says that no drag alarm is watching.
- **Person overboard**: the time and the drift are right when the clock of the server is wrong, and the alarm stays on screen if the server restarts.
- **Alarms that are over** no longer stay on screen after a restart of Signal K.
- **A collision alarm once silenced** no longer sounds again each time the risk comes and goes.
- **No position, wind or depth** when the display was opened while Signal K was starting: they now come as soon as it answers.
- **Autopilot**: the present heading can no longer be sent as a wind angle, and with two pilots the one shown is the one commanded.
- **True wind and current arrows** are placed from the heading of the boat; the current pointed the wrong way in the harbour view.
- **La Rochelle tide tables**: the tide no longer freezes overnight, and none is invented when a height is missing.
- **Forecasts** are refreshed at anchor too, and one that is out of date is no longer shown as the present weather. The weather widget shows the next three days, in the chosen units.
- **Weather** comes back by itself after a network failure.
- **Harbour view**: right advice when backing into a berth.
- **Battery gauge at the top** showed a charged battery as empty; a missing sensor is no longer shown as zero.
- **Second engine** no longer shows the temperatures of the first one.
- **Logbook**: an entry edited replaces the original (needs ocearo-core 1.4.2), and one written without a GPS position no longer gets that of La Rochelle.
- **Refuelling form** no longer cleared while typing with the engine running.
- **Heel and trim**, shapes of the preferred-channel marks, low fuel rates, battery charge graph and the wind override of the debug view.

## [2.2.2] - 2026-12-27

### Fixed

- **The 3D view stayed on "Loading 3D View..."** when the display opened with the settings beside it, as it does on the way back from Bomea. The settings page refreshed itself without end, which also kept the processor busy for nothing.
- **"Open the logbook"** opens the boat's logbook on bomea.app, where the owner is signed in, straight from the tap: Safari no longer blocks it.
- **"Use my boat's 3D model"** downloads the model from bomea.app too, also when Ocearo is served over HTTPS.
- **Back from Bomea's approval page**, the display shows the Bomea settings, on a phone too. A sign-in that failed is said, instead of nothing.
- **A boat no longer in the owner's account** is forgotten, instead of leading to a page that does not exist.

### Changed

- **Bomea opens in Ocearo's language**, in English for the languages it does not have. Errors with Bomea are translated.

## [2.2.1] - 2026-12-27

Fixes and improvements from the code review by Carlos Fernández Arco (Tunatunes).

### Added

- **Distress beacons raise the alarm.** A SART, MOB or EPIRB beacon received by AIS shows a banner in every view, a marker of its own on the water and a sound, with distance, bearing and the age of its position. A beacon under test is shown, without the alarm.
- **Alarm sound on the display itself.** A person overboard and a distress beacon always sound; the alarms of the boat and a collision risk where we must keep clear do so when ocearo-core is not there to speak. Can be silenced, and switched off in the settings. Browsers let a page sound only after a first tap: the banner says so.
- **Keep the screen on**, in the settings, off by default. Browsers allow it over HTTPS only.
- **Correct where the anchor is**, from the rode out, the depth and the bearing (the boat's heading, or by hand): the new place is drawn before anything changes, and the move can be undone. Needs ocearo-core 1.4.1; not offered with an older one.
- **Rule 19** in reduced visibility, when the server publishes it.
- **"Unknown" vessels**: without a clear type or status, a vessel is no longer taken for a motor boat.
- **A layout of its own for phones**: the 3D view takes the whole screen, under the notch too. Speed, heading and wind in the corner; depth, tide and forecast folded in chips, opened with a tap; the vessel to keep clear of in one banner, with its sound button; buttons in a column on the right, or in a bar at the bottom when upright. On an iPhone, where Safari has no full screen, the button says how to get it from the home screen. Tablets and computers keep theirs.

### Changed

- **The Signal K password is no longer stored.** Sign in from the settings: only the token answered by the server is kept, and only that server gets it. A password saved by an older version is exchanged for a token at the first start, then erased.
- **Person overboard**: the drift is added up over time from the current and wind measured since the fall, instead of the present ones applied to the whole time.

### Fixed

- **The globe did not show on some phones**: it was computed with the low precision their graphics chip applies, too coarse for distances in metres from the centre of the Earth.
- **The globe downloads far less**, on phones above all (10 MB to 0.2 MB to go up to the Earth): the coarse Earth is ready before the first zoom out, the map no longer waits for its relief, and what is not seen is not asked for.
- **True wind frozen when the wind instrument stops**, when it is computed here: it now goes away with the apparent wind.
- **Depth and wind missing next to a GPS** when the clock of the server is late (a Pi without RTC): the satellite time of the GPS made every other instrument look out of date. A clock running ahead no longer hides the GPS either.
- **AIS targets after a reload** keep the age of their last position: the ones heard long ago no longer show as fresh, and a name received since does not keep them on screen. The call sign shows whatever its form.
- **Rules of the road**: a vessel at anchor, moored or aground is no longer said to have to keep clear of us, and a distress beacon (SART, MOB, EPIRB) gets no right of way. The same categories as ocearo-core.
- **Autopilot**: a server that does not answer, or refuses the access, is no longer shown as "no provider installed".
- **The tide tables of La Rochelle** are used within 50 km of it only.
- **Bomea without a boat.** Signed in to Bomea with no boat there yet, the settings showed an empty list and greyed buttons. They now offer "Add my boat", which opens Bomea's form with the model of the 3D view filled in; back in Ocearo, the boat is linked by itself.

## [2.2.0] - 2026-12-22

Zoom out of the boat and the sea becomes the Earth: chart of the region, then a globe to turn. A faster sea, values easier to read over the 3D view, and every library up to date.

### Added

- **Globe.** Zooming out of the boat view (wheel, pinch, or the globe button) goes on past the horizon: the 3D chart melts into the regional chart (OpenStreetMap over EMODnet's relief), then into the Earth seen from space (NASA Blue Marble), with day and night where they really are, the boat, the other vessels and the route. Drag to turn it, zoom in anywhere, and the boat button flies back on board. The Earth itself is in the app and shows offline; the finer levels need a connection. In the boat view only, not in the anchor and harbour views.
- **Weather and voyages on the globe.** The forecast wind runs over the maps in threads, the rain shows in cells, over some two thousand kilometres around the boat and up to 47 hours ahead with the forecast slider; the voyages recorded on the display are drawn as tracks. A switch for each.
- **Names and speeds on the nearest vessels**, and distant ones drawn large enough to be seen.
- **Bomea boat models** from the catalogue, and the logbook of your own boat kept in sync, once signed in to Bomea.

### Changed

- **Polar around the boat.** How far each course takes you in 5, 10, 15 and 20 minutes, all the way round, coloured from the slowest (red) to the fastest (green) and hatched into the wind. It keeps a readable size near the boat and joins the chart's scale once zoomed out. It is laid on the water: the boat sails into it, and stopped, nothing moves.
- **Best course** on the polar: the heading that closes the fastest on the waypoint or, without one, the best upwind or downwind angle, with the turn to make.
- **Laylines** are drawn above the water, with the two routes to the waypoint, the turn, its distance and time. Without a waypoint they show the best heading of each tack.
- **The wind around the sails.** With the wind layer on, threads of air follow both faces of the sails: hurried to leeward (green), slowed to windward (amber), then the slow, stirred air left behind. Worked out from the sails as drawn and the apparent wind, so it changes with the trim, the reefs and the point of sail; computed, not measured. The calm on the water behind the boat now lies down the apparent wind.
- **The sails follow the forecast.** Moving the forecast slider trims, reefs and changes the sails, and bends the air around them, for the wind of that hour, on the present heading and speed; the bar names the sails and the apparent wind expected. Back on "now", the measured wind.
- **The wind on the sea as cat's-paws**: patches of ruffled water running down the wind, in place of a net of lines. The threads stay in the sky, and come back over the chart, far apart, once zoomed out.
- **Setting a destination on a server that stores no waypoints** (resources provider off) failed with a 404: the position itself is now the destination, and it can be cleared without a course provider.
- **No more orange ring under the boat** in the depth view: it marked the bottom of the chart where the sounder disagrees and, cut by the relief, looked like a loading spinner. The label still gives both depths.
- **The wind stays visible when zooming out**, stronger with the height, up to the forecast on the map. When the forecast service does not answer, the wind measured on board is drawn, and said to be.
- **The wind is a moving mass of air**: fine threads one above the other, gusts travelling through them, a calm behind the sails, in place of stiff streaks and large arrows (kept when seen from higher up). The current is drawn the same way, on the water, with a few arrows.
- **Nothing covers anything else on the 3D view.** The give-way banner, the forecast slider, the advice, the vessel cards, the legend, the values and the gauges share one layout, from a phone to a wide screen, and the names on the water keep clear of one another.
- **Dashboard radar**: the range follows the traffic, names only where there is room, and a list of the vessels to watch first with distance, CPA and TCPA.
- **Engine**: only the sensors that answer, the silent ones named together. **Battery**: large state of charge, time left when it is known, and the last minute of voltage, current and power. **Logbook**: the note on its own lines under each entry, no empty column. **Autopilot**: no buttons when no provider can take the commands. Settings take less room.
- **Seabed in detail**: isobaths every metre down to 20 m, few and discreet soundings (the shallow ones stand out), smoother slopes, sand and light on the bottom.
- **Seabed**: a colour step at each isobath, stronger relief shading, and water in place of a void while the soundings load.
- **Plain words** for the battery, engine, logbook and widget labels (French and English); the autopilot's modes and states are translated.
- **Depth and tide gauges** on phones and in split view: readable, and clear of the compass; near high and low water, their figures no longer print over one another.
- **Battery: the estimated shares are gone.** The autopilot's and the electronics' shares of the consumption were not measured, only the current times a fixed factor. Voltage, current and power stay.
- **Faster sea.** The waves read their noise from a texture instead of computing it for every pixel, and the wake is only computed where it is.
- **Values readable over the 3D view.** A light shade of the theme's background behind the left column and the tide card, brighter labels in the dark theme, dark ones by day over the sea too.
- **Quieter 3D chart**: the grid fades with the distance instead of piling up in bright lines at the horizon, and so do the far soundings.
- **Fixed: tide shown as falling while it rises** (and the reverse) with the tide tables of the app. Their height now follows the curve: it was up to 19 % of the range ahead of it, which overstated the rise and the charted depths.
- **Forecasts kept offline start at the present hour.** A copy downloaded in the morning was drawn in the evening as if it had just begun: the hours gone by are now left out, for the wind, the currents and the globe.
- **Fixed: the seabed moved with the boat** and jumped at each new tile; it now stays on the ground.
- **Fixed: switches without a knob and white separators**, from colour classes that did not exist.
- Libraries up to date (Next.js 16.5, React 19.3, three.js 0.188, i18next 27, Recharts 3.11…), checked with Signal K server 2.38.

## [2.1.4] - 2026-11-15

Fixes from a full test on board, on a Raspberry Pi 5 with Signal K server 2.37 and Chromium 156: every screen and every button. A faster 3D view on the Pi, no more translation offer on kiosks, and fewer errors in the browser console.

### Fixed

- **Faster 3D view on the Raspberry Pi.** The labels drawn over the 3D scene (vessel names, wind and current speeds, the polar's rings) each forced the browser to lay the page out again several times a second to stay clear of the HUD: they are now measured together, and only changed when they must. About one frame a second more with an app beside the boat.
- **No more "Translate this page?"** on a kiosk or a phone: the page now says the language it is shown in (it claimed English whatever the language chosen), and the app, translated by itself, asks browsers not to translate it.
- **Signal K charts no longer asked beyond their deepest zoom.** A chart from the server (an MBTiles file often stops at zoom 16) was asked down to zoom 18, and every tile came back as an error: the 3D chart now stops at the chart's own deepest level and enlarges it.
- **The APPS menu closes** when another view is chosen from the bottom bar (it stayed open over the dashboard and the help).
- **No course calculations asked without a destination**: the dashboard asked them every few seconds and got an error back each time.

### Changed

- The offline download text says the current forecast is kept too, with the bathymetry and the wind.

## [2.1.3] - 2026-10-18

The 3D view becomes a base and layers: the sea, a grid or the 3D chart, with AIS, wind, currents, laylines, the polar and buoys on top. Currents arrive, the wind and the currents read like a chart plotter's tidal streams, the seabed is finer all over the world and NOAA's charts show in US waters. Full speed again on the Raspberry Pi, sharper on phones.

### Added

- **Currents layer.** The water column of the 3D chart, from the surface down to the seabed, coloured by the current (Grid Viewer's thermal colour map): the deeper the water and the stronger the stream, the denser the colour; slack water and shallows stay light over the relief. Arrows drawn the way chart plotters draw tidal streams give the direction: as long as the stream is strong, the speed written on them, a red border when it builds over the next hour and a blue one when it eases, "Slack" when it stops; they keep the same size on screen near and far, spread evenly from the cockpit to the horizon. Forecast from the Open-Meteo marine API (Mercator Ocean's SMOC, 1/12°, tides included), 48 hours on the forecast bar; the colour scale spans the strongest current of the two days around. Offline, the current the instruments measure.
- **Currents over every base**: the arrows alone over the sea and the grid; the 3D chart also colours the water column.
- **NOAA nautical charts in US waters.** Where the Signal K server has no chart, the 3D chart lays NOAA's official chart (drawn from its electronic charts by the NOAA Chart Display Service, public domain) over OpenStreetMap: depths, buoys, lights, bridge clearances, anchorages. Drawn more opaque than OpenStreetMap over the seabed (a real chart, like one from the Signal K server). Its tiles can be downloaded ahead with the area, in the settings.
- **Finer seabed all over the world.** Outside the SHOM surveys, the 3D chart takes the best open grid for the area: EMODnet Bathymetry in Europe (~115 m) and NOAA NCEI's DEM mosaic elsewhere (coastal surveys down to a few metres along the US coasts, ETOPO 2022 at ~450 m everywhere else), instead of the ~1.8 km global relief. Kept for offline use and downloaded with the area in the settings.
- **One card per corner, changed with a tap** (full screen): depth, wind, speed and tide in turn; depth on the left and tide on the right by default, the choice kept. Every card records its last 10 minutes from the start, so the curve is full when tapped to. A new speed card: SOG, STW and the best of the last 10 minutes with their curve.
- **VIEW button**: the boat full screen, or the boat beside the app (a phone shows one or the other); settings come first in the APPS menu, and an app opens beside the boat.
- **Speed at the boat over the next two days** on the forecast bar, for the wind and the current: the turn of the tide or the arrival of a front at a glance, the value at the chosen hour beside it.

### Changed

- **Website at [ocearo.leslaborie.org](https://ocearo.leslaborie.org)** (the old address redirects), with an About section, a contact address and an llms.txt.
- **Wind layer as a volume of air.** The air above the water coloured by the wind, more with the depth of air towards the horizon, gusty wisps drifting with it, arrows just above the waves in the same chart plotter style (speed in knots, building or easing), and 150 streaks instead of 1 100. The flat sheet stays available (`windStyle: 'sheet'`), and Windy's colours can give way to a Grid Viewer colour map (`windColorMap`).
- **Three bases and layers in the 3D view.** One button cycles the base: the sea, the plain grid, or the 3D chart (seabed relief with the chart over it); the flat chart and the meteo map are gone (a saved meteo view opens as the 3D chart with the wind). A layers button adds, on any base: other vessels (AIS), wind (Windy-style; streaks only over the sea), laylines, polar, buoys and beacons.
- **Phones and split view: the vertical depth and tide gauges again**; the depth, wind and tide cards are for full screen when there is room.
- **Phone on its side: the depth and tide gauges side by side at the bottom right**, clear of the speed, heading and wind values down the left edge.
- **Opaque menus** (APPS, layers): they read on a phone and on a Pi.
- **Windsurf and wing foil let out their rig for the wind**, like the racer's boom, the hands staying on the wishbone or the handles.
- **Sharper 3D on phones**: up to 2.5 pixels per CSS pixel instead of 1.5.
- **Boats: the Racer 10.8 first, "Default" renamed "Sailboat".** The old low-poly sailboat is gone; a boat saved as "Default" becomes "Sailboat", the Optimist goes back to the Racer.
- **Windsurf and Wing foil boats: the author riding them.** The Optimist and the old static windsurf are replaced by two animated models with their rider (the author's 3D avatar): a JP Magic Ride 119 with a Duotone E_Pace 6.2, and a wing foil board on its foil with a 5 m² wing. The rider moves to the windward rail on the other tack, rides faster with the speed, and the foil board lifts off from about 7 knots. Drawn 2.2 times larger than life so they read in the compass ring; under 1 MB each (Draco). A boat set to Optimist goes back to the default one.

### Fixed

- **Bottom bar on a phone on its side and on a 1024 px tablet**: the water temperature ran over the buttons in the middle.
- **Course advice banner over the depth and tide cards** on a narrow full screen: it now stays between them.
- **Wind and current arrows over the HUD**: no arrow is drawn under the values, the bars or the cards; the forecast bar sits beside the values on a phone held upright.
- **3D view at 0.5 fps on the Raspberry Pi**: every line recompiled its shader on each render. The Pi is now told by its GPU (its reduced user agent says x86), draws at 75 % resolution and without the HUD's backdrop blur.
- **Logbook kept the Pi's browser at 100 % CPU**: the table re-rendered on every Signal K delta; live values are now read when an entry is written.
- **Phone on its side: nothing on top of anything.** The forecast bar shrinks to the slider and the curves and becomes nearly opaque (vessel names and arrow speeds showed through), the speed and the values on the left get smaller so the last one is no longer cut by the bottom bar, and the speeds on the wind and current arrows hide under the HUD like the vessel names.
- **Layers menu on phones.** It ran off the right edge of a phone held upright, was cut at the bottom on a phone on its side, and opened under the HUD values, the give-way banner and the vessel card: it now opens leftwards upright, in two columns on its side, over the HUD.
- **Fuzzy text over the 3D chart.** The HUD's secondary text was translucent black, a dull blue-grey over the water, with a wide blurred halo: now opaque greys and a tight outline.
- **True wind from the apparent wind** when the boat publishes none (many instruments, and the Signal K demo server): the polar, the sail plan and the laylines took 0 kn from dead ahead.
- **Demo mode no longer rewrites the server's data**: the sample values only fill in what the server does not send (the wind angle spun every 5 s over the demo server's own wind).
- **Blurry 3D on phones in automatic quality.** Phone GPUs (Mali, Adreno, PowerVR) were taken for a Raspberry Pi: 75 % resolution, no anti-aliasing, 30 fps. The reduced profile is now for the Pi's own GPU and software rendering only.
- **Depth view busy rebuilding the seabed.** Without tide data the sounder sets the water level, and each reading near a 0.5 m step rebuilt the whole seabed mesh; a new level is now used once it has held 20 s.

## [2.1.2] - 2026-10-11

Fixes from a day on board: the boat buried in the seabed, laylines gone after a server update, alarms in the marina, and new controls in the 3D view. Works with ocearo-core's automatic mode (start moored, switch to sailing or motoring once the boat moves).

### Added

- **Set the destination by tapping the sea.** The pin button under the zoom turns on the picking mode; a tap on the water creates a Signal K waypoint there and makes it the active destination, so the route ribbon and the laylines follow. A drag still turns the view, and a double tap no longer creates two waypoints.
- **Clear the destination.** A bin button shows while a destination is active: it stops the navigation, and deletes the waypoint when it was placed from the 3D view (waypoints from Freeboard or a route are kept).
- **Recenter on the boat.** A crosshair button appears as soon as the camera has been turned, panned or zoomed, and brings the view back behind the boat (navigation, anchor and docking views). Tapping a boat does not show it.
- **Scene zoom under the battery gauge.** − brings AIS targets, buoys and the seabed closer, + spreads them out and deepens the seabed; the boat and the AIS models keep their size. Double-click the value to go back to 1:1. Remembered across restarts.
- **Wind speed labels** in knots, with an arrow, on the meteo view.

### Changed

- **The mode follows ocearo-core.** At startup the boat is moored (anchored when the anchor was down) and the view switches to navigation by itself once the boat moves; the anchor button still never ends on its own. Moored at startup keeps the 3D view: the docking assistant opens only with the P button. Pressing the navigation button while moored means "under way" at once.
- **No COLREG advice alongside or at anchor** (give-way banner, avoidance course), where boats passing close by are normal.
- **Seabed and seamarks at true scale against the boat.** The seabed was drawn nine times deeper (3 m of water looked like 27 m under an 11 m mast) and buoys up to eight times larger in the distance.
- **Wind streaks redrawn**: wider streamlines that bend with the flow and fade to their tail, coloured by wind speed (darker by day, lighter at night) instead of thin white strokes.

### Fixed

- **The boat no longer sinks into the seabed in a marina.** The coarse global relief (about 150 m per pixel) made land of the marina basin and raised it over the hull; the ground at the boat is now lowered to the depth the sounder measures. The SHOM surveys are also requested again every minute until ocearo-core has them, instead of only when the view opens.
- **Laylines, route ribbon and waypoint distance came back.** course-provider 1.5 publishes the course under `navigation.course.calcValues`, no longer under `navigation.courseGreatCircle`; both are read now (laylines, route ribbon, HUD, course widget, VMC).
- **Laylines with a failed anemometer.** When the measured true wind is zero or missing, the laylines use the forecast wind at the boat and say so ("forecast wind") instead of disappearing.
- **Forecasts when Open-Meteo is overloaded.** An error answer (503) now falls back to the last forecast kept offline, as a network failure did; the laylines' forecast wind then falls back on the Signal K weather observation.
- **Depth under the boat** also uses `environment.depth.belowTransducer` (with the transducer offset when known), for boats without a keel or surface depth.

## [2.1.1] - 2026-10-09

### Fixed

- **A sensor that stops sending no longer leaves its last value on screen** ([#14](https://github.com/laborima/ocearo-ui/issues/14)). Position, speeds, heading, attitude, wind, depth, rudder, engine revolutions and performance values are cleared (shown as `--`) after 30 seconds without an update, and at once when the connection to Signal K is lost. Old values the server replays on connect, from sources that have since gone quiet, are no longer shown as live. Values sent once or on change only (boat design, notifications, anchor, route, tanks, batteries, tides) are kept. Sample data (debug mode) and voyage replay are not affected.

## [2.1.0] - 2026-10-06

The real night sky, buoys and beacons in 3D (OpenSeaMap and AIS), a motion sensor for the sea, an interactive guide, and phones where nothing overlaps. Nothing to change in the settings; the new buoys and beacons can be turned off there.

### Changed

- **Phones and split view: nothing overlaps any more.** The depth and tide gauges become two compact cards (value, trend or direction, the last 10 minutes or the day's curve) side by side at the bottom, under the course advice, in one column that cannot overlap itself; on its side the phone keeps it on the right, clear of the HUD values. Cards over the 3D scene are now opaque, the dark theme included.
- **Tapping a vessel** (an AIS target or our boat) opens a new card: name and type, what the rules of the road expect in the colour of the scene, distance, CPA, TCPA and speed in large type, then the details, all translated. It sits in the bottom column on phones and top right on tablets, instead of over the speed. It is live (our boat's used to freeze at the tap) and a small or distant vessel is easier to tap.
- Vessel name tags in the scene show just the name and hide while they would sit on the HUD; the suggested-course label in the scene, a repeat of the advice panel, is gone.

### Added

- **The real night sky**: the 57 navigational stars and Polaris, Venus, Mars, Jupiter, Saturn and the Moon with its phase, drawn where they really are from the boat's position and the GPS time (within a few arc minutes of an ephemeris), in the dark and night themes once the sun is down. The brightest stars and the planets are named ([#13](https://github.com/laborima/ocearo-ui/issues/13)).
- **Buoys and beacons in 3D**: cardinal, lateral, isolated danger, safe water and special marks within 3 NM from OpenSeaMap (through the Overpass API), with their shape, colours and topmark, and their light flashing its real rhythm from dusk to dawn (Fl, Q, VQ, Iso, Oc, Q(6)+LFl…). Downloaded once and kept for offline use, also by the offline download; two new settings turn the layer or the download off.
- **AIS aids to navigation**: the buoys and beacons that transmit on AIS are drawn from their AIS type, even without the OpenSeaMap download (virtual ones as a translucent ghost labelled V-AIS), merged with the OpenSeaMap mark at the same place, and shown on the AIS radar as diamonds.
- **Motion sensor** (for instance [ocean-imu](https://github.com/bareboat-necessities/ocean-imu) on the Bareboat Necessities image): the boat heaves with `environment.heave` or `navigation.heave.heave`, its roll and pitch are smoothed, and the sea takes its height and wavelength from the measured heave range and frequency ([#13](https://github.com/laborima/ocearo-ui/issues/13)).
- **An interactive Ocearo guide** opens the Help view: first steps, then each screen (3D view, route and performance, traffic and rules of the road, anchor watch, harbour, bathymetry, weather, man overboard, dashboard, logbook) as a screenshot with numbered spots; tap one to read what it shows. The 3D legend closes the guide. English and French (other languages show the English text for now).
- **Up-to-date Signal K documentation**: the Signal K Specification 1.8.4 and the Signal K Server 2.33 user guide replace the 2020 specification PDF. They are HTML pages now, readable on phones (which do not show a PDF inside a page) and following the light or dark setting. `node scripts/build-signalk-docs.mjs` rebuilds them from the latest releases. Links between chapters stay inside the page. The 25 MB OpenCPN 4.8.6 PDF is replaced by a link to the online OpenCPN user manual, always current.

### Fixed

- **Phones in full screen** showed the large tide and depth panels, which covered the HUD values in landscape. Phones (either way round) now keep the compact depth and tide gauges, side by side at the bottom right when the phone is on its side; the detailed panels stay on tablets and computers. The tide gauge also shows the estimated tide when no tide station is configured, like the panel did.
- **Bottom bar on phones and small tablets**: the temperature overlapped the buttons. Below 1024 px the chart, weather, dashboard and help shortcuts fold into the apps menu (they were already listed there), leaving room for the readings.
- **Tide rising or falling** was shown as falling whenever the tide times were unknown (the curve was rising); the direction now comes from the curve. The tide panel and gauge agree.
- **Phones**: the "You must give way" banner covered the speed; it now sits on the right.
- **The vessel card reopened by itself** after being closed, at the next AIS update.
- AIS names sent as Signal K values (`{ value, meta }`, as some servers and plugins do) crashed the 3D view.
- The bottom bar showed "N/A" for temperature and pressure when the server has neither; the chip is hidden instead.
- The 3D legend's close button was announced to screen readers as "Orange vessel: close, no risk of collision".
- **Signal K address typed without `https://`** (e.g. `demo.signalk.org`) failed silently from the online demo, which then showed only its sample values: no depth, no AIS. The address now gets a scheme, `ws://` / `wss://` are accepted, and `http://` is upgraded on a page served over https, since the browser blocks insecure connections there.
- An AIS aid to navigation filed as a vessel by a gateway could be drawn as a boat.
- A 10 Hz motion sensor re-rendered the whole 3D boat ten times a second: the attitude is now read without re-rendering (less script time per second than 2.0.2 with all the new layers on).
- **The tide curve stayed flat** until mid-morning when the next high water was late in the evening.

## [2.0.2] - 2026-10-05

A lighter install on the boat's server. Nothing to change in the settings.

### Fixed

- **Installing Ocearo on a Signal K server downloaded the whole build toolchain** (Next.js, React, three.js and their dependencies, hundreds of megabytes on a Raspberry Pi) although the published package is already built. They are now development dependencies only.

## [2.0.1] - 2026-10-05

Fixes found since 2.0.0 on phones, in the translations and in the boat-system pages, and the new Ocearo identity. Nothing to change in the settings.

### Added

- **A new logo**: the O of Ocearo is the compass of the 3D view, tilted in perspective with the own boat under sail at its centre (flat at favicon sizes), and the A is a bow splitting the horizon. Vector masters in `docs/logo/`; favicons, app icons and the Signal K app icon regenerated from it.
- **A website** at [laborima.github.io/ocearo-ui](https://laborima.github.io/ocearo-ui/), in English and French: features, screenshots, the video tour ([English](https://youtu.be/ZDUoifu3cdI), [French](https://youtu.be/gu08pE906Ms)), the live demo (now at [/demo/](https://laborima.github.io/ocearo-ui/demo/)) and the brand guidelines.

### Fixed

- **Tank volumes were 1000 times too small**: Signal K capacities are in m³, shown as litres (“0/0.06L”, total capacity 0 L on the engine page). Tanks with a level but no capacity are now shown, and the black water tank is listed.
- The fuel estimate from the refill log subtracted the fuel used twice when a tank gauge was present.
- Logbook: the position of entries written from the app showed “n/a”.
- **Phones**: the app menu showed icons without labels, the bottom bar scrolled sideways (MOB cut off), depth and tide panels overlapped, tab bars dragged the whole page sideways, and the split view was unusable; all fixed, and a split layout falls back to the boat view below 768 px.
- **iPhone home-screen app**: the toolbar ran under the notch and the bottom bar under the home indicator (safe-area insets now applied), the manifest forced landscape, and older iOS opened it with the Safari bars.
- Battery endurance was computed from the current alone (1421.9 h at 6.4 A); it now uses the energy left over the power drawn.
- **Translations**: 285 texts were missing in every language but English and French (rules of the road, man overboard, HUD, legend, bathymetry, offline data, maintenance, parking, replay…) and showed in English; Danish, German, Greek, Spanish, Finnish, Italian, Dutch, Polish, Portuguese and Swedish are now complete, with the seamanship terms of each language.

## [2.0.0] - 2026-10-05

Ocearo 2: a new 3D view built around what a sailor needs to see — a realistic sea, the seabed, the traffic and the rules of the road — on a calmer, FSD-style interface. Settings from 0.1.x are kept (the old RM 1080 boat choice moves to the Racer 10.8). For the logbook, anchor watch and SHOM bathymetry, update **ocearo-core to 1.2.0**: its anchor API was unreachable on current Signal K servers.


### Added

- **A realistic sea for the water mode**, generated from the true wind: a coastal wind sea and a swell (Gerstner wave spectrum on the GPU, short waves in the normals), the sky's reflection and the sun where it really is (from the position and the GPS clock), light through the crests, whitecaps from about 7 knots, and the boat's own wake following the track actually sailed (Kelvin arms, bow wave). The hull is seen through the water below the waterline.
- **A dark theme in the spirit of Tesla's FSD display** — blue-tinted charcoal instead of black, a lit ground around the boat, light-grey vessels, luminous cyan accents and labels bright enough to read — and a **readable night theme**: still red-only for night vision, but on a warm dark ground with a clear brightness hierarchy and dark text on red buttons.
- **A clean gradient sky** with the real sun for every ocean mode, replacing the cartoon clouds of the chart, bathymetry and weather modes.
- **Bathymetry as a survey grid**: relief exaggerated, a ground-anchored 50 m / 250 m grid, isobaths, soundings at the current tide (one draw call for all labels), a sounder line from the keel, water too shallow for the draft hatched orange, drying banks green and land sand. Uses the **SHOM 5–20 m surveys served by ocearo-core** (chart datum, tide added) where available, the global Terrarium relief elsewhere.
- **Offline data**: chart tiles, bathymetry and wind forecasts kept in the browser as they are used, an area download in *Settings → Offline data*, and the list of SHOM surveys on the boat's server with their download progress.
- **Voyage replay** from the logbook, a **Windy-style wind forecast** layer, the **seabed in 3D**, a **man-overboard** marker with drift prediction, **polar isochrones**, a **3D view legend**, clear **COLREG colours** (red: our move, violet: theirs, orange: close) with a give-way banner and curved manoeuvre arrows.
- **Procedural boats**: a 10.8 m racer (default) with sails drawn to trim (draft stripes, telltales, sheets to the cars, reefs, asymmetric spinnaker), a 14 m catamaran, and an AIS fleet drawn by ship type and length, dead-reckoned between reports.

### Fixed

- **OpenStreetMap tiles were blocked when the app was served by Signal K.** The server sends `Referrer-Policy: no-referrer`; OSM answers requests without a referrer with an "access blocked" image (status 200), which was then cached as a tile. Tile requests now send the display's origin, as the OSM tile policy asks, and the old cache is purged.
- Isochrone labels overlapped and grew near the camera: they are now screen-sized and hidden when they would overlap.
- The sounder line in the bathymetry mode read a path that was never subscribed.
- The performance wake kept grey patches for minutes where the polar ratio had been momentarily unknown.
- Engine tiles: long labels ran over their value, which wrapped and was clipped.
- **A new display connected to `localhost:3000` instead of its Signal K server.** Until an address was entered in the settings, a tablet or phone opening the app from the boat's server showed no data at all. The app now connects to the server it is served from, and an address without a port uses the scheme's default (80 / 443) rather than 3000.
- **Local tide tables were never found when the app is served by Signal K**: they were fetched from the site root instead of next to the app (`/ocearo-ui/`).
- **Reverse gear was never detected.** Signal K publishes `transmission.gear` as "Forward" / "Neutral" / "Reverse": the parking assist compared it with a lower-case string, so its predicted track went the wrong way astern, and the engine view showed "Fwd Forward".
- Under the Raspberry Pi render profile the sea shader is lighter (fewer noise octaves, ripples and wake points).
- **The laylines and AIS buttons disappeared after leaving the anchor watch** (or the harbour) and never came back: leaving those modes now returns to navigation. The AIS button is available in every mode.
- **Collision advice with AIS off.** The keep-clear banner, the orange hull and the avoidance course followed the AIS targets even with the AIS layer switched off; they now follow the AIS button.
- **Avoidance crossing ahead of the other vessel.** With the target already inside the CPA limit, the advice could turn away across its bow; it now keeps to the side passing astern.
- **Chart and meteo views flickered** in bands when zoomed out (layers fighting in the depth buffer) and redrew their layers at every zoom step.
- **Rain radar "Zoom Level Not Supported" banners over the meteo map**: RainViewer now serves zoom 7 at most. The meteo base map also follows the zoom instead of a fixed, blurred 40 km.
- The realistic sea shimmered towards the horizon (waves shorter than the mesh could draw).
- Dark and night themes: the chart is drawn dark (red at night) instead of a bright map under a dark sky that made the HUD unreadable.

## [0.1.22] - 2026-08-10

### Added

- **Swing track at anchor.** The anchored 3D view now draws the path the boat has actually described around the anchor, not just a circle. A veering shift, a boat sailing at anchor or an anchor starting to drag are all read at a glance from the shape of the track, where a bare circle showed nothing until the alarm fired. The track is recorded server-side by ocearo-core (`GET /navigation/anchor/track`), so it survives a UI reload and is cleared when the anchor is dropped or raised.
- **KIP-style card compass** replacing the 3D boat widget on the dashboard's navigation tab: rotating rose with a fixed lubber line, large heading readout, COG and apparent-wind index markers on the rim, and COG/SOG/AWA/AWS in the info bar. Drawn in SVG rather than WebGL — the widget it replaces ran a full renderer, HDR environment and orbit controls permanently to display a heading number, on a Pi already short of CPU. Falls back to magnetic heading, labelled `MAG`, when true heading is unavailable.

### Fixed

- **The anchor circle was drawn wrong in three ways.** Its radius was hard-coded to 50 m and ignored the configured alarm radius; it was centred on the first position seen after mount rather than the recorded drop point; and its north/south sign was inverted relative to the convention the AIS view uses, so the boat appeared to move the wrong way across the circle. It now reads `navigation.anchor.position` and `navigation.anchor.maxRadius`, shares the AIS projection convention, and adds the 80 % watch ring and the rode line.
- **The anchorage overlay was drawn north-up in a boat-up scene.** `SailBoat3D` pins its yaw to zero, so the hull is always drawn bow-up and the world has to be counter-rotated by the heading — which the AIS view already does and the new anchor overlay did not. An anchor 30 m due north was drawn straight ahead of the bow whatever way the boat was lying, taking the rode line and the swing track with it.
- **Tides silently returned nothing after a power cut without internet.** The Pi has no RTC battery: it boots at 1970 and `fake-hwclock` restores a possibly days-old date. The tide file is chosen by `MM_YYYY` and then indexed by today's date, so a wrong clock found no entry at all and the widget just looked empty. The UI now derives its wall clock from the GPS `navigation.datetime` published on the NMEA2000 bus whenever the system clock is more than a minute off, and the time widget flags when it is doing so.

## [0.1.21] - 2026-08-10

### Added

- **Raspberry Pi tab** in the battery/system view: temperature, CPU, memory and disk meters, firmware throttling flags and the heaviest processes, polled from the new ocearo-core `/system/metrics` endpoint. Translated in all 12 locales.

### Fixed

- **A missing autopilot provider looked like a working but idle autopilot.** A pilot on the NMEA2000 bus publishes `steering.autopilot.state` even with no v2 provider registered, so the view rendered a plausible panel in which nothing was controllable — precisely the "it doesn't work" case. The view now says so explicitly, distinguishing a pilot detected on the bus without a provider, no provider at all, and a provider that registered no device.
- The default autopilot device id was `default`; the Signal K v2 autopilot API reserves `_default` for the primary pilot, so every call addressed a device that does not exist.

## [0.1.20] - 2026-08-08

### Added

- **Depth column in the logbook** (table, timeline chips and manual-entry capture), translated in all 12 locales. The value was already being collected and stored on every entry — it simply had nowhere to appear.

### Fixed

- **`NaN` on the wind readouts.** Every guard in the conversion pipeline tested for `null`/`undefined` only, and `NaN !== null`, so a single non-numeric value propagated all the way to the DOM as the string "NaN". All converters in `UnitConversions.js` now reject non-finite input, and the weather, speed and wind widgets guard on finiteness instead of nullity. Symmetrically, the `|| 0` sites that silently swallowed `NaN` into a zeroed wind arrow are gone.
- **Manual logbook entries stored raw SI values under display-unit labels**: the log read 1852x too far (metres shown as NM), SOG and wind speed were m/s shown as knots, and wind direction was radians shown as degrees. Manual entries now use the same conversions as the server-generated ones, so both are comparable.
- **Logbook cells rendered the literal text `nullNM` / `nullkt`** — `Number(null)` is `0`, so the old `!Number.isNaN(Number(x))` guards let `null` through.
- **AIS radar flagged moored boats as collision risks.** The "CPA" ignored the target's course and speed entirely and subtracted a heading in radians from a bearing in degrees. Replaced with a real closest-point-of-approach computed from both vessels' COG/SOG, which returns no value at all rather than a fabricated one when a target's motion is unknown.
- **Autopilot control never reached the server**: calls targeted `/signalk/v2/api/vessels/self/steering/autopilot/{id}`, which is the v1 *data* path and not a REST endpoint, so every request 404'd and the view silently showed "off-line". Now uses the v2 `/autopilots/{id}` API with the `_default` device, and sends `target/adjust` as `{value, units:'deg'}` instead of bare radians.
- Sail geometry received `NaN` because `windSheer()` raised a negative height (below the waterline) to a fractional power.

### Notes

- True wind (`environment.wind.speedTrue`, `angleTrueWater`, `directionTrue`) and `navigation.headingTrue` are not published by many NMEA2000 buses; they require the **`signalk-derived-data`** plugin, enabled with the `heading`, `angleTrueWater` and `directionTrue` calculations. Without it the true-wind paths are simply absent.
- The autopilot view additionally requires an autopilot **provider** plugin server-side (e.g. `@signalk/signalk-autopilot`); the v2 API does not exist without one.

## [0.1.19] - 2026-07-22

### Added

- **Maintenance tab** replacing the transmission tab: manufacturer service schedules (Volvo Penta D1-20 default, D1/D2 series, Yanmar YM, generic diesel), per-item intervals in engine hours and months, last-done tracking with overdue/due-soon statuses, engine model selector (state persisted in localStorage; transmission fields moved into the engine tab).
- **Engine alarms finally visible**: subscription to the 24 NMEA2000 discrete engine notifications (PGN 127489 via engine gateways such as YDEG-04) plus zone notifications; warnings tab now actually receives them, with a persistent clickable alarm banner across all tabs and a red/yellow badge on the tab header.
- **Engine room temperature gauge** (1-Wire bilge probe on `environment.inside.engineRoom.temperature`) with early-warning thresholds — best early signal of raw-water/cooling failure.
- **Adaptive 3D chart plane**: map zoom follows camera distance (OSM z19 harbor detail with pontoons up close, wide area zoomed out), true-to-scale with the AIS layer, parent-tile fallback for missing tiles, OpenSeaMap seamark overlay (buoys, lights, marks), darkened palette to match the dark HUD.
- **Real weather map in meteo mode**: fixed wide coverage (~40 km) where the Windy wind overlay (contrast-boosted) and the live RainViewer precipitation radar are actually readable.
- **Wind-driven swell** on the 3D ocean: GPU vertex displacement with amplitude derived from estimated significant wave height (Hs ≈ 0.21·U²/g, capped at 6 m), three superimposed wave trains.
- **Weather sky**: procedural cloud sprites (offline-generated texture) and rain particles driven by forecast cloud cover and precipitation; sky haze follows overcast; ocean sky now also rendered in chart and meteo modes.
- **VOC-based air quality tile**: BME680 gas resistance displayed in kΩ with a qualitative scale (higher = cleaner) and humidity as secondary metric when no CO₂/PM2.5 sensors exist; falls back to CO₂ automatically when such a sensor is present.
- **Fuel analytics**: estimation shown as a range between worst and average consumption, full-tank assumption after a refill, engine hours persisted across reboots (estimation works with engine off), current engine hours field, hours-between-refills column and full refill history.
- **DND toggle** in the bottom bar cycling voice/safety-only/muted via the ocearo-core `/dnd` API.
- **Dashboard button** in the bottom navigation (replaces the embedded KIP gauges shortcut).
- White low-poly AIS fleet with size/orientation normalization, model preview page and 30 fps render cap for RPi5.

### Fixed

- Chart/meteo modes were unusably blurry: the map texture covered a fixed 10 km for a camera that only sees ~700 m.
- Engine warnings tab always showed "all systems nominal" because notification paths were never subscribed.
- Gauge ranges now match a Volvo D1-20: max 3600 rpm, coolant warn 95 °C / alarm 100 °C, engine room 55/70 °C, realistic oil pressure thresholds.
- Bilge and aft-locker 1-Wire probes remapped to their true SignalK paths (`engineRoom`, `lazarette`); air temperature widgets fall back to the sheltered aft-locker probe; weather card falls back to forecast.
- VOC showed raw ohms with a wrong "ppm" unit in the bottom widget.
- Black gap between the chart plane and the sky horizon (camera far plane raised to 2500, lite water tone matched to the reflective ocean).
- Tide heights, coefficient and chart ticks rounded to sensible decimals.
- Fuel tab: estimation key mismatch, N/A on range values, truncated history.
- AIS: sailboats floating above the waterline (per-type visual draft), boats lying on their side (glTF Y-up), static data (name/type/dimensions) not updating after initial load.
- Stray service worker unregistered in dev to prevent HMR reload loops.

### Changed

- RPi5 performance: chart and meteo modes use a lite ocean (sky, clouds and rain kept, no mirror-reflection pass — the scene is no longer rendered twice); swell mesh resolution tuned; library updates and removal of 93 MB of unused source models.

## [0.1.18] - 2026-02-25

### Fixed

- Fixed dashboard dashlets on mobile to show 3 visible with vertical scroll while preserving original height (200px) to prevent truncation.
- Fixed Next.js development error overlay appearing when OcearoCore server is unreachable by replacing console.error with console.warn.
- Fixed settings page save indicator causing layout shift and scroll jumps on small screens by using absolute positioning.

## [0.1.17] - 2026-02-23

### Added

- Anchor watch plugin with anchor state management and alarm functionality.
- AIS analysis feature in OcearoCore.
- Local logbook store fallback for when signalk-logbook is unavailable.
- Voice/TTS improvements including Piper fallback mechanisms.

### Fixed

- Fixed error handling and fallback behavior in LogbookManager when connecting to signalk-logbook.

### Changed

- Updated various translations and component layouts (motor view, logbook view, 3D compass, fuel log modal).
- Package dependencies minor version bumps and cleanups.

## [0.1.16] - 2026-02-18

### Added
- Full 3D jib/genoa sail with dynamic camber, twist, and forestay visualization (`Jib3D.js`).
- Mainsail reef management with dynamic geometry updates based on true wind speed (`Sail3D.js`).
- Rigging lines (backstay, boom vang, cunningham, outhaul) with tension-based color gradient: green → yellow → orange → red → violet (`Rigging3D.js`).
- Tension lines visualization for mainsheet, jib sheet, vang, and cunningham (`TensionLines3D.js`).
- Compass-style sail trim sliders at compass level:
  - GV (Grand-Voile): position-mode indicator showing traveller port/centre/starboard.
  - FP/FS (Foc Port/Starboard): fill-mode indicators showing jib car forward/aft position.
  - Inactive (leeward) jib car is fully greyed out; active (windward) side shows colored fill.
  - All sliders react dynamically to apparent wind angle and speed.
- Sail trim computation engine (`SailTrimUtils.js`, `useSailTrim.js`) deriving reef level, camber, twist, and tension from SignalK wind data.
- Settings toggles to show/hide sail trim sliders and rigging lines (Navigation & HUD section).
- Translations for new settings in all 12 supported languages.
- Debug wind override panel with speed and direction sliders for testing sail behavior.
- Debug 3D axes toggle in debug panel.
- Configurable units for speed (kn, km/h, mph, m/s), depth (m, ft, fa), temperature (°C, °F), and distance (nm, km, mi) in settings.
- Preferred paths settings for wind speed, wind direction, and heading/COG with French/English labels.
- Debug panel as a dedicated right-pane view accessible from the Apps menu when debug mode is active.
- Introduced a dedicated Autopilot view with controller tooling and exposed it via the right pane menu for quick access.
- Delivered a Navigation context plus Course widget that surfaces SignalK routes, waypoints, and course calculations directly on the dashboard.
- Centralized weather handling with a Weather context, reusable fallback hooks, and an upgraded widget that can display forecast data when sensors are offline.
- Enhanced the 3D experience with toggleable laylines, improved toolbar state management, AIS client authentication, and a dynamic day/night ocean skybox.
- Added fuel log utilities, a refill modal, and richer motor/logbook presentations to capture consumption history and analytics.
- Integrated `recharts` for data visualization and `framer-motion` for enhanced UI animations.

### Fixed
- Fixed jib top (HEAD) attachment point alignment with masthead at y=10.0.
- Fixed settings toggle using stale `isSettingsView` state instead of `rightView`.
- Fixed wind override flickering caused by SignalK delta updates overwriting override values.
- Fixed POL speed indicator showing speed unit instead of `%`.
- Fixed tank data mismatch between 3D view and dashboard widget by centralizing all tank sample data in SampleData.js.
- Fixed battery monitor displaying misleading default values (12V/18%/18H) when no real data is available; now shows 0V/0% and N/A for endurance.
- Fixed battery percentage text (100%) overlapping adjacent labels by reducing font size and clamping indicator position.
- Fixed logbook view showing fake sample entries when not in debug mode.
- Fixed corrupted Swedish and Finnish flag emojis in the language selector.
- Fixed OcearoCore API 404 errors flooding the console with full HTML pages; now handled silently as NetworkError.
- Fixed motor view not taking full available height in the right pane.

### Changed
- Major infrastructure upgrade: Migrated to **Next.js 16**, **React 19**, and **Tailwind CSS v4**.
- Modernized CSS architecture by moving theme configurations to CSS variables in `globals.css` and adopting the new `@theme` block.
- Updated core dependencies: `three` (0.182.0), `@react-three/fiber` (9.4.2), and `@react-three/drei` (10.7.7).
- Refactored PostCSS configuration to use `@tailwindcss/postcss`.
- Bumped FontAwesome icons to version 7.1.0.
- Updated tide data year to 2026 for La Rochelle.
- Redesigned 3D sail visualization with physically-based camber and twist calculations.
- Rigging reduced to essential control lines only (backstay, boom vang, cunningham, outhaul).
- Sail trim sliders moved from inside boat model to compass level for better visibility.
- All speed, depth, temperature, and distance displays now respect user-configured units across 3D view, dashboard widgets, and bottom bar.
- Compass dial and boat rotation now use the preferred heading path from settings.
- Moved debug info from a 3D popup overlay to a proper right-pane view with scrollable sections.
- Redesigned AIS vessel info panel as a compact floating overlay with close button and horizontal label/value layout.
- Redesigned 3D view tank/battery indicators with Tesla-style mini gauge bars, transparent background, and proper sizing.
- Made 3D toolbar background fully transparent, removing opaque backdrop.
- Unified top toolbar row alignment: toolbar, clock, and indicators now share a single flex container for consistent vertical alignment.
- Debug data injection in OcearoContext now only activates when debugMode is explicitly enabled, even on SignalK connection failure.

## [0.1.15] - 2025-10-27

### Added
- Introduced a right-pane dashboard with environment, navigation, and system tabs featuring widgets such as AIS radar, tide, weather, tank levels, and 3D boat status for consolidated situational awareness.
- Delivered a comprehensive engine monitoring experience with new gauge components and motor utilities covering temperatures, pressures, fuel data, and dual-engine selection.
- Added a logbook view and supporting context helpers to visualize vessel events alongside existing documentation assets. (Work in progress [Ocearo core needed])

### Changed
- Refined Ocearo context data access with reusable depth/tank helpers and broader SignalK fallbacks, improving widget data quality.
- Updated the app menu and right pane routing to expose dashboard, logbook, and engine monitoring while enhancing external URL handling.
- Improved configuration flows by resetting credentials when authentication is disabled and streamlining debug mode defaults.

### Other
- Refreshed documentation with new dashboard imagery.
- Bumped dependencies including `@signalk/client@^2.4.0` and patched transitive packages for compatibility and fixes.
