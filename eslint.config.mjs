import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

const CHECKOUT_SERVER = { regex: '^(\\.\\./)+server/', message: 'Import from @/lib/catalog.' };
const PORTAL_SERVER = ['src/portalServer/**', 'src/app/api/portal/**', 'src/test/**'];
const PORTAL_CODE = {
    regex: '(^|/)portalServer(/|$)',
    message: "The portal's server code is for its addresses under src/app/api/portal only.",
};
const OWNER_SESSION = {
    regex: '(^|/)sql$',
    importNames: ['ownerSignedIn'],
    message: 'Only signIn.ts may make the owner a session: it compares the key first.',
};

export default defineConfig([
    ...nextVitals,
    ...nextTs,
    {
        rules: {
            '@typescript-eslint/no-explicit-any': 'error',
            '@typescript-eslint/no-unused-vars': [
                'warn',
                { argsIgnorePattern: '^_' },
            ],
            // React Compiler / ESLint plugin: allow gradual cleanup without blocking CI
            'react-hooks/set-state-in-effect': 'warn',
            'react-hooks/static-components': 'warn',
            'react-hooks/preserve-manual-memoization': 'warn',
        },
    },
    {
        // One door to the server package; see src/lib/catalog.ts. And none to the portal's server code,
        // which holds keys and SQL: only its addresses reach it.
        files: ['src/**'],
        ignores: ['src/lib/catalog.ts', ...PORTAL_SERVER],
        rules: { 'no-restricted-imports': ['error', { patterns: [CHECKOUT_SERVER, PORTAL_CODE] }] },
    },
    {
        files: ['src/lib/catalog.ts'],
        rules: { 'no-restricted-imports': ['error', { patterns: [PORTAL_CODE] }] },
    },
    {
        // Inside the portal's server code: making the owner's session trusts its caller to have compared
        // the key, so only the function that compares it may ask for one.
        files: PORTAL_SERVER,
        ignores: ['src/portalServer/signIn.ts'],
        rules: { 'no-restricted-imports': ['error', { patterns: [CHECKOUT_SERVER, OWNER_SESSION] }] },
    },
    {
        files: ['src/portalServer/signIn.ts'],
        rules: { 'no-restricted-imports': ['error', { patterns: [CHECKOUT_SERVER] }] },
    },
    globalIgnores([
        'node_modules/**',
        '.next/**',
        'out/**',
        'build/**',
        'next-env.d.ts',
        // server/ is a separate package with its own tsconfig and tests.
        'server/**',
        'coverage/**',
        'test-results/**',
        'playwright-report/**',
        // Misplaced route-like files under public (static asset folder only)
        'public/**/*.tsx',
    ]),
]);
