// A jump through the stars, from the star warp on the owner's site, kyledilbeck.com: one path per depth
// layer, and a clock that runs out. Here it fills a canvas that is a page's own background.

import { getMotion, onMotionChange } from './motion';

/** The whole jump, in milliseconds: speed up, cruise, slow down to a stop. */
const UP = 450;
const CRUISE = 950;
const END = 2600;
const LAYERS = 3;
const NEAR = 0.06;
/** Most of a phone's stars are behind what stands in front of them or past its edges, so it gets plenty. */
const FEWEST = 180;
const MOST = 420;
/** How long a streak stays once the stars have stopped, as a speed: the still picture keeps its lines. */
const REST = 0.35;

/** Speed from 0 to 1 at a moment of the jump. Exactly 0 from END on. */
const warpSpeed = (ms: number): number => {
    if (ms <= 0 || ms >= END) return 0;
    if (ms < UP) return (ms / UP) ** 2;
    if (ms < CRUISE) return 1;
    return (1 - (ms - CRUISE) / (END - CRUISE)) ** 3;
};

type Star = { x: number; y: number; z: number };

// Even over the screen at any depth, and never in the middle, where the words are.
const place = (z: number): Star => {
    const angle = Math.random() * Math.PI * 2;
    const reach = 0.08 + Math.random() * 0.92;
    return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach, z };
};

/**
 * Stars that rush for 2.6 seconds and then hold still, so that nothing keeps moving next to words. With
 * motion off they are still from the start. The heads are drawn in the canvas's CSS `color`, the tails in
 * `--fx-glow` and `--fx-glow-2`. Returns a function that stops it.
 */
export const startWarp = (canvas: HTMLCanvasElement): (() => void) => {
    const pen = canvas.getContext('2d');
    if (!pen) return () => {};

    // Made once, and placed as shares of the screen: a resize shows more or fewer, and none jumps.
    const all = Array.from({ length: MOST }, () => place(NEAR + Math.random() * (1 - NEAR)));
    let stars = all;
    let width = 0;
    let height = 0;
    let head = '';
    let tails: string[] = [];
    let speed = 0;
    let frame = 0;
    let start = 0;
    let last = 0;

    const draw = () => {
        const cx = width / 2;
        const cy = height / 2;
        const reach = Math.hypot(cx, cy) * 0.5;
        const streak = Math.max(speed, REST);
        pen.clearRect(0, 0, width, height);
        // Far to near, each layer brighter and thicker: a tail stroke, then its bright head.
        for (let layer = 0; layer < LAYERS; layer++) {
            const from = 1 - layer / LAYERS;
            const to = from - 1 / LAYERS;
            const trails = new Path2D();
            const heads = new Path2D();
            for (const s of stars) {
                if (s.z > from || s.z <= to) continue;
                const near = reach / s.z;
                const far = reach / (s.z + streak * 0.22 * s.z + streak * 0.03);
                const mid = near * 0.75 + far * 0.25;
                trails.moveTo(cx + s.x * far, cy + s.y * far);
                trails.lineTo(cx + s.x * near, cy + s.y * near);
                heads.moveTo(cx + s.x * mid, cy + s.y * mid);
                heads.lineTo(cx + s.x * near + 0.01, cy + s.y * near);
            }
            pen.lineWidth = 1 + layer * 0.7;
            pen.globalAlpha = 0.45 + layer * 0.2;
            pen.strokeStyle = tails[layer % tails.length];
            pen.stroke(trails);
            pen.strokeStyle = head;
            pen.stroke(heads);
        }
    };

    const size = () => {
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        // More pixels than this cost time and cannot be seen in a moving streak.
        const scale = Math.min(window.devicePixelRatio || 1, 1.5);
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        pen.setTransform(scale, 0, 0, scale, 0, 0);
        pen.lineCap = 'round';
        stars = all.slice(0, Math.round(Math.min(MOST, Math.max(FEWEST, (width * height * 260) / 1e6))));
        const style = getComputedStyle(canvas);
        head = style.color;
        tails = ['--fx-glow', '--fx-glow-2'].map((name) => style.getPropertyValue(name).trim() || head);
        draw();
    };

    const stop = () => {
        cancelAnimationFrame(frame);
        frame = 0;
        speed = 0;
    };

    const tick = (now: number) => {
        // Real time decides when it ends, however slow the device. A pause must not become a leap, though.
        const step = Math.min(now - last, 50);
        last = now;
        speed = warpSpeed(Math.max(1, now - start));
        for (const s of stars) {
            s.z -= speed * step * 0.00075;
            if (s.z <= NEAR) Object.assign(s, place(1));
        }
        draw();
        frame = speed > 0 ? requestAnimationFrame(tick) : 0;
    };

    size();
    if (getMotion() === 'full') {
        start = last = performance.now();
        frame = requestAnimationFrame(tick);
    }

    const forget = onMotionChange(() => {
        if (getMotion() === 'full' || !frame) return;
        stop();
        draw();
    });
    window.addEventListener('resize', size);

    return () => {
        forget();
        window.removeEventListener('resize', size);
        stop();
    };
};
