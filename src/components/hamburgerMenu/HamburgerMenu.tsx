'use client';
import { Button } from 'primereact/button';
import { Sidebar } from 'primereact/sidebar';
import { useState } from 'react';
import SVGBackground from '../backgrounds/svg/SVGBackground';
import { HamburgerMenuList } from './HamburgerMenuList';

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
                <SVGBackground />
                <HamburgerMenuList closeMenu={closeMenu} />
            </Sidebar>
        </>
    );
};
