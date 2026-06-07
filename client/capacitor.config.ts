import type { CapacitorConfig } from '@capacitor/cli';

// Capacitor configuration for packaging the PWA as a native Android app later.
// To generate the Android project once you're ready:
//   1. npm run build            (produces client/dist)
//   2. npm run cap:add:android  (creates the native android/ project)
//   3. npm run cap:sync         (copies the web build into the native shell)
//   4. npx cap open android     (opens Android Studio)
const config: CapacitorConfig = {
  appId: 'com.aitaskmanager.app',
  appName: 'AI Task Manager',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
