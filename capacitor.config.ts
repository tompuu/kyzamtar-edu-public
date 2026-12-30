import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'id.kyzamtartech.edu',
  appName: 'Kyzamtar Edu',
  webDir: 'public/offline-shell',
  server: {
    url: process.env.CAPACITOR_SERVER_URL || 'https://edu.example.com',
    cleartext: false,
    allowNavigation: ['edu.example.com', '*.youtube-nocookie.com'],
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
