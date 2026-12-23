import { CATALOG, type ProductId } from '../../server/src/catalog';

export interface StoreProduct {
    id: ProductId;
    name: string;
    /** Price in cents. */
    unitAmount: number;
    description: string;
    imgSrc: string;
}

// Placeholder copy and images. Names and prices come from the server's catalog,
// so the shop can't show a price the checkout won't charge.
const DETAILS: Record<ProductId, Pick<StoreProduct, 'description' | 'imgSrc'>> = {
    'xys-brushed-hoodie': {
        description: 'Brushed fleece hoodie with the XY mark.',
        imgSrc: '/svg-logos/XYIAN_g1.svg',
    },
    'start-up-bro-mug': {
        description: 'Ceramic mug for the first stand-up of the day.',
        imgSrc: '/svg-logos/XYIAN_cyan.svg',
    },
    'xys-drone-tee': {
        description: 'Cotton tee with the XY drone print.',
        imgSrc: '/svg-logos/XYIAN_g4.svg',
    },
};

export const PRODUCTS: StoreProduct[] = (Object.keys(CATALOG) as ProductId[]).map((id) => ({
    id,
    name: CATALOG[id].name,
    unitAmount: CATALOG[id].unitAmount,
    ...DETAILS[id],
}));
