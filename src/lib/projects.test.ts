import { describe, expect, it } from 'vitest';
import { FOUNDER_STORY } from '@/constants/about';
import { PROJECT_LIST } from '@/constants/projectList';
import { SITE } from '@/constants/site';
import {
    filterProjects,
    getProjectBySlug,
    projectDate,
    projectHref,
    projectSlug,
} from './projects';

describe('projectDate', () => {
    it('says when a project is older than the company', () => {
        expect(projectDate({ year: 2023 })).toBe('2023, before XYIAN was founded');
        expect(projectDate({ year: 2024 })).toBe('2024');
    });

    it('uses the year the founder story tells', () => {
        expect(FOUNDER_STORY).toContain(`founded XYIAN Software in ${SITE.foundedYear}`);
    });
});

describe('projectSlug', () => {
    it.each([
        ['XYIAN Software', 'xyian-software'],
        ['  Looks   Delivered ', 'looks-delivered'],
        ['AI & ML: v2!', 'ai-ml-v2'],
    ])('slugifies %j as %j', (title, slug) => {
        expect(projectSlug(title)).toBe(slug);
    });
});

describe('project routing', () => {
    it('gives every project a unique slug', () => {
        const slugs = PROJECT_LIST.map((p) => projectSlug(p.title));
        expect(new Set(slugs).size).toBe(slugs.length);
    });

    it('resolves every project from its own slug', () => {
        for (const project of PROJECT_LIST) {
            expect(getProjectBySlug(projectSlug(project.title))).toBe(project);
        }
    });

    it('returns undefined for an unknown slug', () => {
        expect(getProjectBySlug('does-not-exist')).toBeUndefined();
    });

    it('builds gallery hrefs', () => {
        expect(projectHref({ title: 'XYIAN Fitness' })).toBe(
            '/projectGallery/xyian-fitness'
        );
    });
});

describe('filterProjects', () => {
    const none = { search: '', category: null, status: null } as const;

    it('returns everything with no filters', () => {
        expect(filterProjects(PROJECT_LIST, none)).toHaveLength(PROJECT_LIST.length);
    });

    it('searches title, description and technologies case-insensitively', () => {
        const byTech = filterProjects(PROJECT_LIST, { ...none, search: 'REACT NATIVE' });
        expect(byTech.length).toBeGreaterThan(0);
        expect(
            byTech.every((p) =>
                p.technologies.some((t) => t.toLowerCase().includes('react native'))
            )
        ).toBe(true);
    });

    it('ignores surrounding whitespace in the search term', () => {
        expect(filterProjects(PROJECT_LIST, { ...none, search: '   ' })).toHaveLength(
            PROJECT_LIST.length
        );
    });

    it('combines category and status filters', () => {
        const result = filterProjects(PROJECT_LIST, {
            ...none,
            category: 'mobile',
            status: 'coming-soon',
        });
        expect(result.length).toBeGreaterThan(0);
        expect(
            result.every((p) => p.category === 'mobile' && p.status === 'coming-soon')
        ).toBe(true);
    });

    it('returns an empty list when nothing matches', () => {
        expect(
            filterProjects(PROJECT_LIST, { ...none, search: 'zzz-no-such-project' })
        ).toEqual([]);
    });
});
