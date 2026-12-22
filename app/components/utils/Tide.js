/**
 * Tide between a known high and low water. Free of React.
 *
 * The pair may be the next two (signalk-tides) or the two around now (the
 * tables in the app): nothing here depends on which.
 */
const HALF_CYCLE_MS = 6.21 * 60 * 60 * 1000;

/** Share of the range covered at `progress` (0–1) between two turns of the tide */
export const tideShare = (progress) => (1 - Math.cos(Math.min(1, Math.max(0, progress)) * Math.PI)) / 2;

/**
 * Alternating high and low waters around the known pair, extrapolated with the
 * average semi-diurnal period (~6h12m).
 */
const buildTideEvents = (highTime, lowTime) => {
  const highMs = highTime.getTime();
  const lowMs = lowTime.getTime();
  const other = (type) => (type === 'high' ? 'low' : 'high');
  const first = highMs < lowMs ? { time: highMs, type: 'high' } : { time: lowMs, type: 'low' };
  const second = highMs < lowMs ? { time: lowMs, type: 'low' } : { time: highMs, type: 'high' };

  // Five half-cycles (~31 h) each side: the known pair can be late in the
  // evening and the curve still has to start at 00:00 (three left it flat
  // until mid-morning)
  const events = [];
  for (let k = 5; k >= 1; k--) events.push({ time: first.time - k * HALF_CYCLE_MS, type: k % 2 ? other(first.type) : first.type });
  events.push(first, second);
  for (let k = 1; k <= 5; k++) events.push({ time: second.time + k * HALF_CYCLE_MS, type: k % 2 ? other(second.type) : second.type });
  return events;
};

/** The turns of the tide before and after a time, null too far from the known pair */
const turnsAround = (time, highTime, lowTime) => {
  const events = buildTideEvents(highTime, lowTime);
  const i = events.findIndex((e) => e.time > time.getTime());
  return i > 0 ? [events[i - 1], events[i]] : null;
};

/** Rising when the next turn of the tide is a high water */
export const isTideRising = (time, highTime, lowTime) => turnsAround(time, highTime, lowTime)?.[1].type === 'high';

/** Height (m) at a time, from the known high and low waters */
export const estimateTideHeight = (highHeight, lowHeight, time, highTime, lowTime) => {
  const turns = turnsAround(time, highTime, lowTime);
  if (!turns) return (highHeight + lowHeight) / 2;
  const [from, to] = turns;
  const share = tideShare((time.getTime() - from.time) / (to.time - from.time));
  const start = from.type === 'high' ? highHeight : lowHeight;
  const end = to.type === 'high' ? highHeight : lowHeight;
  return parseFloat((start + (end - start) * share).toFixed(2));
};
