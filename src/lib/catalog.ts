/**
 * The site's only door to the checkout server's code: the price list and the API's types, so both
 * sides always agree. ESLint rejects imports from server/ anywhere else.
 */
export {
    CATALOG,
    MAX_QUANTITY_PER_ITEM,
    type CheckoutItem,
    type ProductId,
} from '../../server/src/catalog';
export type { CheckoutSession, CheckoutStatus } from '../../server/src/contract';
