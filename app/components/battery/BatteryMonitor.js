import React, { useState, useEffect, useRef, useMemo } from 'react';
import { convertTemperature } from '../context/OcearoContext';
import { useSignalKPaths } from '../hooks/useSignalK';
import { estimateStateOfCharge, isBatteryCharging } from '../utils/BatteryUtils';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faMicrochip, faLeaf, faChartLine, faGaugeHigh, faQuestionCircle, faClock
} from '@fortawesome/free-solid-svg-icons';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import RaspberryPiTab from './RaspberryPiTab';

// Import extracted components
import LineChart from '../charts/LineChart';
import Sparkline from '../3dview/hud/Sparkline';
import signalKService from '../services/SignalKService';


// A sign on what flows: − drawn from the battery, + charging it
const signed = (value, digits) => value === null ? '--' : `${value < 0 ? '−' : value > 0 ? '+' : ''}${Math.abs(value).toFixed(digits)}`;
const HISTORY_SAMPLES = 60;
const emptyBatteryHistory = () => Array.from({ length: HISTORY_SAMPLES }, () => ({
  voltage: null, current: null, stateOfCharge: null, power: null, temperature: null, time: '',
}));

const BatteryMonitor = () => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState('battery'); // battery, graph, performance, rpi
  const [activeView, setActiveView] = useState('voltage'); // voltage, current, soc
  const [activePerformanceView, setActivePerformanceView] = useState('fps'); // fps, drawCalls, triangles, memory
  const [selectedBattery, setSelectedBattery] = useState('1'); // Default to first battery
  const [showBatteryDetails, setShowBatteryDetails] = useState(false); // Control details popup

  // Subscribe to battery data paths
  const batteryPaths = useMemo(() => [
    `electrical.batteries.${selectedBattery}.voltage`,
    `electrical.batteries.${selectedBattery}.capacity.stateOfCharge`,
    `electrical.batteries.${selectedBattery}.current`,
    `electrical.batteries.${selectedBattery}.temperature`,
    `electrical.batteries.${selectedBattery}.chemistry`,
    `electrical.batteries.${selectedBattery}.name`,
    `electrical.batteries.${selectedBattery}.location`,
    `electrical.batteries.${selectedBattery}.dateInstalled`,
    `electrical.batteries.${selectedBattery}.manufacturer.name`,
    `electrical.batteries.${selectedBattery}.manufacturer.model`,
    `electrical.batteries.${selectedBattery}.manufacturer.URL`,
    `electrical.batteries.${selectedBattery}.associatedBus`,
    `electrical.batteries.${selectedBattery}.voltage.ripple`,
    `electrical.batteries.${selectedBattery}.capacity.nominal`,
    `electrical.batteries.${selectedBattery}.capacity.actual`,
    `electrical.batteries.${selectedBattery}.capacity.remaining`,
    `electrical.batteries.${selectedBattery}.capacity.dischargeLimit`,
    `electrical.batteries.${selectedBattery}.capacity.stateOfHealth`,
    `electrical.batteries.${selectedBattery}.capacity.dischargeSinceFull`,
    `electrical.batteries.${selectedBattery}.capacity.timeRemaining`,
    `electrical.batteries.${selectedBattery}.lifetimeDischarge`,
    `electrical.batteries.${selectedBattery}.lifetimeRecharge`,
    'navigation.lights'
  ], [selectedBattery]);

  const batteryValues = useSignalKPaths(batteryPaths);

  // Process current battery data
  const currentBatteryData = useMemo(() => {
    const voltage = batteryValues[`electrical.batteries.${selectedBattery}.voltage`] ?? null;
    const current = batteryValues[`electrical.batteries.${selectedBattery}.current`] ?? null;
    const stateOfCharge = batteryValues[`electrical.batteries.${selectedBattery}.capacity.stateOfCharge`];
    const temperatureKelvin = batteryValues[`electrical.batteries.${selectedBattery}.temperature`];
    
    return {
      voltage: voltage ?? 0,
      current,
      stateOfCharge: (stateOfCharge !== null && stateOfCharge !== undefined) ? (stateOfCharge * 100) : (voltage !== null ? estimateStateOfCharge(voltage) : 0),
      power: voltage !== null && current !== null ? voltage * current : null,
      temperature: temperatureKelvin !== null ? convertTemperature(temperatureKelvin) : null,
      chemistry: batteryValues[`electrical.batteries.${selectedBattery}.chemistry`],
      name: batteryValues[`electrical.batteries.${selectedBattery}.name`],
      location: batteryValues[`electrical.batteries.${selectedBattery}.location`],
      dateInstalled: batteryValues[`electrical.batteries.${selectedBattery}.dateInstalled`],
      manufacturer: batteryValues[`electrical.batteries.${selectedBattery}.manufacturer.name`],
      model: batteryValues[`electrical.batteries.${selectedBattery}.manufacturer.model`],
      manufacturerURL: batteryValues[`electrical.batteries.${selectedBattery}.manufacturer.URL`],
      associatedBus: batteryValues[`electrical.batteries.${selectedBattery}.associatedBus`],
      voltageRipple: batteryValues[`electrical.batteries.${selectedBattery}.voltage.ripple`],
      nominalCapacity: batteryValues[`electrical.batteries.${selectedBattery}.capacity.nominal`],
      actualCapacity: batteryValues[`electrical.batteries.${selectedBattery}.capacity.actual`],
      remainingCapacity: batteryValues[`electrical.batteries.${selectedBattery}.capacity.remaining`],
      dischargeLimit: batteryValues[`electrical.batteries.${selectedBattery}.capacity.dischargeLimit`],
      stateOfHealth: batteryValues[`electrical.batteries.${selectedBattery}.capacity.stateOfHealth`],
      dischargeSinceFull: batteryValues[`electrical.batteries.${selectedBattery}.capacity.dischargeSinceFull`],
      timeRemaining: batteryValues[`electrical.batteries.${selectedBattery}.capacity.timeRemaining`],
      lifetimeDischarge: batteryValues[`electrical.batteries.${selectedBattery}.lifetimeDischarge`],
      lifetimeRecharge: batteryValues[`electrical.batteries.${selectedBattery}.lifetimeRecharge`],
      navigationLightsOn: batteryValues['navigation.lights'] || false,
    };
  }, [batteryValues, selectedBattery]);

  // Performance monitoring refs
  const prevTimeRef = useRef(performance.now());
  const framesRef = useRef(0);
  const rendererRef = useRef(null);
  // Latest battery data kept in a ref so the stats loop doesn't restart on every SignalK tick
  const batteryDataRef = useRef(null);

  // Graph history state: 60 one-second samples. Starts empty (not with a fake
  // 12 V line) and is seeded from the Signal K History API when available.
  const [batteryHistory, setBatteryHistory] = useState(() => emptyBatteryHistory());

  useEffect(() => {
    let cancelled = false;

    const base = `electrical.batteries.${selectedBattery}`;
    signalKService.getHistoryValues({
      paths: [`${base}.voltage`, `${base}.current`, `${base}.capacity.stateOfCharge`, `${base}.temperature`],
      duration: `PT${HISTORY_SAMPLES}S`,
      resolution: '1s',
    }).then(rows => {
      if (cancelled || !rows?.length) return;
      const seeded = rows.slice(-HISTORY_SAMPLES).map(([time, voltage, current, soc, temperatureK]) => ({
        voltage,
        current,
        stateOfCharge: typeof soc === 'number' ? soc * 100 : null,
        power: typeof voltage === 'number' && typeof current === 'number' ? voltage * current : null,
        temperature: typeof temperatureK === 'number' ? convertTemperature(temperatureK) : null,
        time: new Date(time).toLocaleTimeString(),
      }));
      // Keep anything sampled live while the request was in flight
      setBatteryHistory(prev => {
        const live = prev.filter(sample => sample.voltage !== null);
        return [...emptyBatteryHistory(), ...seeded, ...live].slice(-HISTORY_SAMPLES);
      });
    });

    return () => { cancelled = true; };
  }, [selectedBattery]);

  const [performanceHistory, setPerformanceHistory] = useState(() => {
    const time = new Date().toLocaleTimeString();
    return Array(60).fill({
      time,
      fps: 60,
      ms: 16.67,
      drawCalls: 0,
      triangles: 0,
      geometries: 0,
      textures: 0,
      memory: 0
    });
  });

  // Find Three.js renderer
  useEffect(() => {
    if (window.__OCEARO_RENDERER) {
      rendererRef.current = window.__OCEARO_RENDERER;
    }
  }, []);

  // Keep the latest battery snapshot available to the stats loop without restarting it
  batteryDataRef.current = currentBatteryData;

  // Update performance stats and battery history every second.
  // Frames are counted via requestAnimationFrame (real FPS); the 1s interval samples them.
  useEffect(() => {
    let rafId, intervalId;

    const countFrame = () => {
      framesRef.current++;
      rafId = requestAnimationFrame(countFrame);
    };
    rafId = requestAnimationFrame(countFrame);

    intervalId = setInterval(() => {
      const time = performance.now();
      const elapsed = time - prevTimeRef.current;
      const fps = elapsed > 0 ? (framesRef.current * 1000) / elapsed : 0;
      const avgFrameTime = fps > 0 ? 1000 / fps : 0;
      const timeStr = new Date().toLocaleTimeString();

      let drawCalls = 0, triangles = 0, geometries = 0, textures = 0, memory = 0;

      if (window.performance && window.performance.memory) {
        memory = Math.round(window.performance.memory.usedJSHeapSize / (1024 * 1024));
      }

      const info = rendererRef.current?.info || window.__OCEARO_RENDER_INFO;
      if (info) {
        drawCalls = info.render?.calls || 0;
        triangles = info.render?.triangles || 0;
        geometries = info.memory?.geometries || 0;
        textures = info.memory?.textures || 0;
      }

      setPerformanceHistory(prev => [...prev.slice(1), {
        time: timeStr, fps, ms: avgFrameTime, drawCalls, triangles, geometries, textures, memory
      }]);

      setBatteryHistory(prev => [...prev.slice(1), {
        ...batteryDataRef.current, time: timeStr
      }]);

      prevTimeRef.current = time;
      framesRef.current = 0;
    }, 1000);

    return () => {
      cancelAnimationFrame(rafId);
      clearInterval(intervalId);
    };
  }, []);

  const [availableBatteries] = useState([{ id: '1', nameKey: 'battery.houseBattery' }, { id: '0', nameKey: 'battery.starterBattery' }]);

  const batteryScales = {
    voltage: { min: 10.5, max: 15, step: 1 },
    current: { min: -5, max: 50, step: 5 },
    soc: { min: 0, max: 100, step: 25 },
    power: { min: -60, max: 240, step: 60 },
    temperature: { min: 10, max: 60, step: 10 },
  };

  const performanceScales = {
    fps: { min: 0, max: 60, step: 15 },
    ms: { min: 0, max: 33.33, step: 10 },
    drawCalls: { min: 0, max: 500, step: 100 },
    triangles: { min: 0, max: 500000, step: 100000 },
    memory: { min: 0, max: 500, step: 100 },
  };

  const isCharging = isBatteryCharging(currentBatteryData.voltage);
  const hasBattery = currentBatteryData.voltage > 0;
  const charge = currentBatteryData.stateOfCharge;
  const chargeColor = !hasBattery ? 'text-hud-muted' : charge < 20 ? 'text-oRed' : charge < 50 ? 'text-oYellow' : 'text-hud-main';
  const chargeBar = charge < 20 ? 'bg-oRed' : charge < 50 ? 'bg-oYellow' : 'bg-oGreen';
  // As the server gives it, else the energy left (nominal capacity in J x state
  // of charge) over the power drawn; null when neither can be told
  const draw = currentBatteryData.voltage * Math.abs(currentBatteryData.current);
  const hoursLeft = currentBatteryData.timeRemaining ? currentBatteryData.timeRemaining / 3600
    : currentBatteryData.nominalCapacity > 0 && draw > 0 ? currentBatteryData.nominalCapacity * charge / 100 / draw / 3600 : null;

  return (
    <div className="flex flex-col h-full bg-rightPaneBg overflow-hidden">
      {/* Tab Navigation - Tesla Style */}
      <div className="flex border-b border-hud bg-hud-bg overflow-x-auto scrollbar-hide">
        {[
          { id: 'battery', label: t('battery.energy'), icon: faLeaf },
          { id: 'graph', label: t('battery.usage'), icon: faChartLine },
          { id: 'performance', label: t('battery.perf'), icon: faGaugeHigh },
          { id: 'rpi', label: t('battery.rpi'), icon: faMicrochip }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 py-3 px-3 whitespace-nowrap text-caption font-semibold uppercase flex items-center justify-center transition-all duration-500 ${
              activeTab === tab.id
                ? 'text-oGreen border-b-2 border-oGreen bg-hud-bg'
                : 'text-hud-secondary hover:text-hud-main tesla-hover'
            }`}
          >
            <FontAwesomeIcon icon={tab.icon} className="mr-2" />
            {tab.label}
          </button>
        ))}
      </div>
      
      <div className="flex-1 flex flex-col min-h-0">
        <AnimatePresence mode="wait">
          {activeTab === 'battery' && (
            <motion.div 
              key="battery"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              className="p-4 flex flex-col flex-1 min-h-0 overflow-auto scrollbar-hide"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-label font-semibold text-hud-main uppercase tracking-[0.2em] flex items-center">
                  <div className="w-2 h-2 rounded-full bg-oGreen mr-3 animate-soft-pulse" />
                  {t('battery.powerGridStatus')}
                  <button 
                    className="ml-4 bg-hud-elevated rounded-full w-7 h-7 flex items-center justify-center text-hud-secondary tesla-hover focus:outline-none border border-hud shadow-soft"
                    onClick={() => setShowBatteryDetails(!showBatteryDetails)}
                    aria-label={t('battery.batteryDetails')}
                  >
                    <FontAwesomeIcon icon={faQuestionCircle} className="text-xs" />
                  </button>
                </h2>
                
                <select 
                  className="bg-hud-elevated px-4 py-1.5 rounded-sm text-hud-main text-caption font-semibold uppercase border border-hud focus:outline-none tesla-hover transition-all duration-500 shadow-soft"
                  value={selectedBattery}
                  onChange={(e) => {
                    // Don't mix two batteries' samples in the same graph
                    setBatteryHistory(emptyBatteryHistory());
                    setSelectedBattery(e.target.value);
                  }}
                >
                  {availableBatteries.map((battery) => (
                    <option key={battery.id} value={battery.id} className="bg-leftPaneBg text-hud-main">
                      {t(battery.nameKey)}
                    </option>
                  ))}
                </select>
              </div>
              
              <AnimatePresence>
                {showBatteryDetails && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="tesla-card mb-4 relative overflow-hidden "
                  >
                    <button 
                      className="absolute top-2 right-3 text-hud-secondary hover:text-hud-main font-semibold text-value"
                      onClick={() => setShowBatteryDetails(false)}
                      aria-label="Close details"
                    >
                      ×
                    </button>
                    <div className="text-hud-secondary text-caption font-semibold mb-4 uppercase tracking-widest">{t('battery.batterySpecs')}</div>
                    <div className="grid grid-cols-2 gap-4">
                      {[
                        { label: t('battery.identifier'), value: currentBatteryData.name },
                        { label: t('battery.chemistry'), value: currentBatteryData.chemistry },
                        { label: t('battery.manufacturer'), value: currentBatteryData.manufacturer },
                        { label: t('battery.position'), value: currentBatteryData.location },
                        { label: t('battery.busLink'), value: currentBatteryData.associatedBus },
                        { label: t('battery.condition'), value: currentBatteryData.stateOfHealth ? `${(currentBatteryData.stateOfHealth * 100).toFixed(0)}%` : null }
                      ].map((item, idx) => (
                        <div key={idx} className="flex flex-col">
                          <div className="text-caption text-hud-muted uppercase font-semibold tracking-widest mb-0.5">{item.label}</div>
                          <div className="text-caption text-hud-main font-semibold truncate uppercase gliding-value">{item.value || 'N/A'}</div>
                        </div>
                      ))}
                    </div>

                    {/* Capacity information if available */}
                    {(currentBatteryData.nominalCapacity || currentBatteryData.actualCapacity || currentBatteryData.remainingCapacity) && (
                      <div className="mt-4 pt-3 border-t border-hud">
                        <div className="text-hud-muted text-caption font-semibold mb-2 uppercase tracking-widest">{t('battery.energyCapacity')}</div>
                        <div className="grid grid-cols-3 gap-3">
                          {[
                            { label: t('battery.nominal'), value: currentBatteryData.nominalCapacity },
                            { label: t('battery.actual'), value: currentBatteryData.actualCapacity },
                            { label: t('battery.remaining'), value: currentBatteryData.remainingCapacity }
                          ].map((cap, idx) => (
                            <div key={idx} className="bg-hud-bg p-2 rounded text-center tesla-hover">
                              <div className="text-caption text-hud-secondary uppercase font-semibold mb-1">{cap.label}</div>
                              <div className="text-caption text-hud-main font-semibold gliding-value">{cap.value ? `${(cap.value / 3600).toFixed(1)} Wh` : 'N/A'}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
              
              <div className="space-y-4">
                <div className="tesla-card">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-caption font-semibold uppercase tracking-widest text-hud-secondary">{t('battery.gridNodeStatus')}</div>
                      <div className={`mt-1 text-hero font-medium tabular-nums ${chargeColor}`}>
                        {hasBattery ? currentBatteryData.stateOfCharge.toFixed(0) : '--'}
                        <span className="text-value text-hud-secondary ml-1">%</span>
                      </div>
                    </div>
                    {hasBattery && (
                      <div className="text-right">
                        <span className={`inline-block px-3 py-1 rounded-full text-caption font-semibold ${isCharging ? 'bg-oGreen/15 text-oGreen' : 'bg-hud-elevated text-hud-secondary'}`}>
                          {isCharging ? t('battery.systemInflow') : t('battery.systemOutflow')}
                        </span>
                        {hoursLeft !== null && !isCharging && (
                          <div className="mt-3">
                            <div className="text-caption text-hud-muted">{t('battery.autonomy')}</div>
                            <div className="text-value font-semibold tabular-nums text-hud-main">{hoursLeft < 48 ? `${hoursLeft.toFixed(1)} h` : `${Math.round(hoursLeft / 24)} d`}</div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  {/* The two ends that matter: under 20 % critical, under 50 % low */}
                  <div className="relative mt-4 h-3 rounded-full bg-hud-elevated overflow-hidden" role="progressbar"
                    aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(currentBatteryData.stateOfCharge)} aria-label={t('battery.gridNodeStatus')}>
                    <div className={`h-full rounded-full transition-all duration-1000 ${chargeBar}`} style={{ width: `${currentBatteryData.stateOfCharge}%` }} />
                    {[20, 50].map((at) => <span key={at} className="absolute inset-y-0 w-px bg-hud-track" style={{ left: `${at}%` }} />)}
                  </div>
                  <div className="relative mt-1 h-4 text-caption tabular-nums text-hud-muted">
                    {[20, 50].map((at) => <span key={at} className="absolute -translate-x-1/2" style={{ left: `${at}%` }}>{at} %</span>)}
                  </div>
                </div>

                <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
                  {[
                    { key: 'voltage', label: t('battery.voltageNode'), value: currentBatteryData.voltage.toFixed(1), unit: 'V', color: 'var(--color-oBlue)' },
                    { key: 'current', label: t('battery.amperageLoad'), value: signed(currentBatteryData.current, 1), unit: 'A', color: 'var(--color-oYellow)' },
                    { key: 'power', label: t('battery.gridOutput'), value: signed(currentBatteryData.power, 0), unit: 'W', color: 'var(--color-oGreen)' },
                  ].map((stat) => (
                    <div key={stat.key} className="tesla-card">
                      <div className="text-caption font-semibold uppercase tracking-widest text-hud-secondary">{stat.label}</div>
                      <div className="mt-1 text-value font-semibold tabular-nums text-hud-main">
                        {hasBattery ? stat.value : '--'}<span className="text-label text-hud-secondary ml-1">{stat.unit}</span>
                      </div>
                      <div className="mt-3">
                        <Sparkline fluid endDot height={44} color={stat.color} values={batteryHistory.map((sample) => sample[stat.key])} />
                      </div>
                      <div className="mt-1 text-caption text-hud-muted">{t('battery.lastMinute')}</div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'graph' && (
            <motion.div 
              key="graph"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              className="p-4 flex flex-col flex-1 min-h-0"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-label font-semibold text-hud-main uppercase tracking-[0.2em] flex items-center">
                  <div className="w-2 h-2 rounded-full bg-oBlue mr-3 animate-soft-pulse" />
                  {t('battery.telemetryHistory')}
                </h2>
                <div className="flex bg-hud-elevated rounded-sm p-1 border border-hud shadow-soft">
                  {['voltage', 'current', 'soc'].map((view) => (
                    <button
                      key={view}
                      onClick={() => setActiveView(view)}
                      className={`px-4 py-1 rounded-sm text-caption font-semibold uppercase transition-all duration-500 ${
                        activeView === view ? 'bg-oBlue text-hud-main shadow-lg shadow-oBlue/20' : 'text-hud-secondary hover:text-hud-main tesla-hover'
                      }`}
                    >
                      {view === 'soc' ? 'SOC %' : view}
                    </button>
                  ))}
                </div>
              </div>
              
              <div className="flex-1 tesla-card min-h-[220px] ">
                <LineChart 
                  data={batteryHistory}
                  dataKey={activeView === 'soc' ? 'stateOfCharge' : activeView}
                  color={activeView === 'voltage' ? 'var(--color-oBlue)' : activeView === 'current' ? 'var(--color-oYellow)' : 'var(--color-oGreen)'}
                  unit={activeView === 'voltage' ? 'V' : activeView === 'current' ? 'A' : '%'}
                  scale={batteryScales[activeView]}
                />
              </div>
            </motion.div>
          )}

          {activeTab === 'performance' && (
            <motion.div 
              key="performance"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              className="p-4 flex flex-col flex-1 min-h-0 overflow-auto scrollbar-hide"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-label font-semibold text-hud-main uppercase tracking-[0.2em] flex items-center">
                  <div className="w-2 h-2 rounded-full bg-oGreen mr-3 animate-soft-pulse" />
                  {t('battery.systemDiagnostic')}
                </h2>
                <div className="flex bg-hud-elevated rounded-sm p-1 border border-hud shadow-soft">
                  {['fps', 'ms', 'memory'].map((view) => (
                    <button
                      key={view}
                      onClick={() => setActivePerformanceView(view)}
                      className={`px-4 py-1 rounded-sm text-caption font-semibold uppercase transition-all duration-500 ${
                        activePerformanceView === view ? 'bg-oBlue text-hud-main shadow-lg shadow-oBlue/20' : 'text-hud-secondary hover:text-hud-main tesla-hover'
                      }`}
                    >
                      {view}
                    </button>
                  ))}
                </div>
              </div>
              
              <div className="flex-1 tesla-card min-h-[200px] mb-6 ">
                <LineChart 
                  data={performanceHistory}
                  dataKey={activePerformanceView}
                  color={'var(--color-oBlue)'}
                  unit={activePerformanceView === 'fps' ? '' : activePerformanceView === 'ms' ? 'ms' : 'MB'}
                  scale={performanceScales[activePerformanceView]}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="tesla-card tesla-hover ">
                  <div className="text-caption text-hud-muted font-semibold uppercase mb-4 tracking-[0.2em] opacity-60">{t('battery.graphicsEngine')}</div>
                  <div className="flex justify-between items-center text-caption font-semibold text-hud-main uppercase mb-3">
                    <span className="text-hud-secondary tracking-widest">{t('battery.drawCalls')}</span>
                    <span className="gliding-value">{performanceHistory[performanceHistory.length-1].drawCalls}</span>
                  </div>
                  <div className="flex justify-between items-center text-caption font-semibold text-hud-main uppercase">
                    <span className="text-hud-secondary tracking-widest">{t('battery.geometry')}</span>
                    <span className="gliding-value">{(performanceHistory[performanceHistory.length-1].triangles / 1000).toFixed(1)}k poly</span>
                  </div>
                </div>
                <div className="tesla-card tesla-hover ">
                  <div className="text-caption text-hud-muted font-semibold uppercase mb-4 tracking-[0.2em] opacity-60">{t('battery.memoryManagement')}</div>
                  <div className="flex justify-between items-center text-caption font-semibold text-hud-main uppercase mb-3">
                    <span className="text-hud-secondary tracking-widest">{t('battery.jsHeap')}</span>
                    <span className="gliding-value">{performanceHistory[performanceHistory.length-1].memory} MB</span>
                  </div>
                  <div className="flex justify-between items-center text-caption font-semibold text-hud-main uppercase">
                    <span className="text-hud-secondary tracking-widest">{t('battery.vramTextures')}</span>
                    <span className="gliding-value">{performanceHistory[performanceHistory.length-1].textures} units</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'rpi' && (
            <motion.div
              key="rpi"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="flex-1 flex flex-col min-h-0"
            >
              <RaspberryPiTab />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default BatteryMonitor;