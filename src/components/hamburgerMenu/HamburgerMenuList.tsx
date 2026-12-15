'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MENU_LINKS } from '@/constants/MENU_LINKS';

interface HamburgerMenuListProps {
    closeMenu: () => void;
}

export const HamburgerMenuList = ({ closeMenu }: HamburgerMenuListProps) => {
    const pathname = usePathname();
    const links = MENU_LINKS.filter((item) => `/${item.route}` !== pathname);

    return (
        <nav aria-label='Main'>
            <ul className='flex flex-column p-1 mobileMenu gap-4 justify-content-center list-none m-0'>
                {links.map((page) => (
                    <li
                        key={page.route}
                        className='flex justify-content-center align-items-center'
                    >
                        <Link
                            href={`/${page.route}`}
                            onClick={closeMenu}
                            className='p-button transparentWhite p-2 font-bold w-11 justify-content-center no-underline'
                        >
                            {page.label}
                        </Link>
                    </li>
                ))}
            </ul>
        </nav>
    );
};
