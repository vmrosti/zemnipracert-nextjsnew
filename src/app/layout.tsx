import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { JetBrains_Mono } from 'next/font/google';
import JsonLd from '@/components/JsonLd';
import MobileCallBar from '@/components/MobileCallBar';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import Spotlight from '@/components/Spotlight';
import Effects from '@/components/Effects';
import { LogoMark } from '@/components/Icons';
import { site } from '@/content/site';
import { localBusinessSchema, websiteSchema } from '@/lib/seo';
import './globals.css';

/** Archivo (OFL) – vlastní podmnožina pro češtinu, osy váha 400–900 a šířka 85–125 %, 57 kB. */
const archivo = localFont({
  src: '../fonts/archivo-cz-var.woff2',
  variable: '--font-archivo',
  weight: '400 900',
  display: 'swap',
  preload: true,
  fallback: ['Arial', 'Helvetica', 'sans-serif'],
  adjustFontFallback: 'Arial',
  declarations: [{ prop: 'font-stretch', value: '85% 125%' }],
});

/** Technické popisky (čísla, parametry) – stáhne se při buildu a hostuje se lokálně. */
const mono = JetBrains_Mono({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: 'Zemní a výkopové práce Velké Meziříčí | Zemní práce RT',
    template: '%s | Zemní práce RT',
  },
  description: site.description,
  applicationName: site.name,
  authors: [{ name: site.owner }],
  creator: site.owner,
  publisher: site.name,
  category: 'construction',
  keywords: [
    'zemní práce Velké Meziříčí',
    'výkopové práce',
    'výkop základů',
    'výkop přípojky',
    'výkop bazénu',
    'terénní úpravy',
    'JCB 3CX',
    'traktorbagr Vysočina',
  ],
  alternates: { canonical: site.url },
  formatDetection: { telephone: false, address: false, email: false },
  openGraph: {
    type: 'website',
    locale: 'cs_CZ',
    url: site.url,
    siteName: site.name,
    title: 'Zemní a výkopové práce Velké Meziříčí | Zemní práce RT',
    description: site.description,
  },
  twitter: { card: 'summary_large_image' },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
  },
  other: {
    'geo.region': 'CZ-63',
    'geo.placename': site.address.locality,
    'geo.position': `${site.geo.lat};${site.geo.lng}`,
    ICBM: `${site.geo.lat}, ${site.geo.lng}`,
  },
  ...(process.env.GOOGLE_SITE_VERIFICATION || process.env.SEZNAM_SITE_VERIFICATION
    ? {
        verification: {
          ...(process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : {}),
          ...(process.env.SEZNAM_SITE_VERIFICATION
            ? { other: { 'seznam-wmt': process.env.SEZNAM_SITE_VERIFICATION } }
            : {}),
        },
      }
    : {}),
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0a0b0c',
  colorScheme: 'dark',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="cs" className={`${archivo.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script
          // před prvním vykreslením: zapne JS efekty a úvodní animaci jen při první návštěvě v relaci
          dangerouslySetInnerHTML={{
            __html:
              "(function(){var d=document.documentElement;d.classList.add('js');try{if(sessionStorage.getItem('rt-seen')){d.dataset.seen='1'}else{sessionStorage.setItem('rt-seen','1');setTimeout(function(){d.dataset.seen='1'},1700)}}catch(e){d.dataset.seen='1'}})();",
          }}
        />
      </head>
      <body>
        <div className="preloader" aria-hidden="true">
          <LogoMark size={120} className="preloader__logo" />
          <span className="preloader__bar" />
        </div>
        <a className="skip-link" href="#obsah">
          Přeskočit na obsah
        </a>
        <SiteHeader />
        <main id="obsah" tabIndex={-1}>
          {children}
        </main>
        <SiteFooter />
        <MobileCallBar />
        <Spotlight />
        <Effects />
        <JsonLd data={[localBusinessSchema(), websiteSchema()]} />
      </body>
    </html>
  );
}
