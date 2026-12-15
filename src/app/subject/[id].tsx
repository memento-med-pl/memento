import { useLocalSearchParams } from 'expo-router';

import { SubjectDetailScreen } from '@/screens/SubjectDetailScreen';

export default function SubjectRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <SubjectDetailScreen id={Number(id)} />;
}
