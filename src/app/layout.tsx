import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import Script from 'next/script';
import { PrimeReactProvider } from 'primereact/api';
import '../styles/main.scss';
import 'primeicons/primeicons.css';
import 'primeflex/primeflex.css';
import 'primereact/resources/primereact.min.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
import 'primereact/resources/themes/md-dark-indigo/theme.css';
import { AppChrome } from '@/components/AppChrome';
import { SITE } from '@/constants/site';

const inter = Inter({ subsets: ['latin'] });

const GA_MEASUREMENT_ID = 'G-QNGPYK520K';

export const metadata: Metadata = {
    metadataBase: new URL(SITE.url),
    title: {
        default: SITE.name,
        template: `%s · ${SITE.name}`,
    },
    description: SITE.description,
    alternates: { canonical: '/' },
    openGraph: {
        type: 'website',
        siteName: SITE.name,
        url: SITE.url,
        title: SITE.name,
        description: SITE.description,
        images: [{ url: '/images/XYIAN_BANNER.png', alt: SITE.name }],
    },
    twitter: {
        card: 'summary_large_image',
        site: '@XYIANSoftware',
    },
};

export const viewport: Viewport = {
    themeColor: '#000000',
    colorScheme: 'dark',
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang='en'>
            <body className={inter.className}>
                <PrimeReactProvider
                    value={{
                        ripple: true,
                        inputStyle: 'filled',
                        pt: {
                            button: {
                                root: {
                                    style: {
                                        borderRadius: 'var(--radius-md)',
                                        fontWeight: 'var(--font-medium)',
                                    },
                                },
                            },
                            card: {
                                root: {
                                    style: {
                                        backgroundColor: 'var(--color-dark-grey)',
                                        border: '1px solid var(--color-grey)',
                                        borderRadius: 'var(--radius-lg)',
                                    },
                                },
                            },
                            skeleton: {
                                root: {
                                    style: {
                                        backgroundColor: 'var(--color-grey)',
                                    },
                                },
                            },
                        },
                    }}
                >
                    <AppChrome />
                    {children}
                </PrimeReactProvider>
                {/* Google Analytics 4 */}
                <Script
                    src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
                    strategy='afterInteractive'
                />
                <Script id='gtag-init' strategy='afterInteractive'>
                    {`
                        window.dataLayer = window.dataLayer || [];
                        function gtag(){dataLayer.push(arguments);}
                        gtag('js', new Date());
                        gtag('config', '${GA_MEASUREMENT_ID}');
                    `}
                </Script>
            </body>
        </html>
    );
}
