import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Store',
    description: 'Xyian Apparel.',
    alternates: { canonical: '/store' },
};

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
