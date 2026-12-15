import type { MetadataRoute } from 'next';
import { PROJECT_LIST } from '@/constants/projectList';
import { SITE } from '@/constants/site';
import { projectHref } from '@/lib/projects';

const PAGES: { path: string; priority: number; changeFrequency: 'weekly' | 'monthly' | 'yearly' }[] = [
    { path: '/', priority: 1, changeFrequency: 'weekly' },
    { path: '/about', priority: 0.8, changeFrequency: 'monthly' },
    { path: '/team', priority: 0.7, changeFrequency: 'monthly' },
    { path: '/projectGallery', priority: 0.7, changeFrequency: 'monthly' },
    { path: '/login', priority: 0.6, changeFrequency: 'monthly' },
    { path: '/store', priority: 0.5, changeFrequency: 'weekly' },
    { path: '/privacy', priority: 0.3, changeFrequency: 'yearly' },
];

export default function sitemap(): MetadataRoute.Sitemap {
    return [
        ...PAGES.map(({ path, priority, changeFrequency }) => ({
            url: `${SITE.url}${path === '/' ? '' : path}`,
            changeFrequency,
            priority,
        })),
        ...PROJECT_LIST.map((project) => ({
            url: `${SITE.url}${projectHref(project)}`,
            changeFrequency: 'monthly' as const,
            priority: 0.5,
        })),
    ];
}
