/// <reference types="web-bluetooth" />

import type { LazyBleManager } from './lazyBleManager';
import { parseBoardName } from './parseBoardName';
import {
  ADVERTISING_SERVICE_UUID,
  UART_SERVICE_UUID,
  UART_WRITE_UUID,
  chunks,
} from './protocol';
import {
  BluetoothUnavailableError,
  type BoardConnection,
  type DiscoveredBoard,
} from './types';

// Version web de `bleConnection.ts`, par Web Bluetooth. Sur iPhone, seul le
// navigateur Bluefy l'implémente (Safari non) ; validé sur la board le
// 2026-12-14 avec la page d'essai `spikes/bluefy-ble/`.
//
// Même contrat que la version native, avec une différence de fond : un
// navigateur ne scanne pas. `scan` ouvre le sélecteur du navigateur, qui
// renvoie au plus une board, choisie par l'utilisateur. Le sélecteur exige
// un geste : le store appelle `scan` dès le tap, sans rien attendre avant.
//
// Le manager natif est ignoré : il n'existe pas sur le web.
export function createBleConnection(_lazy: LazyBleManager): BoardConnection {
  // Boards autorisées par le sélecteur, par identifiant : `connect` reçoit
  // une `DiscoveredBoard`, qui ne porte que des identifiants.
  const known = new Map<string, BluetoothDevice>();
  let device: BluetoothDevice | null = null;
  let characteristic: BluetoothRemoteGATTCharacteristic | null = null;
  let onUnexpectedDisconnect: (() => void) | null = null;

  function handleDisconnected() {
    characteristic = null;
    device = null;
    const notify = onUnexpectedDisconnect;
    onUnexpectedDisconnect = null;
    notify?.();
  }

  return {
    async scan(onBoard) {
      const bluetooth = navigator.bluetooth;
      if (!bluetooth) throw new BluetoothUnavailableError('unsupported');

      let chosen: BluetoothDevice;
      try {
        chosen = await bluetooth.requestDevice({
          filters: [
            { services: [ADVERTISING_SERVICE_UUID] },
            { namePrefix: 'Kilter' },
          ],
          optionalServices: [UART_SERVICE_UUID],
        });
      } catch (error) {
        // Sélecteur fermé sans choix : un scan qui n'a rien trouvé.
        if (error instanceof DOMException && error.name === 'NotFoundError') {
          return;
        }
        throw error;
      }

      known.set(chosen.id, chosen);
      const parsed = parseBoardName(chosen.name ?? chosen.id);
      onBoard({
        key: parsed.serial ?? chosen.id,
        deviceIds: [chosen.id],
        ...parsed,
        rssi: null,
      } satisfies DiscoveredBoard);
    },

    // Rien à arrêter : le sélecteur se ferme seul.
    async stopScan() {},

    async connect(board, onDisconnect) {
      let lastError: unknown = null;
      for (const deviceId of board.deviceIds) {
        const candidate = known.get(deviceId);
        if (!candidate?.gatt) continue;
        try {
          const server = await candidate.gatt.connect();
          const service = await server.getPrimaryService(UART_SERVICE_UUID);
          characteristic = await service.getCharacteristic(UART_WRITE_UUID);
          device = candidate;
          onUnexpectedDisconnect = onDisconnect;
          // Ajouté une seule fois par appareil : un écouteur par connexion
          // appellerait `onDisconnect` autant de fois.
          candidate.removeEventListener(
            'gattserverdisconnected',
            handleDisconnected,
          );
          candidate.addEventListener(
            'gattserverdisconnected',
            handleDisconnected,
          );
          return;
        } catch (error) {
          lastError = error;
        }
      }
      throw lastError ?? new Error('Board not reachable');
    },

    async disconnect() {
      if (!device) return;
      // Avant la coupure : une déconnexion voulue n'est pas une coupure.
      onUnexpectedDisconnect = null;
      device.gatt?.disconnect();
      device = null;
      characteristic = null;
    },

    async write(packet) {
      if (!characteristic) throw new Error('Not connected to a board');
      // Écriture sans réponse, tranche par tranche et dans l'ordre. Repli
      // sur `writeValue` (ancienne API) si le navigateur ne la connaît pas :
      // la page d'essai faisait de même.
      const target = characteristic;
      for (const chunk of chunks(packet)) {
        const bytes = new Uint8Array(chunk);
        if (typeof target.writeValueWithoutResponse === 'function') {
          await target.writeValueWithoutResponse(bytes);
        } else {
          await target.writeValue(bytes);
        }
      }
    },
  };
}
