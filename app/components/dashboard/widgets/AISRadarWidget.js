'use client';
import React, { useMemo, useState, useCallback } from 'react';
import { useAIS } from '../../3dview/ais/AISContext';
import useColregs from '../../hooks/useColregs';
import useTheme from '../../theme/useTheme';
import { useSignalKPath } from '../../hooks/useSignalK';
import configService from '../../settings/ConfigService';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTowerBroadcast, faShip, faLocationDot } from '@fortawesome/free-solid-svg-icons';
import BaseWidget from './BaseWidget';
import { useTranslation } from 'react-i18next';
import { atonKind } from '../../3dview/seamarks/aisAton';
import { buoyageAt, lateralColours } from '../../3dview/seamarks/buoyage';

const RADAR_RANGES = [0.5, 1, 2, 5, 10, 20];
const NM = 1852;
// Side of the scope's viewBox, in its units: the outer ring (160) and a margin
const VIEW = 172;
// The automatic range: the smallest one that shows the vessels to watch and
// this many of the nearest others
const AUTO_TARGETS = 8;
const MAX_DOTS = 60;
const MAX_ROWS = 6;

/**
 * A place for each name beside its dot, right, left, above or below, clear of
 * the other names and dots; none rather than one over another (the list under
 * the scope names the nearest). In units of the 200-wide scope, `font` the
 * height of the letters.
 */
const placeLabels = (points, font, isHazard) => {
  const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const taken = [{ x: 95, y: 94, w: 10, h: 12 }, 
    ...[60, 20].map((y) => ({ x: 101, y, w: font * 3.6, h: font * 1.2 })),
    ...points.map(({ x, y, target }) => { const r = isHazard(target) ? 4 : 1.8; return { x: x - r, y: y - r, w: 2 * r, h: 2 * r }; })];
  return points.map((point) => {
    const text = point.target.name.length > 12 ? `${point.target.name.slice(0, 11)}…` : point.target.name;
    const w = text.length * font * 0.72;
    const box = [
      { x: point.x + 4.6, y: point.y - font / 2 }, { x: point.x - 4.6 - w, y: point.y - font / 2 },
      { x: point.x - w / 2, y: point.y - font - 4.4 }, { x: point.x - w / 2, y: point.y + 4.4 },
    ].map((at) => ({ ...at, w, h: font })).find((b) => b.x > 12 && b.x + b.w < 188 && !taken.some((other) => hit(b, other)));
    if (box) taken.push(box);
    return { ...point, text, box };
  });
};

// Colour of an aid to navigation on the scope, from its AIS type and the buoyage region
const ATON_COLOURS = { cardinal: '#f2c200', isolated_danger: '#e0483a', safe_water: '#f0f0f0', special_purpose: '#f2c200', station: '#8a9097' };
const atonColour = ({ atonType, latitude, longitude }) => {
  const { kind, category = '' } = atonKind(atonType);
  if (kind === 'lateral') return lateralColours(category, buoyageAt(latitude, longitude))[0] === 'green' ? '#1fae5b' : '#e0483a';
  return ATON_COLOURS[kind] || ATON_COLOURS.station;
};

