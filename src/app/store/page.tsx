import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/metadata';

export const metadata: Metadata = pageMetadata({
    title: 'Store',
    description: 'Xyian Apparel.',
    path: '/store',
});

const Store = () => {
    return (
        <main className='pt-6 px-4'>
            <h1 className='p-2'>Xyian Apparel&trade;</h1>
            <p>
                Store inventory in rotation, please come back later as we update
                our new 2025 line.{' '}
            </p>
        </main>
    );
};

export default Store;
