import Image from 'next/image';
import Link from 'next/link';
import { MainLinks } from '@/components/links/MainLinks';

export default function NotFound() {
    return (
        <main className='pt-4 flex flex-column w-full h-full justify-content-center align-items-center gap-2'>
            <Image
                src='/svg-logos/XYIAN_Primary_clear.svg'
                alt='XYIAN Logo'
                width={250}
                height={250}
                unoptimized
            />
            <h1 className='pt-2 text-3xl'>Uh-Oh! 404 Page Not Found.</h1>
            <Link href='/' className='p-button transparentWhite mt-5 mb-5 p-3 no-underline'>
                Return to Home
            </Link>
            <MainLinks />
        </main>
    );
}
