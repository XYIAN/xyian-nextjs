'use client';
import { Button } from 'primereact/button';
import { Sidebar } from 'primereact/sidebar';
import { useState } from 'react';
import { HamburgerMenuList } from './HamburgerMenuList';
import { MenuBackground } from './MenuBackground';

export const HamburgerMenu = () => {
    const [visible, setVisible] = useState(false);

    const closeMenu = () => setVisible(false);

    return (
        <>
            <Button
                icon='fa-solid fa-bars'
                aria-label='Open menu'
                aria-expanded={visible}
                onClick={() => setVisible(true)}
                className='menu-button'
            />
            <Sidebar
                visible={visible}
                onHide={() => setVisible(false)}
                position='right'
                className='flex justify-content-center align-content-center sideMenu bg-black-alpha-90'
                closeIcon={
                    <i
                        aria-hidden='true'
                        className='menu-close fa-solid fa-xmark fa-lg cursor-pointer hover:shadow-4'
                    />
                }
            >
                <MenuBackground />
                <HamburgerMenuList closeMenu={closeMenu} />
            </Sidebar>
        </>
    );
};
