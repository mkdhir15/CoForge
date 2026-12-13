import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'io.supabase.coforge',
  appName: 'CoForge',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
}

export default config
