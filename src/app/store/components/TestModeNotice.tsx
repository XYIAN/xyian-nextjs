/**
 * Remove this only when the store sells real products with a live Stripe account,
 * together with the live-mode check in src/lib/checkoutApi.ts that keeps it true.
 */
export const TestModeNotice = () => (
    <p className='store-notice'>
        <strong>Test store.</strong> These are sample products. Nothing is
        charged and nothing ships.
    </p>
);
