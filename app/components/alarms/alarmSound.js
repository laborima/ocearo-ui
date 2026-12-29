'use client';

/**
 * Alarm sounds made by the browser itself: no file to load, so they work with
 * no network. Browsers keep a page silent until it has been touched once, but
 * for a kiosk started with --autoplay-policy=no-user-gesture-required.
 */

// [start s, duration s, frequency Hz], repeated every `period` seconds
const PATTERNS = {
    // Two-tone siren without a pause
    distress: { period: 2, notes: [[0, 0.5, 960], [0.5, 0.5, 720], [1, 0.5, 960], [1.5, 0.5, 720]] },
    // Three beeps, then a rest
    alarm: { period: 4, notes: [[0, 0.18, 880], [0.3, 0.18, 880], [0.6, 0.18, 880]] },
};
const VOLUME = 0.6;

let context = null;
let playing = null;
let timer = null;
let gain = null;
const listeners = new Set();
const notify = () => listeners.forEach((listener) => listener());

/**
 * To be called when the page opens, which is enough where the browser allows it
 * (a kiosk that restarted by itself), and from each tap or key.
 */
export const unlockSound = () => {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    if (!context) {
        context = new AudioContext();
        context.onstatechange = notify;
    }
    if (context.state !== 'running') context.resume().then(notify, () => {});
};

export const isSoundReady = () => context?.state === 'running';

export const subscribeSound = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};

const ring = () => {
    if (!isSoundReady() || !gain) return;
    const start = context.currentTime + 0.05;
    for (const [at, duration, frequency] of PATTERNS[playing].notes) {
        const note = context.createOscillator();
        const envelope = context.createGain();
        note.type = 'square';
        note.frequency.value = frequency;
        // Short ramps: a square cut would click
        envelope.gain.setValueAtTime(0, start + at);
        envelope.gain.linearRampToValueAtTime(1, start + at + 0.01);
        envelope.gain.setValueAtTime(1, start + at + duration - 0.02);
        envelope.gain.linearRampToValueAtTime(0, start + at + duration);
        note.connect(envelope).connect(gain);
        note.start(start + at);
        note.stop(start + at + duration);
    }
};

/** Sounds `name` ('distress' | 'alarm') until called with another, or null */
export const setAlarmSound = (name) => {
    clearInterval(timer);
    // Cuts what is already scheduled
    gain?.disconnect();
    gain = null;
    playing = name;
    if (!name || !context) return;
    gain = context.createGain();
    gain.gain.value = VOLUME;
    gain.connect(context.destination);
    ring();
    timer = setInterval(ring, PATTERNS[name].period * 1000);
};
