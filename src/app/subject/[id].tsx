import { useLocalSearchParams } from 'expo-router';

import { SubjectDetailScreen } from '@/screens/SubjectDetailScreen';

export default function SubjectRoute() {
  const { id, tab, add } = useLocalSearchParams<{ id: string; tab?: string; add?: string }>();
  return (
    <SubjectDetailScreen
      id={Number(id)}
      initialTab={tab === 'absences' || tab === 'settings' ? tab : 'points'}
      openAdd={add === '1'}
    />
  );
}
