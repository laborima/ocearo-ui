import boatsData from '@/public/boats/boats.json';

class ConfigService {
  constructor() {
    // Default configuration
    this.defaultConfig = {
      signalkUrl: 'http://localhost:3000',
      // Signed in to the server: its token, and the server that issued it. The
      // password is only here in settings saved by older versions, until it has
      // been exchanged for a token (services/signalkSession.js)
      username: '',
      password: '',
      authToken: '',
      authServer: '',
      useAuthentication: false,
      signalKUrlSet: false,
      debugMode: false,
      selectedBoat: 'Racer 10.8',
      primaryColor: null,
      metallicEffect: false,
      aisLengthScalingFactor: 0.7, // Default value for AIS boat scaling
      compassNorthUp: false, // Default: North at bottom (standard marine compass)
      hide3DCompass: false,
      hideTrueWind: false,
      showCustomUrls: false, // Toggle for custom external URLs section
      customExternalUrls: {}, 
      currentView: 'default',
      theme: 'dark', // Default theme
      language: 'en', // Default language
      // Units & Values
      distanceUnits: 'nm', // nm, km, mi
      depthUnits: 'm', // m, ft, fa
      speedUnits: 'kn', // kn, km/h, mph, m/s
      temperatureUnits: 'C', // C, F
      positionFormat: 'DD', // DD, DM, DMS
      preferTrueValues: true, // true = True, false = Magnetic
      // Preferred Paths
      preferredWindSpeedPath: 'speedTrue', // speedTrue, speedApparent
      preferredWindDirectionPath: 'directionTrue', // directionTrue, angleApparent, angleTrueWater
      preferredHeadingPath: 'courseOverGroundTrue', // courseOverGroundTrue, headingTrue, courseOverGroundMagnetic, headingMagnetic
      // Debug wind overrides
      debugWindOverride: false,
      debugWindSpeed: 10, // knots
      debugWindDirection: 0, // degrees
      debugShowAxes: false,
      showSailTrimSliders: true,
      showRigging: true,
      // Buoys and beacons in the 3D view (OpenSeaMap and AIS aids to navigation)
      showSeamarks3D: true,
      // OpenSeaMap marks downloaded through Overpass (AIS marks need no download)
      seamarksOverpass: true,
      // Seconds without an update before a live sensor value (wind, depth,
      // position, speeds, heading…) is cleared; 0 keeps the last value forever
      staleDataTimeout: 30,
      // Alarms heard on this display, and its screen kept on
      alarmSound: true,
      keepScreenOn: false
    };

    this.configKey = 'ocearoConfig'; // Key used to store the config
    this.inMemoryConfig = { ...this.defaultConfig }; // Fallback storage for SSR
    this.config = this.loadConfig(); // Load existing config or initialize with defaults
  }

  isLocalStorageAvailable() {
    try {
      return typeof window !== 'undefined' && typeof localStorage !== 'undefined';
    } catch {
      return false;
    }
  }

  // Load configuration
  loadConfig() {
    if (this.isLocalStorageAvailable()) {
      const storedConfig = localStorage.getItem(this.configKey);
      if (storedConfig) {
        try {
          // Merge over defaults so keys added in newer versions get a value
          const merged = { ...this.defaultConfig, ...JSON.parse(storedConfig) };
          // The cruiser-racer replaced the generic hull as the default boat:
          // move configs that only hold an old default, never an explicit choice
          if ((!merged.boatChosen && merged.selectedBoat === 'Default') || merged.selectedBoat === 'RM1080' || merged.selectedBoat === 'Optimist') {
              merged.selectedBoat = 'Racer 10.8';
          }
          // The generic hull is now called "Sailboat" (the old low-poly "Sailboat" is gone)
          if (merged.selectedBoat === 'Default') merged.selectedBoat = 'Sailboat';
          return merged;
        } catch (error) {
          console.error('Failed to parse stored configuration:', error);
          return { ...this.defaultConfig };
        }
      } else {
        this.saveConfig(this.defaultConfig);
        return { ...this.defaultConfig };
      }
    }
    // Use in-memory config during SSR
    return { ...this.inMemoryConfig };
  }

