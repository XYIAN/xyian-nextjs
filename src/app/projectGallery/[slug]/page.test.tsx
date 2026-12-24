import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { getProjectBySlug } from '@/lib/projects';
import ProjectPage, { generateMetadata, generateStaticParams } from './page';

vi.mock('next/navigation', () => ({
    notFound: () => {
        throw new Error('NEXT_NOT_FOUND');
    },
}));

const params = (slug: string) => ({ params: Promise.resolve({ slug }) });

describe('project detail page', () => {
    it('prerenders one page per project', () => {
        expect(generateStaticParams()).toContainEqual({ slug: 'xyian-fitness' });
    });

    it('renders the project details', async () => {
        render(await ProjectPage(params('xyian-fitness')));

        expect(screen.getByRole('heading', { level: 1, name: 'XYIAN Fitness' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Technologies' })).toBeInTheDocument();
        expect(screen.getByText('React Native')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: '← All projects' })).toHaveAttribute(
            'href',
            '/projectGallery'
        );
    });

    it('links to the public site only when the project has one', async () => {
        const { unmount } = render(await ProjectPage(params('company-site')));
        expect(screen.getByRole('link', { name: /Visit site/ })).toHaveAttribute(
            'href',
            'https://dilbeckandsons.com/'
        );
        unmount();

        const project = getProjectBySlug('company-site')!;
        const { url } = project;
        project.url = undefined;
        try {
            render(await ProjectPage(params('company-site')));
            expect(screen.getByRole('heading', { level: 1, name: 'Company Site' })).toBeInTheDocument();
            expect(screen.queryByRole('link', { name: /Visit site/ })).not.toBeInTheDocument();
        } finally {
            project.url = url;
        }
    });

    it('sets per-project metadata', async () => {
        await expect(generateMetadata(params('xyian-fitness'))).resolves.toMatchObject({
            title: 'XYIAN Fitness',
            alternates: { canonical: '/projectGallery/xyian-fitness' },
            openGraph: {
                url: '/projectGallery/xyian-fitness',
                title: 'XYIAN Fitness · Xyian Engineering',
            },
        });
    });

    it('404s for an unknown project', async () => {
        await expect(ProjectPage(params('looks-delivered'))).rejects.toThrow('NEXT_NOT_FOUND');
        await expect(ProjectPage(params('nope'))).rejects.toThrow('NEXT_NOT_FOUND');
        await expect(generateMetadata(params('nope'))).resolves.toEqual({});
    });
});
