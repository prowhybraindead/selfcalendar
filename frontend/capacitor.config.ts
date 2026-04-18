import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.selfcalendar.app',
  appName: 'Self Calendar',
  webDir: 'out',
  server: {
    androidScheme: 'https',
  },
};

export default config;
