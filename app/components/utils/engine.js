/** Whether an engine turns: any instance under `propulsion.`, by its state or its revolutions (Hz) */
export const isEngineRunning = (values) => Object.entries(values ?? {}).some(([path, value]) =>
    /^propulsion\.[^.]+\.revolutions$/.test(path) ? Number(value) > 0.5
        : /^propulsion\.[^.]+\.state$/.test(path) && value === 'started');
