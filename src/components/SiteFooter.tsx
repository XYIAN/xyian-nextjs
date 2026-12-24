'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { followMotionSettings, getMotion, onMotionChange, setMotion } from '@/effects/motion';

/** The foot of every page: one button that stills all motion, or brings it back. */
export const SiteFooter = () => {
    const still = useSyncExternalStore(onMotionChange, getMotion, () => 'full') === 'still';
    useEffect(followMotionSettings, []);

    return (
        <footer className='site-footer'>
            <button type='button' className='motion-toggle' onClick={() => setMotion(still ? 'full' : 'still')}>
                <i className={`pi ${still ? 'pi-play' : 'pi-pause'}`} aria-hidden='true' />
                {still ? 'Turn motion on' : 'Stop all motion'}
            </button>
        </footer>
    );
};