const AISRadarWidget = React.memo(() => {
  const { t } = useTranslation();
  // Every positioned target (not only the ones close enough for the 3D view),
  // so the 10 and 20 NM ranges actually show something
  const { targets, atons } = useAIS();
  const { statuses } = useColregs({ always: true });
  const { scene, id: themeId } = useTheme();
  const [chosenRange, setRadarRange] = useState(null); // nautical miles, null: automatic
  const autoRange = useMemo(() => {
    const far = (list) => Math.max(0, ...list.map((v) => v.distanceMeters));
    const byDistance = targets.filter((v) => v.distanceMeters).sort((a, b) => a.distanceMeters - b.distanceMeters);
    const watched = byDistance.filter((v) => statuses[v.mmsi] === 'giveWay' || statuses[v.mmsi] === 'yields');
    const needed = Math.max(far(byDistance.slice(0, AUTO_TARGETS)), far(watched)) / NM;
    return RADAR_RANGES.find((range) => range >= needed) ?? RADAR_RANGES[RADAR_RANGES.length - 1];
  }, [targets, statuses]);
  const radarRange = chosenRange ?? autoRange;
  const debugMode = configService.get('debugMode');

  // Names of 11 px whatever room the scope gets, in units of its viewBox
  const [font, setFont] = useState(5);
  const scopeRef = useCallback((el) => {
    if (!el) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      const side = Math.min(entry.contentRect.width, entry.contentRect.height);
      if (side > 0) setFont(Math.min(9, Math.max(4, Math.round(11 / side * VIEW * 10) / 10)));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleRadarWheel = useCallback((e) => {
    e.preventDefault();
    const index = RADAR_RANGES.indexOf(radarRange) + Math.sign(e.deltaY);
    setRadarRange(RADAR_RANGES[Math.max(0, Math.min(RADAR_RANGES.length - 1, index))]);
  }, [radarRange]);

  // Use specialized hooks for better performance
  const myPosition = useSignalKPath('navigation.position');
  const headingTrue = useSignalKPath('navigation.headingTrue');
  const headingMagnetic = useSignalKPath('navigation.headingMagnetic');
  const myCog = useSignalKPath('navigation.courseOverGroundTrue');
  // Radians, as published by SignalK — never mix with the degree bearings below.
  // Same fallback order as the 3D AIS view so both scopes rotate identically.
  const myHeading = headingTrue ?? headingMagnetic ?? myCog ?? 0;
  
  const aisData = useMemo(() => {
    if (!targets.length || !myPosition) {
      return [];
    }

    return targets
      .filter(vessel => vessel.distanceMeters && vessel.distanceMeters <= radarRange * 1852)
      .map(vessel => {
        const distanceNM = vessel.distanceMeters / 1852;
        // True bearing from East/North scene offsets (sceneZ points South)
        const trueBearing = (Math.atan2(vessel.sceneX, -vessel.sceneZ) * 180 / Math.PI + 360) % 360;
        // Head-up display, like the 3D view: own bow at the top of the scope
        const relativeBearing = (trueBearing - myHeading * 180 / Math.PI + 360) % 360;

        // CPA from the shared AIS store (utils/Collision); null when either
        // vessel's motion is unknown — better no CPA than a fabricated one
        const cpa = vessel.cpaMeters === null ? null : vessel.cpaMeters / 1852;

        return {
          id: vessel.mmsi,
          name: vessel.name || `MMSI ${vessel.mmsi}`,
          distance: distanceNM,
          bearing: relativeBearing,
          type: vessel.shipType || 'unknown',
          cpa,
          tcpa: vessel.tcpaSeconds > 0 ? vessel.tcpaSeconds / 60 : null
        };
      })
      .sort((a, b) => a.distance - b.distance)
      .slice(0, MAX_DOTS);
  }, [targets, radarRange, myPosition, myHeading]);

  // Aids to navigation (AIS message 21) within range, head-up like the targets
  const atonData = useMemo(() => {
    if (!atons.length || !myPosition) return [];
    return atons
      .filter(a => a.distanceMeters !== null && a.distanceMeters <= radarRange * 1852)
      .slice(0, 40)
      .map(a => {
        const trueBearing = (Math.atan2(a.east, a.north) * 180 / Math.PI + 360) % 360;
        return {
          id: a.id,
          name: a.name || `MMSI ${a.mmsi || ''}`,
          distance: a.distanceMeters / 1852,
          bearing: (trueBearing - myHeading * 180 / Math.PI + 360) % 360,
          // Night vision: one red, the shape tells the rest
          colour: themeId === 'night' ? scene.compass : atonColour(a),
          virtual: a.virtual,
        };
      });
  }, [atons, radarRange, myPosition, myHeading, themeId, scene.compass]);

  // Same colours as the 3D view: red we must keep clear, violet it must keep
  // clear of us, orange close without risk of collision, neutral otherwise
  const STATUS_COLOR = { giveWay: scene.vesselDanger, yields: scene.vesselYields, close: scene.vesselClose };
  const getTargetColor = (target) => STATUS_COLOR[statuses[target.id]] || 'var(--hud-text-secondary, #8a9097)';
  const isHazard = (target) => statuses[target.id] === 'giveWay' || statuses[target.id] === 'yields';

  // shipType is the numeric AIS code: ship icon for fishing, cargo and tankers
  const getTargetIcon = (type) => {
    const code = Number(type);
    return code === 30 || (code >= 70 && code <= 89) ? faShip : faLocationDot;
  };

  // Risk of collision first, then the nearest
  const watchList = [...aisData].sort((a, b) => isHazard(b) - isHazard(a) || a.distance - b.distance);

  // Check if we should show data
  const hasData = debugMode || aisData.length > 0 || atonData.length > 0;

  return (
    <BaseWidget
      title={t('widgets.aisTacticalRadar')}
      icon={faTowerBroadcast}
      hasData={hasData}
      noDataMessage={t('widgets.signalLossAIS')}
    >
      {/* Range selector */}
      <div className="absolute top-4 right-4 z-10">
        <select 
          value={chosenRange ?? ''}
          aria-label={t('widgets.range')}
          onChange={(e) => setRadarRange(e.target.value ? Number(e.target.value) : null)}
          className="bg-hud-elevated text-hud-secondary text-caption font-semibold uppercase tracking-widest rounded-sm px-3 py-1 border border-hud shadow-soft focus:outline-none focus:ring-1 focus:ring-oBlue/50 hover:bg-hud-bg hover:text-hud-main transition-all duration-500"
        >
          <option value="">{t('widgets.autoRange')}</option>
          {RADAR_RANGES.map((range) => <option key={range} value={range}>{range} NM</option>)}
        </select>
      </div>
      
      {/* Radar Display */}
      <div className="flex-1 relative min-h-0 max-h-[46dvh] bg-hud-bg rounded-sm overflow-hidden border border-hud shadow-inner mt-2" onWheel={handleRadarWheel}>
        <svg ref={scopeRef} className="w-full h-full p-2 overflow-visible" viewBox={`${100 - VIEW / 2} ${100 - VIEW / 2} ${VIEW} ${VIEW}`}>
          {/* Radar circles */}
          {[1, 2, 3, 4].map(ring => (
            <circle
              key={ring}
              cx="100"
              cy="100"
              r={ring * 20}
              fill="none"
              stroke="var(--color-oBlue)"
              strokeOpacity="0.28"
              strokeWidth="0.5"
            />
          ))}
          
          {/* Radar lines */}
          <line x1="100" y1="20" x2="100" y2="180" stroke="var(--color-oBlue)" strokeOpacity="0.16" strokeWidth="0.5" />
          <line x1="20" y1="100" x2="180" y2="100" stroke="var(--color-oBlue)" strokeOpacity="0.16" strokeWidth="0.5" />
          
          {/* What each ring is worth */}
          {[2, 4].map((ring) => (
            <text key={ring} x="101.5" y={100 - ring * 20 + font} fontSize={font * 0.9} fill="currentColor" className="text-hud-muted">{radarRange * ring / 4} NM</text>
          ))}

          {/* Aids to navigation: a diamond, hollow when virtual */}
          {atonData.map(a => {
            const r = (a.distance / radarRange) * 80;
            const x = 100 + r * Math.cos((a.bearing - 90) * Math.PI / 180);
            const y = 100 + r * Math.sin((a.bearing - 90) * Math.PI / 180);
            return (
              <polygon
                key={a.id}
                points={`${x},${y - 2.6} ${x + 2},${y} ${x},${y + 2.6} ${x - 2},${y}`}
                fill={a.virtual ? 'none' : a.colour}
                stroke={a.colour}
                strokeWidth={a.virtual ? 0.7 : 0.4}
                strokeDasharray={a.virtual ? '1 0.6' : undefined}
                opacity="0.9"
              >
                <title>{a.virtual ? `${a.name} (V-AIS)` : a.name}</title>
              </polygon>
            );
          })}

          {/* AIS targets, the ones at risk drawn and named first */}
          {placeLabels(watchList.map((target) => {
            const distance = (target.distance / radarRange) * 80;
            const angle = (target.bearing - 90) * Math.PI / 180;
            return { target, x: 100 + distance * Math.cos(angle), y: 100 + distance * Math.sin(angle) };
          }), font, isHazard).map(({ target, x, y, text, box }) => {
            const hazard = isHazard(target);
            return (
              <g key={target.id}>
                {hazard && <circle cx={x} cy={y} r="3.6" fill="none" stroke={getTargetColor(target)} strokeWidth="0.6" />}
                <circle cx={x} cy={y} r="1.8" fill={getTargetColor(target)}><title>{target.name}</title></circle>
                {box && (
                  <text x={box.x} y={box.y + font * 0.82} fontSize={font} fill={hazard ? getTargetColor(target) : 'currentColor'}
                    className="font-semibold pointer-events-none text-hud-secondary">{text}</text>
                )}
              </g>
            );
          })}

          {/* Own ship */}
          <polygon
            points="100,95 105,105 100,102 95,105"
            fill="var(--color-oBlue)"
            stroke="currentColor"
            strokeWidth="0.5"
            opacity="0.8"
            className="text-hud-main"
          />
        </svg>
        
        <div className="absolute top-2 left-3 text-caption text-hud-muted pointer-events-none tabular-nums">
          {t('widgets.targets')} {aisData.length}
        </div>
      </div>

      {/* The vessels to watch */}
      {watchList.length > 0 && (
        <table className="mt-3 mb-auto w-full shrink-0 text-caption tabular-nums">
          <thead className="text-hud-muted">
            <tr><th /><th /><th className="font-normal text-right pb-1 pl-4">NM</th><th className="font-normal text-right pb-1 pl-4">CPA</th><th className="font-normal text-right pb-1 pl-4">TCPA</th></tr>
          </thead>
          <tbody>
            {watchList.slice(0, MAX_ROWS).map((target) => (
              <tr key={target.id} className="border-t border-hud">
                <td className="py-1.5 pr-2" style={{ color: getTargetColor(target) }}><FontAwesomeIcon icon={getTargetIcon(target.type)} /></td>
                <td className="py-1.5 font-semibold text-hud-main truncate max-w-0 w-full">{target.name}</td>
                <td className="py-1.5 pl-3 text-right text-hud-secondary">{target.distance.toFixed(target.distance < 1 ? 2 : 1)}</td>
                <td className="py-1.5 pl-4 text-right font-semibold" style={{ color: isHazard(target) ? getTargetColor(target) : undefined }}>{target.cpa === null ? '--' : target.cpa.toFixed(2)}</td>
                <td className="py-1.5 pl-4 text-right text-hud-secondary whitespace-nowrap">{target.tcpa === null ? '--' : target.tcpa < 100 ? `${Math.round(target.tcpa)} min` : '> 99'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </BaseWidget>
  );
});

AISRadarWidget.displayName = 'AISRadarWidget';

export default AISRadarWidget;
