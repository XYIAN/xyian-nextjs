'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PORTAL_PAGES } from '@/lib/portalPaths';

/** The portal's two pages, and which one this is. */
const PortalNav = () => {
    const here = usePathname();
    return (
        <nav className='portal-nav' aria-label='Client portal'>
            {PORTAL_PAGES.map(({ href, label }) => (
                // Not fetched ahead: while a client answers, the page asks the network for nothing.
                <Link key={href} href={href} prefetch={false} aria-current={here === href ? 'page' : undefined}>
                    {label}
                </Link>
            ))}
        </nav>
    );
};

export default PortalNav;
