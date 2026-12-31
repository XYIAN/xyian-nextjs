import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { pageMetadata } from '@/lib/metadata';
import { PORTAL_SIGN_IN } from '@/lib/portalAuth';
import { ClientPortalForm } from './components/ClientPortalForm';
import { SITE } from '@/constants/site';

export const metadata: Metadata = pageMetadata({
    title: 'Client Portal',
    description: 'Sign in to the XYS client portal.',
    path: '/login',
});

export default function Login() {
    // A portal that asks for sign-in has a sign-in page of its own. Otherwise this is the page it always was.
    if (PORTAL_SIGN_IN !== 'off') redirect('/portal/sign-in');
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
