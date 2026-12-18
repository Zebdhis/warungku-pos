import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.warungku.pos',
  appName: 'WarungKu',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#f4f7f5',
    allowMixedContent: false,
  },
};

export default config;
