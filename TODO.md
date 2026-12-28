# To do

What is done is in the [CHANGELOG](CHANGELOG.md). The work on the voice and the engine side is in the [TODO of ocearo-core](https://github.com/laborima/ocearo-core/blob/main/TODO.md).

## Navigation

- **Passage planning, race planning and race start**: see [the specification](https://github.com/laborima/ocearo-ui/blob/feature/voyage-planning/docs/specs/voyage-planning.md) (branch `feature/voyage-planning`).
- **Anchoring**: show the chain length advised for the depth and the tide.
- **Sails**: recognise the sail and the reef in use from the camera (ocearo-vision).

## Performance on the Raspberry Pi

- **Moored**: draw the 3D view on demand instead of continuously.
- **Second screen**: KIP on the DSI screen costs the 3D view 6 to 7 fps (11 → 17-18 fps with KIP paused), as both share the GPU. Leads: a KIP dashboard without animated widgets, a single Chromium for both screens, Wayland (labwc) instead of X11.
