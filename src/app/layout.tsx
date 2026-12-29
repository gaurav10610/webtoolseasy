import "./globals.css";
import type { Metadata } from "next";
import Script from "next/script";
import HeaderAppBar from "@/components/headerAppBar";
import { SiteFooter } from "@/components/siteFooter";
import { AppThemeProvider } from "@/components/AppThemeProvider";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.HOSTNAME!),
  title: {
    default: "WebToolsEasy — Zero-Upload Browser Media Studio & Dev Lab",
    template: "%s | WebToolsEasy",
  },
  description:
    "Open-source, zero-upload browser Media Studio (WebCodecs video compression, PII redaction, offline Whisper AI captions), WebRTC P2P suites, JWT/JWKS debugger, DuckDB-WASM SQL lab, and client-side utilities.",
  alternates: {
    canonical: process.env.HOSTNAME!,
  },
  robots: "index, follow",
  openGraph: {
    title: "WebToolsEasy - Free Privacy-First Online Tools",
    description:
      "Free browser-based tools for JSON, PDF, image, video, text, and SEO workflows with no upload and no signup.",
    url: process.env.HOSTNAME!,
    siteName: "WebToolsEasy",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "WebToolsEasy - Free Privacy-First Online Tools",
    description:
      "Free browser-based tools for JSON, PDF, image, video, text, and SEO workflows with no upload and no signup.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <link rel="dns-prefetch" href="https://cdn.jsdelivr.net" />
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var p=localStorage.getItem('webtoolseasy-theme-preference');var d=window.matchMedia('(prefers-color-scheme: dark)').matches;if(p==='dark'||(p!=='light'&&d)){document.documentElement.classList.add('dark');document.documentElement.style.colorScheme='dark';}else{document.documentElement.classList.remove('dark');document.documentElement.style.colorScheme='light';}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="antialiased font-sans">
        <AppThemeProvider>
          {process.env.NODE_ENV === "production" &&
            process.env.GA_CODE &&
            !process.env.GA_CODE.includes("XXXX") && (
              <>
                <Script
                  src={`https://www.googletagmanager.com/gtag/js?id=${process.env.GA_CODE}`}
                  strategy="lazyOnload"
                />
                <Script id="google-analytics-init" strategy="lazyOnload">
                  {`
                    window.dataLayer = window.dataLayer || [];
                    function gtag(){dataLayer.push(arguments);}
                    gtag('js', new Date());
                    gtag('config', '${process.env.GA_CODE}', {
                      page_path: window.location.pathname,
                    });
                  `}
                </Script>
              </>
            )}

          {process.env.NODE_ENV === "production" && (
            <Script id="microsoft-clarity" strategy="afterInteractive">
              {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${process.env.CLARITY_PROJECT_ID || process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID || "100qdvyc0uq"}");`}
            </Script>
          )}

          <div className="min-h-screen overflow-x-clip">
            <HeaderAppBar />

            <main id="main-content" className="w-full min-h-[calc(100vh-72px)]">
              <div className="mx-auto w-full max-w-7xl px-4 py-4 sm:px-6 sm:py-6 lg:px-8">
                {children}
              </div>
            </main>

            <SiteFooter />
          </div>
        </AppThemeProvider>
      </body>
    </html>
  );
}
