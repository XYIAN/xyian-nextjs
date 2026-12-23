import { STORE_ENABLED } from '@/lib/store';
import { MenuItem } from '@/types';

export const MENU_LINKS: MenuItem[] = [
    { label: 'Home', route: '' },
    {
        label: 'Our Team',
        route: 'team',
    },
    {
        label: 'About XYS',
        route: 'about',
    },
    { label: 'Client Login', route: 'login' },
    {
        label: 'Project Gallery',
        route: 'projectGallery',
    },
    ...(STORE_ENABLED ? [{ label: 'Store', route: 'store' }] : []),
    {
        label: 'Privacy & Terms',
        route: 'privacy',
    },
];
