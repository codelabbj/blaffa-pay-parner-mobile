import type React from "react"
import type { Metadata } from "next"
import { Plus_Jakarta_Sans } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { Suspense } from "react"
import { ThemeProvider, LanguageProvider, AuthProvider } from "@/lib/contexts"
import { BRAND, BRAND_ID } from "@/lib/brand"
import "./globals.css"

/** Couleurs de la release, posées sur <html> → toutes les var(--bp-*) suivent. */
const C = BRAND.colors
const brandVars = {
  "--bp-navy": C.navy,
  "--bp-navy-hover": C.navyHover,
  "--bp-bg": C.bg,
  "--bp-dark-bg": C.darkBg,
  "--bp-blue": C.accent,
  "--bp-blue-rgb": C.accentRgb,
  "--bp-primary": C.primary,
  "--bp-primary-hover": C.primaryHover,
  "--bp-primary-rgb": C.primaryRgb,
} as React.CSSProperties

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  weight: ["400", "500", "600", "700", "800"],
})

export const metadata: Metadata = {
  title: `${BRAND.name} · Partners`,
  description: `Espace partenaire ${BRAND.name} — dépôts, retraits, transferts et MobCash`,
  viewport: "width=device-width, initial-scale=1, viewport-fit=cover",
  icons: {
    icon: BRAND.logoSrc,
    shortcut: BRAND.logoSrc,
    apple: BRAND.logoSrc,
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="fr" data-brand={BRAND_ID} style={brandVars}>
      <body className={`font-sans ${plusJakarta.variable} antialiased`}>
        <ThemeProvider>
          <LanguageProvider>
            <AuthProvider>
              <Suspense fallback={<div>Loading...</div>}>{children}</Suspense>
            </AuthProvider>
          </LanguageProvider>
        </ThemeProvider>
        <Analytics />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              // Mobile back button handler
              (function() {
                let isHandlingBackButton = false;
                
                function handleBackButton() {
                  if (isHandlingBackButton) return;
                  isHandlingBackButton = true;
                  
                  console.log('Hardware back button pressed');
                  
                  // Dispatch custom event for React to handle
                  window.dispatchEvent(new CustomEvent('mobileBackButton'));
                  
                  setTimeout(() => {
                    isHandlingBackButton = false;
                  }, 300);
                }
                
                // Listen for various back button events
                document.addEventListener('backbutton', function(e) {
                  console.log('Document backbutton event');
                  e.preventDefault();
                  handleBackButton();
                }, false);
                
                window.addEventListener('backbutton', function(e) {
                  console.log('Window backbutton event');
                  e.preventDefault();
                  handleBackButton();
                }, false);
                
                // Listen for browser back button
                window.addEventListener('popstate', function(e) {
                  console.log('Popstate event');
                  e.preventDefault();
                  handleBackButton();
                });
                
                // Initialize history state
                if (window.history.state === null) {
                  window.history.replaceState({screen: 'app'}, '', window.location.href);
                }
                
                console.log('Mobile back button script loaded');
              })();
            `,
          }}
        />
      </body>
    </html>
  )
}
