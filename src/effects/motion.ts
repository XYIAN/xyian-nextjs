export type Motion = 'full' | 'still';

const KEY = 'motion';
const REDUCED = '(prefers-reduced-motion: reduce)';

/**
 * Runs in <head>, before anything is drawn, so a visitor who wants no motion never sees any.
 * Storage can be blocked, and then the system setting decides.
 */
export const MOTION_SCRIPT = `(function(){var m;try{m=localStorage.getItem('${KEY}')}catch(e){}document.documentElement.dataset.motion=m==='still'||m==='full'?m:matchMedia('${REDUCED}').matches?'still':'full'})()`;

const chosen = (): Motion | null => {
    try {
        const value = localStorage.getItem(KEY);
        return value === 'still' || value === 'full' ? value : null;
    } catch {
        return null;
    }
};

const apply = (motion: Motion) => {
    document.documentElement.dataset.motion = motion;
};

export const getMotion = (): Motion =>
    document.documentElement.dataset.motion === 'still' ? 'still' : 'full';

/** The visitor's own choice. It outranks the system setting and is remembered. */
export const setMotion = (motion: Motion) => {
    try {
        localStorage.setItem(KEY, motion);
    } catch {
        // Storage is blocked: the choice lasts until the page is reloaded.
    }
    apply(motion);
};

/** Calls back whenever motion is switched on or off, by whatever means. */
export const onMotionChange = (callback: () => void) => {
    const observer = new MutationObserver(callback);
    observer.observe(document.documentElement, { attributeFilter: ['data-motion'] });
    return () => observer.disconnect();
};

/** Keeps up with the system setting, until the visitor chooses, and with a choice made in another tab. */
export const followMotionSettings = () => {
    const system = matchMedia(REDUCED);
    const follow = () => apply(chosen() ?? (system.matches ? 'still' : 'full'));
    const onStorage = ({ key }: StorageEvent) => {
        // The key is null when all storage was cleared.
        if (key === KEY || key === null) follow();
    };
    const onSystem = () => {
        if (!chosen()) follow();
    };
    system.addEventListener('change', onSystem);
    window.addEventListener('storage', onStorage);
    return () => {
        system.removeEventListener('change', onSystem);
        window.removeEventListener('storage', onStorage);
    };
};
