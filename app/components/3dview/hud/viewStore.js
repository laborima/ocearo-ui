/**
 * Small shared state between the 3D scene and the HUD buttons over it:
 * whether the crew has moved the camera (the recenter button shows), the
 * recenter requests, and the "tap the sea to set the destination" mode.
 */
let state = { moved: false, placingWaypoint: false, message: null, globe: { active: false, range: 0, satellite: false } };
const listeners = new Set();
const recenterListeners = new Set();

const emit = () => listeners.forEach((l) => l());

export const getViewState = () => state;
export const subscribeView = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};
const set = (patch) => {
    state = { ...state, ...patch };
    emit();
};

export const setCameraMoved = (moved) => { if (state.moved !== moved) set({ moved }); };
export const setPlacingWaypoint = (placingWaypoint) => set({ placingWaypoint, message: null });
export const setViewMessage = (message) => set({ message });

export const requestRecenter = () => {
    recenterListeners.forEach((l) => l());
    setCameraMoved(false);
};
export const onRecenter = (listener) => {
    recenterListeners.add(listener);
    return () => recenterListeners.delete(listener);
};

const cameraListeners = new Set();
/** Glide to a pose of the boat scene: { position: [x, y, z], target: [x, y, z] } */
export const requestCamera = (pose) => cameraListeners.forEach((l) => l(pose));
export const onCameraRequest = (listener) => {
    cameraListeners.add(listener);
    return () => cameraListeners.delete(listener);
};

const zoomListeners = new Set();
/** The boat view `factor` times further from what it looks at */
export const requestZoom = (factor) => zoomListeners.forEach((l) => l(factor));
export const onZoomRequest = (listener) => {
    zoomListeners.add(listener);
    return () => zoomListeners.delete(listener);
};

/** The globe the 3D view turns into when zoomed out: on screen or not, height (m), imagery */
export const getGlobeState = () => state.globe;
export const setGlobeState = (globe) => {
    const g = state.globe;
    if (g.active !== globe.active || g.range !== globe.range || g.satellite !== globe.satellite) set({ globe });
};
const globeListeners = new Set();
/** @param {{ type: 'globe'|'boat'|'zoom', factor?: number }} request */
export const requestGlobe = (request) => globeListeners.forEach((l) => l(request));
export const onGlobeRequest = (listener) => {
    globeListeners.add(listener);
    return () => globeListeners.delete(listener);
};

/**
 * What only the globe can draw over its maps, remembered on this display:
 * nothing the crew has not asked for. The wind is the layer of the boat view.
 */
const LAYERS_KEY = 'ocearoGlobeExtras';
const DEFAULT_LAYERS = { rain: false, voyages: false };
let globeLayers = DEFAULT_LAYERS;
let layersRead = false;
export const getGlobeLayers = () => {
    if (!layersRead && typeof window !== 'undefined') {
        layersRead = true;
        try {
            globeLayers = { ...DEFAULT_LAYERS, ...JSON.parse(window.localStorage.getItem(LAYERS_KEY)) };
        } catch { /* storage refused: the defaults */ }
    }
    return globeLayers;
};
export const toggleGlobeLayer = (key) => {
    globeLayers = { ...getGlobeLayers(), [key]: !getGlobeLayers()[key] };
    try { window.localStorage.setItem(LAYERS_KEY, JSON.stringify(globeLayers)); } catch { /* not kept */ }
    emit();
};
/** null while unknown, false when there is no forecast to show */
export const getGlobeForecast = () => state.forecast ?? null;
export const setGlobeForecast = (forecast) => { if (getGlobeForecast() !== forecast) set({ forecast }); };
