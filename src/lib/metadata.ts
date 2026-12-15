import type { Metadata } from 'next';
import { SITE } from '@/constants/site';

const OG_IMAGE = { url: '/images/XYIAN_BANNER.png', alt: SITE.name };

interface PageMetadataInput {
    /** Page title; omitted for the home page, which uses the site name. */
    title?: string;
    description?: string;
    /** Path relative to the site root, e.g. "/team". Used for the canonical URL and og:url. */
    path: string;
}

/**
 * Per-page metadata. Next.js replaces (not merges) nested objects such as
 * `openGraph` between layout and page, so every page builds the full set here.
 */
export const pageMetadata = ({
    title,
    description = SITE.description,
    path,
}: PageMetadataInput): Metadata => {
    const fullTitle = title ? `${title} · ${SITE.name}` : SITE.name;
    return {
        ...(title && { title }),
        description,
        alternates: { canonical: path },
        openGraph: {
            type: 'website',
            siteName: SITE.name,
            url: path,
            title: fullTitle,
            description,
            images: [OG_IMAGE],
        },
        twitter: {
            card: 'summary_large_image',
            site: '@XYIANSoftware',
            title: fullTitle,
            description,
        },
    };
};
