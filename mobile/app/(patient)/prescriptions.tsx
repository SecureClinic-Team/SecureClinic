import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Card, EmptyState, LoadingState, Notice, PageHeading, Screen } from '@/components/ui';
import { ScreenHeader } from '@/components/screen-header';
import { colors } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { getPrescriptions, sharePrescriptionPdf } from '@/services/clinic';
import type { Prescription } from '@/types/api';
import { ApiError } from '@/utils/errors';
import { formatDateTime } from '@/utils/dates';

export default function PrescriptionsScreen() {
  const { logout, token } = useAuth();
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [sharingId, setSharingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!token) return;
      setIsLoading(true);
      setError(null);
      try {
        const items = await getPrescriptions(token);
        if (active) setPrescriptions(items);
      } catch (cause) {
        if (!active) return;
        if (cause instanceof ApiError && cause.status === 401) {
          await logout();
          return;
        }
        setError(cause instanceof Error ? cause.message : 'Ordonnances indisponibles.');
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [token, logout]);

  async function openPdf(id: number) {
    if (!token) return;
    setSharingId(id);
    setError(null);
    try {
      await sharePrescriptionPdf(token, id);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) await logout();
      else setError(cause instanceof Error ? cause.message : 'Impossible d’ouvrir le PDF.');
    } finally {
      setSharingId(null);
    }
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ScreenHeader title="Ordonnances" />
        <PageHeading title="Vos ordonnances" description="Retrouvez les prescriptions associées à votre compte patient." />
        <Notice tone="info">Seules les ordonnances de votre compte sont affichées.</Notice>
        {error ? <Notice>{error}</Notice> : null}
        {isLoading ? <LoadingState label="Chargement de vos ordonnances…" /> : prescriptions.length === 0 ? (
          <Card><EmptyState title="Aucune ordonnance" description="Les prescriptions de votre médecin apparaîtront ici." /></Card>
        ) : prescriptions.map((prescription) => (
          <Card key={prescription.id}>
            <View style={styles.heading}>
              <View style={styles.icon}><Text style={styles.iconText}>Rx</Text></View>
              <View style={styles.titleGroup}>
                <Text style={styles.medication}>{prescription.medication}</Text>
                <Text style={styles.meta}>{formatDateTime(prescription.issued_at)}</Text>
              </View>
            </View>
            <Text style={styles.instructions}>{prescription.instructions}</Text>
            <Text style={styles.meta}>Prescrit par {prescription.doctor}</Text>
            <Pressable accessibilityRole="button" accessibilityState={{ disabled: sharingId === prescription.id }} disabled={sharingId === prescription.id} onPress={() => void openPdf(prescription.id)} style={styles.pdfButton}>
              <Text style={styles.pdfButtonText}>{sharingId === prescription.id ? 'Préparation…' : 'Ouvrir ou partager le PDF'}</Text>
            </Pressable>
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16, paddingTop: 10, paddingBottom: 34 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  icon: { width: 38, height: 38, borderRadius: 13, backgroundColor: colors.tealLight, alignItems: 'center', justifyContent: 'center' },
  iconText: { color: colors.tealDark, fontWeight: '900', fontSize: 14 },
  titleGroup: { flex: 1, gap: 3 },
  medication: { color: colors.ink, fontSize: 16, fontWeight: '800' },
  instructions: { color: colors.ink, fontSize: 14, lineHeight: 21 },
  meta: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  pdfButton: { alignSelf: 'flex-start', paddingVertical: 8, paddingHorizontal: 2 },
  pdfButtonText: { color: colors.tealDark, fontWeight: '800', fontSize: 13 },
});
