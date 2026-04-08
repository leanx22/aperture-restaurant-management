import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'io.ionic.starter',
  appName: 'temp',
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
