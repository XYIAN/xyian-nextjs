'use client';

import { HamburgerMenu } from './hamburgerMenu/HamburgerMenu';
import { XYConfirmDialog } from './popups/XYConfirmDialog';

/** Site-wide client UI that every page shares: the slide-out menu and the confirm dialog host. */
export const AppChrome = () => (
    <>
        <XYConfirmDialog />
        <HamburgerMenu />
    </>
);
