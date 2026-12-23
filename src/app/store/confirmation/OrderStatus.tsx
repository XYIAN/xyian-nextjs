'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { getOrderState, type OrderState } from '@/lib/checkoutApi';
import { useCart } from '@/lib/useCart';

const MESSAGES: Record<OrderState | 'loading' | 'error', { heading: string; text: string }> = {
    loading: { heading: 'Checking your order', text: 'This takes a moment.' },
    paid: { heading: 'Thank you!', text: 'Your payment went through.' },
    processing: {
        heading: 'Order received',
        text: 'Your payment is still processing with your bank.',
    },
    unpaid: {
        heading: 'Payment not finished',
        text: 'You have not been charged. Your cart is still saved.',
    },
    unknown: {
        heading: 'Order not found',
        text: 'This link does not match an order. Your cart is still saved.',
    },
    error: {
        heading: 'We could not check your order',
        text: 'Reload this page to try again. Please do not pay twice.',
    },
};

const OrderStatus = () => {
    const sessionId = useSearchParams().get('session_id');
    const { completeOrder } = useCart();
    const [state, setState] = useState<keyof typeof MESSAGES>(sessionId ? 'loading' : 'unknown');

    useEffect(() => {
        if (!sessionId) return;
        let active = true;
        getOrderState(sessionId).then(
            (order) => {
                if (!active) return;
                setState(order);
                if (order === 'paid' || order === 'processing') completeOrder(sessionId);
            },
            () => {
                if (active) setState('error');
            }
        );
        return () => {
            active = false;
        };
    }, [sessionId, completeOrder]);

    const { heading, text } = MESSAGES[state];
    return (
        <>
            <div role='status'>
                <h1 className='mb-3'>{heading}</h1>
                <p>{text}</p>
            </div>
            <Link href='/store' className='gen-link inline-block mt-5'>
                ← Back to the store
            </Link>
        </>
    );
};

export default OrderStatus;
