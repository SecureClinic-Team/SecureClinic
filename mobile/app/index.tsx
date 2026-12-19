import { Redirect } from 'expo-router';
import { LoadingState, Screen } from '@/components/ui';
import { useAuth } from '@/contexts/auth-context';

export default function IndexScreen() {
  const { isRestoring, user } = useAuth();
  if (isRestoring) return <Screen><LoadingState label="Vérification de votre session…" /></Screen>;
  return <Redirect href={user ? '/(patient)/home' : '/(auth)/login'} />;
}
