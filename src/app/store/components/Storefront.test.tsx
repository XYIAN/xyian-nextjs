import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Storefront from './Storefront';

const cart = () => screen.getByRole('region', { name: 'Your cart' });
const summary = () => within(cart()).getByRole('status');

const clearCart = () => {
    localStorage.clear();
    window.dispatchEvent(new StorageEvent('storage', { key: null }));
};

describe('Storefront', () => {
    const fetchMock = vi.fn();

    beforeEach(() => {
        vi.stubGlobal('fetch', fetchMock);
        fetchMock.mockReset();
        render(<Storefront />);
        clearCart();
    });
    afterEach(() => vi.unstubAllGlobals());

    it('adds, changes and removes items, and saves the cart', async () => {
        const user = userEvent.setup();
        expect(summary()).toHaveTextContent('Your cart is empty.');
        expect(screen.queryByRole('button', { name: 'Check out' })).not.toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Add XYS Drone Tee to cart' }));
        await user.click(screen.getByRole('button', { name: 'Add one XYS Drone Tee' }));
        expect(summary()).toHaveTextContent('2 items, $60.00');
        expect(JSON.parse(localStorage.getItem('xys-cart') ?? '')).toEqual({ 'xys-drone-tee': 2 });

        await user.click(screen.getByRole('button', { name: 'Remove one XYS Drone Tee' }));
        await user.click(screen.getByRole('button', { name: 'Remove one XYS Drone Tee' }));
        expect(summary()).toHaveTextContent('Your cart is empty.');
    });

    it('sends ids and quantities only, never prices', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(new Response('{}', { status: 502 }));
        await user.click(screen.getByRole('button', { name: 'Add Start-Up Bro Mug to cart' }));
        await user.click(screen.getByRole('button', { name: 'Check out' }));

        const [, init] = fetchMock.mock.calls[0];
        expect(JSON.parse(init.body)).toEqual({ items: [{ id: 'start-up-bro-mug', quantity: 1 }] });
        expect(init.headers['Idempotency-Key']).toMatch(/^[0-9a-f-]{36}$/);
    });

    it.each([
        ['the API fails', () => Promise.resolve(new Response('{}', { status: 502 }))],
        ['the network fails', () => Promise.reject(new TypeError('Failed to fetch'))],
        [
            'the payment page is not Stripe',
            () => Promise.resolve(Response.json({ url: 'https://checkout.stripe.com.evil.example/pay' })),
        ],
    ])('keeps the cart and allows a retry when %s', async (_label, reply) => {
        const user = userEvent.setup();
        fetchMock.mockImplementation(reply);
        await user.click(screen.getByRole('button', { name: 'Add XYS Drone Tee to cart' }));
        await user.click(screen.getByRole('button', { name: 'Check out' }));

        expect(await screen.findByRole('alert')).toHaveTextContent("Checkout isn't available right now");
        expect(summary()).toHaveTextContent('1 item, $30.00');
        expect(screen.getByRole('button', { name: 'Check out' })).toBeEnabled();
    });
});
