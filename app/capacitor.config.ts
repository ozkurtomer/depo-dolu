import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.depodolu.app',
  appName: 'Depo Dolu',
  webDir: 'dist/browser',
  // Firebase iOS SDK ile paket adı çakışmasını önler (@capacitor-firebase/messaging kurulum notu).
  experimental: {
    ios: {
      spm: {
        swiftToolsVersion: '6.1',
        packageOptions: {
          '@capacitor-firebase/messaging': { symlink: true },
          '@capacitor-firebase/analytics': { symlink: true },
        },
        // Reklam kimliği (IDFA) toplanmaz; izleme izni penceresi de gerekmez.
        packageTraits: { '@capacitor-firebase/analytics': ['AnalyticsWithoutAdIdSupport'] },
      },
    },
  },
  plugins: {
    // Uygulama zemini açık renk: durum çubuğu ve alt çubuk ikonları koyu olsun (telefon karanlık modda olsa da).
    // index.html viewport-fit=cover kullanıyor; Capacitor env(safe-area-inset-*) değerlerini doğru verir.
    SystemBars: {
      style: 'LIGHT',
      initialViewportFitValueHint: 'cover',
    },
    FirebaseMessaging: {
      presentationOptions: ['badge', 'sound', 'alert'],
    },
  },
};

export default config;
