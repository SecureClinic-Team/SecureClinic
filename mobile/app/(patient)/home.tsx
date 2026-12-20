import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { Href } from 'expo-router';
import { Card, InlineButton, LoadingState, Notice, PageHeading, Screen, SectionTitle } from '@/components/ui';
import { colors, radius } from '@/constants/theme';
import { ScreenHeader } from '@/components/screen-header';
import { useAuth } from '@/contexts/auth-context';
import { getAppointments } from '@/services/clinic';
import type { Appointment } from '@/types/api';
import { ApiError } from '@/utils/errors';
import { formatDateTime } from '@/utils/dates';

export default function PatientHomeScreen() {
  const router = useRouter();
  const { logout, token, user } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadUpcoming() {
      if (!token) return;
      setIsLoading(true);
      try {
        const items = await getAppointments(token);
        if (active) setAppointments(items.filter((item) => item.status === 'planned'));
      } catch (cause) {
        if (!active) return;
        if (cause instanceof ApiError && cause.status === 401) {
          await logout();
          return;
        }
        setError(cause instanceof Error ? cause.message : 'Rendez-vous indisponibles.');
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void loadUpcoming();
    return () => { active = false; };
  }, [token, logout]);

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ScreenHeader title="SecureClinic" back={false} />
        <PageHeading
          eyebrow="Espace patient"
          title={`Bonjour${user?.name ? `, ${user.name.split(' ')[0]}` : ''}.`}
          description="Retrouvez vos rendez-vous et vos informations de santé au même endroit."
        />
        {error ? <Notice>{error}</Notice> : null}

        <Card style={styles.nextCard}>
          <View style={styles.nextTop}>
            <View style={styles.iconBubble}><Text style={styles.icon}>✚</Text></View>
            <Text style={styles.cardEyebrow}>À venir</Text>
          </View>
          {isLoading ? <LoadingState label="Chargement de vos rendez-vous…" /> : appointments.length > 0 ? (
            <View style={styles.nextDetails}>
              <Text style={styles.doctorName}>{appointments[0].doctor}</Text>
              <Text style={styles.specialty}>{appointments[0].specialty}</Text>
              <Text style={styles.date}>{formatDateTime(appointments[0].starts_at)}</Text>
              <InlineButton label="Voir mes rendez-vous →" onPress={() => router.push('/(patient)/appointments')} />
            </View>
          ) : (
            <View style={styles.nextDetails}>
              <Text style={styles.doctorName}>Aucun rendez-vous prévu</Text>
              <Text style={styles.muted}>Choisissez un médecin et un créneau qui vous convient.</Text>
              <InlineButton label="Prendre rendez-vous →" onPress={() => router.push('/(patient)/appointments')} />
            </View>
          )}
        </Card>

        <View style={styles.sectionHeader}><SectionTitle>Vos services</SectionTitle><Text style={styles.sectionHint}>Accès rapide</Text></View>
        <View style={styles.actions}>
          <ActionCard icon="◷" title="Rendez-vous" subtitle="Consulter ou réserver" onPress={() => router.push('/(patient)/appointments')} />
          <ActionCard icon="▤" title="Dossier médical" subtitle="Vos informations de santé" onPress={() => router.push('/(patient)/records')} />
          <ActionCard icon="Rx" title="Ordonnances" subtitle="Vos prescriptions" onPress={() => router.push('/prescriptions' as Href)} />
        </View>

        <Card style={styles.privacyCard}>
          <View style={styles.privacyIcon}><Text style={styles.privacyIconText}>⌑</Text></View>
          <View style={styles.privacyCopy}>
            <Text style={styles.privacyTitle}>Vos données restent privées</Text>
            <Text style={styles.muted}>Seules les informations de votre compte sont affichées.</Text>
          </View>
        </Card>

        <Pressable accessibilityRole="button" onPress={() => void logout()} style={styles.logout}>
          <Text style={styles.logoutText}>Se déconnecter</Text>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

function ActionCard({ icon, title, subtitle, onPress }: { icon: string; title: string; subtitle: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.actionCard, pressed && styles.pressed]}>
      <View style={styles.actionIcon}><Text style={styles.actionIconText}>{icon}</Text></View>
      <Text style={styles.actionTitle}>{title}</Text>
      <Text style={styles.actionSubtitle}>{subtitle}</Text>
      <Text style={styles.arrow}>→</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { gap: 20, paddingTop: 10, paddingBottom: 32 },
  nextCard: { backgroundColor: colors.tealDark, borderColor: colors.tealDark, minHeight: 204 },
  nextTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBubble: { width: 34, height: 34, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  icon: { color: colors.surface, fontSize: 17, fontWeight: '800' },
  cardEyebrow: { color: '#D4F1EA', fontWeight: '800', letterSpacing: 0.8, fontSize: 12, textTransform: 'uppercase' },
  nextDetails: { gap: 6 },
  doctorName: { color: colors.surface, fontSize: 20, fontWeight: '800' },
  specialty: { color: '#D4F1EA', fontSize: 14 },
  date: { color: colors.surface, fontSize: 14, fontWeight: '700', marginTop: 7 },
  muted: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionHint: { color: colors.muted, fontSize: 12 },
  actions: { flexDirection: 'row', gap: 12 },
  actionCard: { flex: 1, minHeight: 164, backgroundColor: colors.surface, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border, padding: 15, gap: 9 },
  actionIcon: { width: 36, height: 36, borderRadius: 13, backgroundColor: colors.tealLight, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  actionIconText: { color: colors.tealDark, fontWeight: '900', fontSize: 19 },
  actionTitle: { color: colors.ink, fontSize: 14, fontWeight: '800' },
  actionSubtitle: { color: colors.muted, fontSize: 12, lineHeight: 17 },
  arrow: { color: colors.teal, fontSize: 17, fontWeight: '800', marginTop: 'auto', alignSelf: 'flex-end' },
  pressed: { opacity: 0.8 },
  privacyCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 15 },
  privacyIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: '#F2F5E9', alignItems: 'center', justifyContent: 'center' },
  privacyIconText: { color: colors.success, fontSize: 20, fontWeight: '900' },
  privacyCopy: { flex: 1, gap: 3 },
  privacyTitle: { color: colors.ink, fontWeight: '800', fontSize: 13 },
  logout: { alignItems: 'center', padding: 12 },
  logoutText: { color: colors.muted, fontSize: 14, fontWeight: '700' },
});
