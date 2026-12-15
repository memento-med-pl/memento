import { useLocalSearchParams } from 'expo-router';

import { EventFormScreen } from '@/screens/EventFormScreen';

export default function EditEventRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <EventFormScreen id={Number(id)} />;
}
