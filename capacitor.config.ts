import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.aperture.tfi2026',
  appName: 'Aperture 2026',
  webDir: 'www',
  plugins: {
  SplashScreen: {
    launchShowDuration: 2000,
    backgroundColor: "#F6FAFE",
    androidScaleType: 'CENTER_CROP', // Solo android 11-
    launchFadeOutDuration: 500  //Solo android 12+
  }
}
};

export default config;
