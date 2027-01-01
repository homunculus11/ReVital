import AsyncStorage from '@react-native-async-storage/async-storage';
import { StorageAccessFramework as folders } from 'expo-file-system/legacy';

export const keys = {
  wellbeing: 'revital.wellbeing.v1',
  personal: 'revital.personal.v1',
  water: 'revital.water.v1',
  sound: 'revital.soundEffects.v1',
};

// Keep writes ordered even when a page is unmounted during a save.
let pending = Promise.resolve();
export function saveRecord(key: string, value: string) {
  const write = pending.then(() => AsyncStorage.setItem(key, value));
  pending = write.catch(() => {});
  return write;
}

export async function readRecord(key: string) {
  await pending;
  return AsyncStorage.getItem(key);
}

export async function clearRecords() {
  await pending;
  await AsyncStorage.multiRemove(Object.values(keys));
}

export async function exportRecords(current: {
  tasks: readonly unknown[];
  wellbeing: object;
  water: object;
  soundEffects: boolean;
}) {
  const personal = await readRecord(keys.personal);
  const now = new Date().toISOString();
  const contents = JSON.stringify({
    formatVersion: 1,
    exportedAt: now,
    ...current,
    personal: personal ? JSON.parse(personal) : { events: [], goals: [] },
  }, null, 2);
  const destination = await folders.requestDirectoryPermissionsAsync();
  if (!destination.granted) return;
  const name = 'ReVital-' + now.slice(0, 19).replace(/:/g, '-') + '.json';
  const uri = await folders.createFileAsync(destination.directoryUri, name, 'application/json');
  await folders.writeAsStringAsync(uri, contents);
  return name;
}
