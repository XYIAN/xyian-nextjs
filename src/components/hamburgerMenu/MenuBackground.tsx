// The far ones are a small picture with the blur already in it, so the browser never blurs anything.
const NEAR = '/images/menu-bg-black.svg';
const FAR = '/images/menu-bg-soft.webp';
const LOGOS = [FAR, FAR, FAR, NEAR, NEAR, NEAR, NEAR];

/** Logos that rise behind the menu and settle. Decoration only. Placed in _menu.scss. */
export const MenuBackground = () => (
    <div className='menu-logos' aria-hidden='true'>
        {LOGOS.map((src, index) => (
            // eslint-disable-next-line @next/next/no-img-element -- a fixed local picture needs no resizing
            <img key={index} src={src} width={500} height={500} alt='' />
        ))}
    </div>
);
