import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import OrderStatus from './OrderStatus';

let query = '';
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(query) }));

const savedCart = () => localStorage.getItem('xys-cart');

describe('OrderStatus', () => {
    const fetchMock = vi.fn();

    beforeEach(() => {
        query = 'session_id=cs_test_1';
        localStorage.setItem('xys-cart', '{"xys-drone-tee":1}');
        localStorage.setItem('xys-pending-order', 'cs_test_1');
        vi.stubGlobal('fetch', fetchMock);
        fetchMock.mockReset();
    });
    afterEach(() => vi.unstubAllGlobals());

    it.each([
        ['Thank you!', { status: 'complete', paid: true }],
        ['Order received', { status: 'complete', paid: false }],
    ])('shows "%s" and empties the cart', async (heading, body) => {
        fetchMock.mockResolvedValue(Response.json(body));
        render(<OrderStatus />);
        expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument();
        expect(savedCart()).toBe('{}');
    });

    it.each([
        ['Payment not finished', () => Promise.resolve(Response.json({ status: 'open', paid: false }))],
        ['Order not found', () => Promise.resolve(new Response('{}', { status: 404 }))],
        ['We could not check your order', () => Promise.reject(new TypeError('Failed to fetch'))],
    ])('shows "%s" and keeps the cart', async (heading, reply) => {
        fetchMock.mockImplementation(reply);
        render(<OrderStatus />);
        expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument();
        expect(savedCart()).toBe('{"xys-drone-tee":1}');
    });

    it('keeps a cart that was filled after the order', async () => {
        localStorage.removeItem('xys-pending-order');
        fetchMock.mockResolvedValue(Response.json({ status: 'complete', paid: true }));
        render(<OrderStatus />);
        expect(await screen.findByRole('heading', { name: 'Thank you!' })).toBeInTheDocument();
        expect(savedCart()).toBe('{"xys-drone-tee":1}');
    });

    it('never claims success without a session id', () => {
        query = '';
        render(<OrderStatus />);
        expect(screen.getByRole('heading', { name: 'Order not found' })).toBeInTheDocument();
        expect(fetchMock).not.toHaveBeenCalled();
    });
});
