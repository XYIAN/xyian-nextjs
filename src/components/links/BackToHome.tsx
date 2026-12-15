import Link from 'next/link';

export interface BackToHomeProps {
    label?: string;
}

export const BackToHome = ({ label = 'Back To Home' }: BackToHomeProps) => (
    <Link
        href='/'
        className='p-button p-3 mt-8 no-underline'
        style={{ backgroundColor: 'white', color: 'black' }}
    >
        {label}
    </Link>
);
