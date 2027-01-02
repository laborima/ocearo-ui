import configService from '../settings/ConfigService';
import { DEFAULT_SCENE_SCALE } from './hud/SceneScaleControl';

/**
 * Scene units per metre of our own boat: those of the chart and of the other
 * vessels, so that she fits her berth once zoomed out. Zoomed in, she keeps her
 * size: the view would start inside the cockpit.
 *
 * Read when a scene mounts: it is mounted again when the zoom changes.
 */
export const ownBoatScale = () => Math.min(DEFAULT_SCENE_SCALE, configService.get('aisLengthScalingFactor') || DEFAULT_SCENE_SCALE);
