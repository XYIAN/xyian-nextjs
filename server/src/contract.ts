/**
 * What the checkout API returns. The site imports these types too, so this file has no imports
 * and holds nothing private to the server.
 */
export interface CheckoutSession {
    id: string;
    /** Hosted payment page to send the customer to. */
    url: string;
}

export interface CheckoutStatus {
    status: 'open' | 'complete' | 'expired';
    /** False while a delayed payment method (such as a bank debit) is still processing. */
    paid: boolean;
}
