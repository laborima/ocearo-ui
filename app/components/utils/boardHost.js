const PRIVATE_IP = /^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/;

/** Whether a host is on board (this machine or the local network), not on the internet */
export const isBoardHost = (hostname) => !hostname.includes('.') // localhost, a bare name, IPv6
    || PRIVATE_IP.test(hostname)
    || /\.(local|lan|home|internal|localhost)$/.test(hostname);
