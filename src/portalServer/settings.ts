import 'server-only';
import { createHash, hkdfSync, timingSafeEqual } from 'node:crypto';

/** The fewest characters the owner key may have. A shorter one counts as not set. */
export const OWNER_KEY_MIN = 32;

/** The fewest characters the database password may have. Neon makes longer ones. */
const PASSWORD_MIN = 12;

/** What the server needs to run the portal. None of it ever goes into a reply, a log or an error. */
export interface PortalKeys {
    /** The database's address, password included. */
    url: string;
    ownerKey: string;
    /**
     * The key every code and cookie is tagged with. It is derived from the database's password, so a
     * new password voids them all, and nothing a client holds helps to guess the owner key.
     */
    tagKey: Buffer;
}

/**
 * The server's two settings, or nothing when the portal cannot run: one is missing, the address has no
 * password worth the name, or the owner key is too short. It says nothing about which, on purpose.
 */
export const portalKeys = (env: Record<string, string | undefined>): PortalKeys | undefined => {
    const url = env.PORTAL_DATABASE_URL;
    const ownerKey = env.PORTAL_OWNER_KEY;
    if (!url || !ownerKey || ownerKey.length < OWNER_KEY_MIN) return undefined;
    let password: string;
    try {
        password = decodeURIComponent(new URL(url).password);
    } catch {
        return undefined;
    }
    if (password.length < PASSWORD_MIN) return undefined;
    const tagKey = Buffer.from(hkdfSync('sha256', password, 'xyian-portal', 'tags-v1', 32));
    return { url, ownerKey, tagKey };
};

/** Whether this is the owner key. Both sides are hashed first, so the comparison takes the same time for any guess. */
export const ownerKeyMatches = ({ ownerKey }: PortalKeys, given: string): boolean => {
    const hashed = (text: string) => createHash('sha256').update(text, 'utf8').digest();
    return typeof given === 'string' && timingSafeEqual(hashed(ownerKey), hashed(given));
};
