import { Redirect, Stack } from 'expo-router';
import { LoadingState, Screen } from '@/components/ui';
import { useAuth } from '@/contexts/auth-context';
import { colors } from '@/constants/theme';

export default function PatientLayout() {
  const { isRestoring, user } = useAuth();
  if (isRestoring) return <Screen><LoadingState label="Vérification de votre session…" /></Screen>;
  if (!user) return <Redirect href="/(auth)/login" />;

  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.canvas } }} />;
}
