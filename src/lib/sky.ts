import type { SkyKind } from '@/effects/sky';

/**
 * A prototype, off unless a build sets it: `stars`, `snow`, or `season` for snow around the holidays
 * and stars the rest of the year.
 */
export const SKY = process.env.NEXT_PUBLIC_SKY;

/** Snow from 1 December to 6 January. */
export const skyKind = (setting: string, today: Date): SkyKind => {
    if (setting !== 'season') return setting === 'snow' ? 'snow' : 'stars';
    const [month, day] = [today.getMonth() + 1, today.getDate()];
    return month === 12 || (month === 1 && day <= 6) ? 'snow' : 'stars';
};
