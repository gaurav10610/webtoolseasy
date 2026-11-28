import "./globals.css";
import type { Metadata } from "next";
import Script from "next/script";
import HeaderAppBar from "@/components/headerAppBar";
import { SiteFooter } from "@/components/siteFooter";
import { AppThemeProvider } from "@/components/AppThemeProvider";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.HOSTNAME!),
  title: {
    default: "WebToolsEasy - Free Privacy-First Online Tools",
    template: "%s | WebToolsEasy",
  },
  description:
    "Use 100+ free online JSON, PDF, image, text, video, and SEO tools that run in your browser with no upload, no signup, and privacy-first processing.",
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