  // Save configuration
  saveConfig(newConfig) {
    this.config = { ...this.config, ...newConfig };
    if (this.isLocalStorageAvailable()) {
      localStorage.setItem(this.configKey, JSON.stringify(this.config));
    } else {
      this.inMemoryConfig = { ...this.config };
    }
  }

  get(key) {
    return this.config[key];
  }

  set(key, value) {
    this.config[key] = value;
    this.saveConfig(this.config);
  }

  resetConfig() {
    this.config = { ...this.defaultConfig };
    if (this.isLocalStorageAvailable()) {
      localStorage.setItem(this.configKey, JSON.stringify(this.config));
    } else {
      this.inMemoryConfig = { ...this.defaultConfig };
    }
  }

  getAll() {
    return { ...this.config };
  }

  getDefaultConfig() {
    return { ...this.defaultConfig };
  }

  getSelectedBoat() {
      const selectedBoatName = this.config.selectedBoat;
      // Return null (not []) so callers' `|| defaultBoat` fallback works
      if (!selectedBoatName) return null;

      // Find the selected boat
      return this.getBoatsData().find(boat => boat.name === selectedBoatName)
    }


   
   // Built-in boats, then the ones imported from Bomea (Settings, Vessel, Find on Bomea)
   getBoatsData(){
     const imported = Array.isArray(this.config?.bomeaBoats) ? this.config.bomeaBoats : [];
     return [...boatsData.boats, ...imported];
   }
   
  /**
   * Signal K server to connect to: the address entered in the settings, or,
   * until one is, the server this page is served from (Signal K serves the
   * app under /ocearo-ui/, so a tablet on board connects with no set-up).
   */
  getSignalKUrl() {
    if (this.config.signalKUrlSet && this.config.signalkUrl) return this.normalizeSignalKUrl(this.config.signalkUrl);
    return this.getComputedSignalKUrl();
  }

  /**
   * Turns what was typed in the settings into a usable server address:
   * "demo.signalk.org" gets a scheme, ws(s):// becomes http(s)://, and on a
   * page served over https (the online demo) http:// is upgraded, since the
   * browser blocks plain http and ws connections from a secure page.
   */
  normalizeSignalKUrl(url) {
    let u = String(url).trim().replace(/\/+$/, '');
    if (!u) return u;
    u = u.replace(/^wss:\/\//i, 'https://').replace(/^ws:\/\//i, 'http://');
    const secure = typeof window !== 'undefined' && window.location.protocol === 'https:';
    if (!/^https?:\/\//i.test(u)) u = `${secure ? 'https' : 'http'}://${u}`;
    u = u.replace(/^https?:/i, (scheme) => scheme.toLowerCase());
    if (secure && u.startsWith('http://')) u = 'https://' + u.slice(7).replace(/:80(?=\/|$)/, '');
    return u;
  }

  /**
   * Returns the computed SignalK URL based on the current debug mode.
   *
   * - If debugMode is on, returns 'https://demo.signalk.org:443'
   * - Otherwise, computes the URL from window.location (if available)
   */
  getComputedSignalKUrl() {
    if (this.config.debugMode) {
      return 'https://demo.signalk.org:443';
    } else if (typeof window !== 'undefined') {
      return `${window.location.protocol}//${window.location.hostname}${
        window.location.port ? ':' + window.location.port : ''
      }`;
    } else {
      // Fallback if window is not available
      return this.defaultConfig.signalkUrl;
    }
  }

  /**
   * Get the current selected view
   * @returns {string} The current view identifier
   */
  getCurrentView() {
    return this.config.currentView || this.defaultConfig.currentView;
  }

  /**
   * Set the current selected view and persist it
   * @param {string} viewId - The view identifier to set as current
   */
  setCurrentView(viewId) {
    this.set('currentView', viewId);
  }

}

const configService = new ConfigService();
export default configService;
