import Link from 'next/link';

export const BackToHome = () => (
    <Link
        href='/'
        className='p-button p-3 mt-8 no-underline'
        style={{ backgroundColor: 'white', color: 'black' }}
    >
        Back To Home
    </Link>
);
