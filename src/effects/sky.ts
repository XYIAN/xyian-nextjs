export type SkyKind = 'stars' | 'snow';

export interface SkyOptions {
    kind: SkyKind;
    /** Pictures, and elements with text, that the sky keeps clear of. */
    avoid: string;
}

interface Speck {
    x: number;
    y: number;
    size: number;
    /** Pixels a second. */
    dx: number;
    dy: number;
    alpha: number;
    /** How far it swings from side to side, and where in the swing it starts. */
    sway: number;
    phase: number;
}

const FADE = 24; // Specks fade out over this many pixels before they reach what is kept clear.

const between = (low: number, high: number) => low + Math.random() * (high - low);

/** `fps`: only as many frames as the speed needs, since each one redraws the canvas. */
const KINDS: Record<SkyKind, { fps: number; areaPerSpeck: number; most: number; create: () => Omit<Speck, 'x' | 'y'> }> = {
    stars: {
        fps: 12, // Half a pixel a frame at most.
        areaPerSpeck: 7000,
        most: 160,
        create: () => {
            const near = Math.random();
            // The near ones are larger, brighter and faster.
            return { size: 0.5 + near, dx: -1.5 - near * 4.5, dy: 0, alpha: 0.25 + near * 0.55, sway: 0, phase: 0 };
        },
    },
    snow: {
        fps: 24,
        areaPerSpeck: 9000,
        most: 130,
        create: () => {
            const near = Math.random();
            return {
                size: 1 + near * 1.8,
                dx: between(-4, 4),
                dy: 14 + near * 26,
                alpha: 0.3 + near * 0.5,
                sway: between(4, 14),
                phase: between(0, Math.PI * 2),
            };
        },
    },
};

/**
 * A slow sky on a canvas that fills its box. It draws in the canvas's CSS `color`, stops in a hidden
 * tab, and is empty while motion is off (`data-motion` on <html>). Returns a function that stops it.
 */
export const startSky = (canvas: HTMLCanvasElement, { kind, avoid }: SkyOptions) => {
    const context = canvas.getContext('2d');
    if (!context) return () => {};

    const { fps, areaPerSpeck, most, create } = KINDS[kind];
    const specks: Speck[] = [];
    let kept: DOMRect[] = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let previous = 0;
    let clock = 0;
    let looked = 0;

    const findKept = () => {
        looked = performance.now();
        const { left, top } = canvas.getBoundingClientRect();
        kept = [...document.querySelectorAll(avoid)]
            .flatMap((element) => {
                if (element instanceof HTMLImageElement) return [element.getBoundingClientRect()];
                const range = document.createRange();
                range.selectNodeContents(element);
                return [...range.getClientRects()];
            })
            .map((r) => new DOMRect(r.x - left, r.y - top, r.width, r.height));
    };

    const measure = () => {
        const scale = Math.min(window.devicePixelRatio || 1, 1.5);
        const before = { width, height };
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        // Setting a canvas's size clears it, so only when it changed.
        if (width !== before.width || height !== before.height) {
            canvas.width = Math.round(width * scale);
            canvas.height = Math.round(height * scale);
            context.setTransform(scale, 0, 0, scale, 0, 0);
            // Keep the sky that is there, and only fit it to the new size: a phone does this on every scroll.
            const count = Math.min(most, Math.round((width * height) / areaPerSpeck));
            specks.length = Math.min(specks.length, count);
            while (specks.length < count) specks.push({ x: between(0, width), y: between(0, height), ...create() });
        }
        context.fillStyle = getComputedStyle(canvas).color;
        findKept();
        if (frame) draw(0);
    };

    /** 0 on text or a picture, 1 when well clear of it. */
    const clearance = (x: number, y: number, size: number) =>
        kept.reduce((least, r) => {
            const away = Math.max(r.left - x, x - r.right, r.top - y, y - r.bottom) - size - 2; // Its soft edge reaches a little further.
            return Math.min(least, Math.max(0, away / FADE));
        }, 1);

    // One pixel over, because the canvas's own size is rounded up.
    const clear = () => context.clearRect(0, 0, width + 1, height + 1);

    const draw = (seconds: number) => {
        clock += seconds;
        clear();
        for (const speck of specks) {
            const edge = speck.size + speck.sway;
            const wrap = (value: number, size: number) =>
                value < -edge ? size + edge : value > size + edge ? -edge : value;
            speck.x = wrap(speck.x + speck.dx * seconds, width);
            speck.y = wrap(speck.y + speck.dy * seconds, height);
            const x = speck.x + Math.sin(clock * 0.6 + speck.phase) * speck.sway;
            const alpha = speck.alpha * clearance(x, speck.y, speck.size);
            if (alpha <= 0) continue;
            context.globalAlpha = alpha;
            context.beginPath();
            context.arc(x, speck.y, speck.size, 0, Math.PI * 2);
            context.fill();
        }
    };

    const tick = (now: number) => {
        frame = requestAnimationFrame(tick);
        const passed = now - previous;
        if (passed < 1000 / fps - 1) return;
        previous = now;
        // Text can move without anything saying so, for example when a visitor widens its spacing.
        if (now - looked > 1000) findKept();
        // After a pause, carry on from here instead of jumping ahead.
        draw(Math.min(passed, 200) / 1000);
    };

    const update = () => {
        cancelAnimationFrame(frame);
        frame = 0;
        const still = document.documentElement.dataset.motion === 'still';
        if (still) clear();
        if (!still && !document.hidden) frame = requestAnimationFrame(tick);
    };

    const resize = new ResizeObserver(measure);
    resize.observe(canvas);
    resize.observe(document.body);
    const motion = new MutationObserver(update);
    motion.observe(document.documentElement, { attributeFilter: ['data-motion'] });
    document.addEventListener('visibilitychange', update);
    window.addEventListener('scroll', findKept, { passive: true });
    measure();
    update();

    return () => {
        cancelAnimationFrame(frame);
        resize.disconnect();
        motion.disconnect();
        document.removeEventListener('visibilitychange', update);
        window.removeEventListener('scroll', findKept);
    };
};
