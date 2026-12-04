// Expo inlines EXPO_PUBLIC_* at build time.
declare const process: { env: { [key: string]: string | undefined; EXPO_PUBLIC_USE_MOCKS?: string; EXPO_PUBLIC_API_URL?: string } };
