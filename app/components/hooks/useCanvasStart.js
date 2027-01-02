import { useEffect, useRef, useState } from 'react';

// Started, the 3D takes the size of its box at once. Loading the boat comes after
const START_MS = 5000;
// What a canvas measures until somebody draws on it
const UNTOUCHED = { width: 300, height: 150 };

/**
 * The 3D library now and then never starts, without an error: seen on the
 * Raspberry Pi as its browser opens, and the view stayed empty until a reload.
 * A canvas nobody has drawn on by then is made again.
 *
 * @returns {[React.RefObject, number]} ref of the box around the canvas, key of the canvas
 */
const useCanvasStart = () => {
    const box = useRef(null);
    const [attempt, setAttempt] = useState(0);
    useEffect(() => {
        const id = setInterval(() => {
            const canvas = box.current?.querySelector('canvas');
            if (!canvas || !box.current.clientWidth || !box.current.clientHeight) return;
            if (canvas.width !== UNTOUCHED.width || canvas.height !== UNTOUCHED.height) clearInterval(id);
            else setAttempt((n) => n + 1);
        }, START_MS);
        return () => clearInterval(id);
    }, [attempt]);
    return [box, attempt];
};

export default useCanvasStart;
