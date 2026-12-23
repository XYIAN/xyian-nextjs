import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/metadata';
import { ClientPortalForm } from './components/ClientPortalForm';
import { SITE } from '@/constants/site';

export const metadata: Metadata = pageMetadata({
    title: 'Client Portal',
    description: 'Sign in to the XYS client portal.',
    path: '/login',
});

export default function Login() {
    return (
        <main>
            <h1 className='text-center pt-8'>XYS Client Portal</h1>
            <div className='card flex justify-content-center flex-column align-items-center'>
                <ClientPortalForm />
            </div>
            <div className='w-full flex justify-content-center align-items-center'>
                <p>
                    Not an existing client?&nbsp;
                    <a
                        href={`mailto:${SITE.email}`}
                        className='cursor-pointer underline gen-link'
                    >
                        Email Support@Xyian.com
                    </a>
                </p>
            </div>
        </main>
    );
}
