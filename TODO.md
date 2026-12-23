# To do

- **Passage planning, race planning and race start**: see [the specification](docs/specs/voyage-planning.md).
- **Raspberry Pi performance**: KIP on the DSI screen costs the 3D view 6 to 7 fps (shared V3D GPU: 11 → 17-18 fps with KIP paused). Leads: a KIP dashboard without animated widgets, on-demand 3D rendering while the boat is moored, a single Chromium for both screens, Wayland (labwc) instead of X11.
- **Anchoring**: show the chain length advised for the depth and the tide.
- **Sails**: recognise the sail and reef in use from the camera (ocearo-vision).
