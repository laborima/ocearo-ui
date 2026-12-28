// A server that restarts or a tablet that wakes up is back within that time
export const LOST_MS = 10000;

/**
 * Tells when a display that had the server, or a position, no longer has it:
 * its alarms and its collision watch are then blind, which nothing else shows.
 * A display that never had them says nothing: there is no GPS, or it starts.
 */
export const createLossWatch = () => {
    let hadLink = false;
    let hadPosition = false;
    let linkLostAt = null;
    let positionLostAt = null;

    /**
     * @param {{ linked: boolean, position: boolean, alongside: boolean }} state
     * @param {number} now
     * @returns {null|'link'|'position'} the lost link takes the position with it
     */
    return ({ linked, position, alongside }, now) => {
        if (linked) {
            hadLink = true;
            linkLostAt = null;
        } else if (hadLink) linkLostAt ??= now;

        if (position) hadPosition = true;
        if (position || !linked || alongside || !hadPosition) positionLostAt = null;
        else positionLostAt ??= now;

        const lost = (since) => since !== null && now - since >= LOST_MS;
        return lost(linkLostAt) ? 'link' : lost(positionLostAt) ? 'position' : null;
    };
};
