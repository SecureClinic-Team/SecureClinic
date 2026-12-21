import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Card, EmptyState, LoadingState, Notice, PageHeading, Screen } from '@/components/ui';
import { ScreenHeader } from '@/components/screen-header';
import { colors } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { getPatientRecords } from '@/services/clinic';
import type { PatientRecord } from '@/types/api';
import { ApiError } from '@/utils/errors';
import { formatDateTime } from '@/utils/dates';

export default function RecordsScreen() {
  const { logout, token } = useAuth();
  const [records, setRecords] = useState<PatientRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!token) return;
      setIsLoading(true);
      setError(null);
      try {
        const items = await getPatientRecords(token);
        if (active) setRecords(items);
      } catch (cause) {
        if (!active) return;
        if (cause instanceof ApiError && cause.status === 401) {
          await logout();
          return;
        }
        setError(cause instanceof Error ? cause.message : 'Dossier indisponible.');
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [token, logout]);

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ScreenHeader title="Dossier médical" />
        <PageHeading title="Votre dossier" description="Les informations médicales de votre compte, consultables en toute confidentialité." />
        <Notice tone="info">Ces informations sont privées et proviennent uniquement de votre compte patient.</Notice>
        {error ? <Notice>{error}</Notice> : null}
        {isLoading ? <LoadingState label="Chargement de votre dossier…" /> : records.length === 0 ? (
          <Card><EmptyState title="Aucune entrée pour le moment" description="Les informations ajoutées à votre dossier apparaîtront ici." /></Card>
        ) : records.map((record) => (
          <Card key={record.id}>
            <View style={styles.recordHeader}>
              <View style={styles.recordIcon}><Text style={styles.recordIconText}>▤</Text></View>
              <View style={styles.recordTitleGroup}>
                <Text style={styles.recordTitle}>{record.title}</Text>
                {record.created_at ? <Text style={styles.meta}>{formatDateTime(record.created_at)}</Text> : null}
              </View>
            </View>
            {record.details ? <Text style={styles.details}>{record.details}</Text> : <Text style={styles.meta}>Aucun détail fourni.</Text>}
            {record.doctor ? <Text style={styles.doctor}>Ajouté par {record.doctor}</Text> : null}
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16, paddingTop: 10, paddingBottom: 34 },
  recordHeader: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  recordIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: colors.tealLight, alignItems: 'center', justifyContent: 'center' },
  recordIconText: { color: colors.tealDark, fontWeight: '900', fontSize: 18 },
  recordTitleGroup: { flex: 1, gap: 3 },
  recordTitle: { color: colors.ink, fontSize: 16, fontWeight: '800' },
  meta: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  details: { color: colors.ink, fontSize: 14, lineHeight: 21 },
  doctor: { color: colors.muted, fontSize: 12, fontWeight: '700' },
});
