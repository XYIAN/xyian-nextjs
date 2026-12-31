import { SIGN_IN_WORDS } from '@/constants/portalSignIn';

/** Shown until the page knows who is signed in. */
const SignInWaiting = () => (
    <section className='portal-sign-in'>
        <h1>{SIGN_IN_WORDS.title}</h1>
        <p role='status' className='portal-status'>
            {SIGN_IN_WORDS.checking}
        </p>
    </section>
);

export default SignInWaiting;
