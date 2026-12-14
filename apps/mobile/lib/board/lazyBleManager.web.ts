import type { LazyBleManager } from './lazyBleManager';

// Version web de `lazyBleManager.ts` : pas de react-native-ble-plx dans un
// navigateur. La connexion web (`bleConnection.web.ts`) passe par Web
// Bluetooth et n'utilise jamais ce manager ; il n'existe que pour garder la
// même forme à RootLayout.
export function createLazyBleManager(): LazyBleManager {
  return {
    get: () => {
      throw new Error('No BleManager on the web: use Web Bluetooth.');
    },
  };
}
