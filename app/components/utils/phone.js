'use client';
import { useSyncExternalStore } from 'react';
import configService from '../settings/ConfigService';

const MOBILE = /android|iphone|ipod|mobile/i;
// Shortest side of the screen, CSS pixels: tablets start at 600
const PHONE_MAX_SIDE = 500;

/**
 * A telephone: not a tablet, nor a small window on a computer, nor the small
 * screen of a Raspberry Pi.
 */
export const isPhone = () => typeof window !== 'undefined'
    && MOBILE.test(navigator.userAgent)
    && Math.min(window.screen.width, window.screen.height) < PHONE_MAX_SIDE;

const never = () => () => {};
// The classic gauges, when chosen, are kept on phones too
const readPhoneHud = () => isPhone() && (configService.get('hudStyle') || 'minimal') !== 'classic';

/** Whether the boat view has its telephone layout. False during the prerender. */
export const usePhoneHud = () => useSyncExternalStore(never, readPhoneHud, () => false);
