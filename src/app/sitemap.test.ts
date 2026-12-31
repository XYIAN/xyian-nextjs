import { describe, expect, it } from 'vitest';
import { PROJECT_LIST } from '@/constants/projectList';
import { projectHref } from '@/lib/projects';
import robots from './robots';
import sitemap from './sitemap';

describe('sitemap', () => {
    const urls = sitemap().map((entry) => entry.url);

    it('uses absolute https URLs with no duplicates', () => {
        expect(urls.every((url) => new URL(url).origin === 'https://xyian.com')).toBe(true);
        expect(new Set(urls).size).toBe(urls.length);
    });

    it('includes the main pages and every project page', () => {
        expect(urls).toEqual(
            expect.arrayContaining([
                'https://xyian.com',
                'https://xyian.com/projectGallery',
                ...PROJECT_LIST.map((p) => `https://xyian.com${projectHref(p)}`),
            ])
        );
    });

    it('leaves out the pages that only some builds have', () => {
        expect(urls.filter((url) => /\/(portal|showcase)/.test(url))).toEqual([]);
    });
});

describe('robots', () => {
    it('allows crawling and points at the sitemap', () => {
        expect(robots()).toMatchObject({
            rules: { userAgent: '*', allow: '/' },
            sitemap: 'https://xyian.com/sitemap.xml',
        });
    });
});
