import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { pageMetadata } from '@/lib/metadata';
import { STORE_ENABLED } from '@/lib/store';
import { TestModeNotice } from '../components/TestModeNotice';
import OrderStatus from './OrderStatus';

export const metadata: Metadata = {
    ...pageMetadata({ title: 'Your Order', path: '/store/confirmation' }),
    robots: { index: false },
};

const Confirmation = () => {
    if (!STORE_ENABLED) notFound();
    return (
        <main className='store-page text-center'>
            <TestModeNotice />
            {/* The session id is only known in the browser; the page itself is static. */}
            <Suspense>
                <OrderStatus />
            </Suspense>
        </main>
    );
};

export default Confirmation;
