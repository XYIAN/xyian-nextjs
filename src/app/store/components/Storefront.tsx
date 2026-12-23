'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Button } from 'primereact/button';
import { PRODUCTS } from '@/constants/products';
import { cartCount, cartTotal, formatPrice } from '@/lib/cart';
import { createCheckout } from '@/lib/checkoutApi';
import { useCart } from '@/lib/useCart';
import { MAX_QUANTITY_PER_ITEM, type ProductId } from '../../../../server/src/catalog';

const Storefront = () => {
    const { cart, setItem, setPendingOrder } = useCart();
    const cartHeading = useRef<HTMLHeadingElement>(null);
    const [pending, setPending] = useState(false);
    const [failed, setFailed] = useState(false);

    const count = cartCount(cart);
    const inCart = PRODUCTS.filter(({ id }) => cart[id]);

    // Coming back from the payment page can restore this page exactly as it was left.
    useEffect(() => {
        const onPageShow = (event: PageTransitionEvent) => {
            if (event.persisted) setPending(false);
        };
        window.addEventListener('pageshow', onPageShow);
        return () => window.removeEventListener('pageshow', onPageShow);
    }, []);

    // Removing a row removes the button that had focus, so move focus somewhere that stays.
    const removeOne = (id: ProductId, quantity: number) => {
        setItem(id, quantity - 1);
        if (quantity === 1) cartHeading.current?.focus();
    };

    const checkout = async () => {
        if (pending) return;
        setPending(true);
        setFailed(false);
        try {
            const { id, url } = await createCheckout(cart);
            setPendingOrder(id);
            window.location.assign(url);
        } catch {
            setFailed(true);
            setPending(false);
        }
    };

    return (
        <div className='store'>
            <ul className='store-products'>
                {PRODUCTS.map((product) => {
                    const quantity = cart[product.id] ?? 0;
                    return (
                        <li key={product.id} className='store-product'>
                            <Image src={product.imgSrc} alt='' width={200} height={200} unoptimized />
                            <h2 className='store-product__name'>{product.name}</h2>
                            <p className='store-product__description'>{product.description}</p>
                            <p className='store-product__price'>{formatPrice(product.unitAmount)}</p>
                            <Button
                                label='Add to cart'
                                aria-label={`Add to cart: ${product.name}`}
                                icon='pi pi-plus'
                                outlined
                                aria-disabled={quantity >= MAX_QUANTITY_PER_ITEM}
                                onClick={() => setItem(product.id, quantity + 1)}
                            />
                        </li>
                    );
                })}
            </ul>

            <section className='store-cart' aria-labelledby='cart-heading'>
                <h2 id='cart-heading' ref={cartHeading} tabIndex={-1} className='store-cart__heading'>
                    Your cart
                </h2>
                <p role='status' className='store-cart__summary'>
                    {count === 0
                        ? 'Your cart is empty.'
                        : `${count} ${count === 1 ? 'item' : 'items'}, ${formatPrice(cartTotal(cart))}`}
                </p>

                {inCart.length > 0 && (
                    <>
                        <ul className='store-cart__items'>
                            {inCart.map(({ id, name, unitAmount }) => {
                                const quantity = cart[id] ?? 0;
                                return (
                                    <li key={id}>
                                        <span className='store-cart__name'>{name}</span>
                                        <span>{formatPrice(unitAmount * quantity)}</span>
                                        <span className='store-cart__quantity'>
                                            <Button
                                                icon='pi pi-minus'
                                                aria-label={`Remove one ${name}`}
                                                text
                                                onClick={() => removeOne(id, quantity)}
                                            />
                                            <span>{quantity}</span>
                                            <Button
                                                icon='pi pi-plus'
                                                aria-label={`Add one ${name}`}
                                                text
                                                aria-disabled={quantity >= MAX_QUANTITY_PER_ITEM}
                                                onClick={() => setItem(id, quantity + 1)}
                                            />
                                        </span>
                                    </li>
                                );
                            })}
                        </ul>
                        <Button
                            label={pending ? 'Opening checkout…' : 'Check out'}
                            icon='pi pi-lock'
                            className='w-full'
                            aria-disabled={pending}
                            onClick={checkout}
                        />
                    </>
                )}
                {failed && (
                    <p role='alert' className='store-cart__error'>
                        Checkout isn&apos;t available right now. Your cart is
                        saved, so please try again in a few minutes.
                    </p>
                )}
            </section>
        </div>
    );
};

export default Storefront;
