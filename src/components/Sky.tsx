'use client';

import { useEffect, useRef } from 'react';
import { skyKind } from '@/lib/sky';

const KEEP_CLEAR = 'main :is(h1, h2, h3, h4, h5, h6, p, a, img), .site-footer button';

/** Slow stars or snow behind a page, clear of its text. Decoration only. */
const Sky = ({ setting }: { setting: string }) => {
    const canvas = useRef<HTMLCanvasElement>(null);
    useEffect(() => {
        let stop = () => {};
        let gone = false;
        // Loaded on demand, so visitors download it only while the sky is switched on.
        import('@/effects/sky').then(({ startSky }) => {
            if (gone || !canvas.current) return;
            stop = startSky(canvas.current, { kind: skyKind(setting, new Date()), avoid: KEEP_CLEAR });
        });
        return () => {
            gone = true;
            stop();
        };
    }, [setting]);
    return <canvas ref={canvas} className='sky' aria-hidden='true' />;
};

export default Sky;
