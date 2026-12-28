/** Whether the display is connected to the Signal K server at this moment */
let linked = false;

export const setLinked = (value) => { linked = value; };

export const isLinked = () => linked;
