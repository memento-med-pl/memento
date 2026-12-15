import { getAppSettings } from '@/db/settings';
import { useLiveQuery } from '@/db/useLiveQuery';

export function useAppSettings() {
  const { data } = useLiveQuery(getAppSettings);
  return data;
}
