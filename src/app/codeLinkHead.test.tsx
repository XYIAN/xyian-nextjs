import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { CODE_LINK_SCRIPT } from '@/lib/portalCodeLink';
import RootLayout from './layout';

vi.mock('next/font/google', () => ({ Inter: () => ({ className: 'inter' }) }));
vi.mock('next/script', () => ({ default: ({ src, id }: { src?: string; id?: string }) => <script data-later={id ?? src} /> }));
vi.mock('@/components/AppChrome', () => ({ default: () => null, AppChrome: () => null }));
vi.mock('@/components/SiteFooter', () => ({ default: () => null, SiteFooter: () => null }));

describe('the site’s head', () => {
    it('takes a code out of the address before any other script of the page', () => {
        const page = renderToStaticMarkup(<RootLayout>{null}</RootLayout>);
        const head = page.slice(page.indexOf('<head>'), page.indexOf('</head>'));
        expect(head).toContain(`<script>${CODE_LINK_SCRIPT}</script>`);
        expect(head.indexOf('<script')).toBe(head.indexOf(`<script>${CODE_LINK_SCRIPT}`));
    });
});
