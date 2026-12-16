import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: "com.connectpro.partnerapp",
  appName: "Blaffa Pay Partner",
  webDir: 'out',
  // WebView distante : l'APK ouvre le site de la marque (CAP_SERVER_URL, posé par
  // scripts/build-flavor.sh) ; un déploiement du site met l'app à jour sans nouvel APK.
  server: process.env.CAP_SERVER_URL
    ? {
        url: process.env.CAP_SERVER_URL,
        androidScheme: 'https',
        cleartext: false,
      }
    : {
        androidScheme: 'https',
        cleartext: true,
        hostname: 'localhost'
      },
  plugins: {
    SplashScreen: {
      launchShowDuration: 3000,
      launchAutoHide: true,
      launchFadeOutDuration: 300,
      backgroundColor: "#ffffffff",
      androidSplashResourceName: "splash",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true,
    },
    App: {
      backButtonWebHandlerEnabled: true,
    }
  }
};

export default config;
