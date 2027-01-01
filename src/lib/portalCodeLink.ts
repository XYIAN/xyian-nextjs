/**
 * A link that carries a sign-in code, `/portal/sign-in#code=…`. A browser sends the part after `#` to no
 * server, but any script on the page can read the address, and the site's analytics does. So a script in
 * the `<head>`, which runs before every other, takes the code out and holds it in memory for the page.
 */
const HELD = 'xyianPortalCode';

/** Written as text, because it runs before the site's code has loaded. */
export const CODE_LINK_SCRIPT = `(function () {
    function take() {
        var found = location.pathname.indexOf('/portal') === 0 && /^#code=([^&]*)/.exec(location.hash);
        if (!found) return;
        history.replaceState(history.state, '', location.pathname + location.search);
        try {
            window.${HELD} = decodeURIComponent(found[1]);
        } catch (e) {
            window.${HELD} = found[1];
        }
    }
    take();
    // A second link on the same page. Listening from the head, this hears of it before anybody else.
    addEventListener('popstate', take);
    addEventListener('hashchange', take);
})();`;

/** The code a link brought, once: after this it is the page's alone. */
export const takeCarriedCode = (): string | null => {
    const held = (window as unknown as Record<string, string | undefined>)[HELD];
    delete (window as unknown as Record<string, string | undefined>)[HELD];
    return held ?? null;
};
