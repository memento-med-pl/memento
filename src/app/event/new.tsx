import { useLocalSearchParams } from 'expo-router';

import type { EventType } from '@/lib/events';
import { EventFormScreen } from '@/screens/EventFormScreen';

export default function NewEventRoute() {
  const p = useLocalSearchParams<{ date?: string; type?: EventType; subjectId?: string; assessmentId?: string }>();
  return (
    <EventFormScreen
      date={p.date}
      type={p.type}
      subjectId={p.subjectId ? Number(p.subjectId) : undefined}
      assessmentId={p.assessmentId ? Number(p.assessmentId) : undefined}
    />
  );
}
