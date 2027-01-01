'use client';

import { useEffect, useRef } from 'react';
import { startWarp } from '@/effects/warp';

/** What is behind the sign-in card, whatever the card says: the stars, which start once. */
const PortalSignShell = ({ children }: { children: React.ReactNode }) => {
    const sky = useRef<HTMLCanvasElement>(null);

    useEffect(() => startWarp(sky.current!), []);

    return (
        <div className='portal-sign'>
            <canvas ref={sky} className='portal-sign__sky' aria-hidden='true' />
            {children}
        </div>
    );
};

export default PortalSignShell;
