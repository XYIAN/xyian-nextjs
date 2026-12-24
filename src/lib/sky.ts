import type { SkyKind } from '@/effects/sky';

/** Snow from 1 December to 6 January, stars the rest of the year. */
export const skyKind = (today: Date): SkyKind => {
    const [month, day] = [today.getMonth() + 1, today.getDate()];
    return month === 12 || (month === 1 && day <= 6) ? 'snow' : 'stars';
};
