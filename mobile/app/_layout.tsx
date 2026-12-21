import { Stack } from 'expo-router';
import { StatusBar } from 'react-native';
import { AuthProvider } from '@/contexts/auth-context';
import { colors } from '@/constants/theme';

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar barStyle="dark-content" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.canvas }, animation: 'fade' }} />
    </AuthProvider>
  );
}
