'use client';

import { useEffect, useRef } from 'react';
import { skyKind } from '@/lib/sky';

const KEEP_CLEAR = 'main :is(h1, h2, h3, h4, h5, h6, p, a, img), .site-footer button';

/** Slow stars or snow behind a page, clear of its text. Decoration only. */
const Sky = () => {
    const canvas = useRef<HTMLCanvasElement>(null);
    useEffect(() => {
        let stop = () => {};
        let gone = false;
        // Loaded on demand, so the page doesn't wait for a decoration.
        import('@/effects/sky').then(({ startSky }) => {
            if (gone || !canvas.current) return;
            stop = startSky(canvas.current, { kind: skyKind(new Date()), avoid: KEEP_CLEAR });
        }).catch(() => {
            // The page is complete without its sky.
        });
        return () => {
            gone = true;
            stop();
        };
    }, []);
    return <canvas ref={canvas} className='sky' aria-hidden='true' />;
};

export default Sky;
