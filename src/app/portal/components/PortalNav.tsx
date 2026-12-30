'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const PAGES = [
    { href: '/portal', label: 'Questions' },
    { href: '/portal/decisions', label: 'Your decisions' },
];

/** The portal's two pages, and which one this is. */
const PortalNav = () => {
    const here = usePathname();
    return (
        <nav className='portal-nav' aria-label='Client portal'>
            {PAGES.map(({ href, label }) => (
                // Not fetched ahead: while a client answers, the page asks the network for nothing.
                <Link key={href} href={href} prefetch={false} aria-current={here === href ? 'page' : undefined}>
                    {label}
                </Link>
            ))}
        </nav>
    );
};

export default PortalNav;
