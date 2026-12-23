import { BackToHome } from '@/components/links/BackToHome';
import { MainLinks } from '@/components/links/MainLinks';
import React from 'react';

const AboutFooter = () => {
    return (
        <div className='about-footer text-center p-1'>
            <h2>Interested to find out more?</h2>
            <h4>
                {' '}
                <a
                    href='mailto:support@xyian.com'
                    className='underline cursor-pointer font-bold'
                >
                    Email XYIAN
                </a>{' '}
                or message us on any of our social accounts below.
            </h4>
            <MainLinks />
            <BackToHome />
        </div>
    );
};

export default AboutFooter;
