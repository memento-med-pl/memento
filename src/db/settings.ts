import type { AppSettings } from './model';
import { getData, mutate } from './store';

export type { AppSettings };

export async function getAppSettings(): Promise<AppSettings> {
  return getData().settings;
}

export async function updateSettings(patch: Partial<AppSettings>): Promise<void> {
  await mutate((d) => {
    d.settings = { ...d.settings, ...patch };
  });
}
