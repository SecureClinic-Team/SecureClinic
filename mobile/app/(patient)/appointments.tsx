import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Card, EmptyState, LoadingState, Notice, PageHeading, PrimaryButton, Screen } from '@/components/ui';
import { ScreenHeader } from '@/components/screen-header';
import { colors, radius } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { bookAppointment, getAppointments, getDoctors, getDoctorSlots } from '@/services/clinic';
import type { Appointment, Doctor } from '@/types/api';
import { ApiError } from '@/utils/errors';
import { formatDateTime } from '@/utils/dates';

export default function AppointmentsScreen() {
  const { logout, token } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [slots, setSlots] = useState<string[]>([]);
  const [selectedDoctor, setSelectedDoctor] = useState<number | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [isBooking, setIsBooking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!token) return;
      setIsLoading(true);
      setError(null);
      try {
        const [nextAppointments, availableDoctors] = await Promise.all([getAppointments(token), getDoctors(token)]);
        if (!active) return;
        setAppointments(nextAppointments);
        setDoctors(availableDoctors);
        setSelectedDoctor((current) => current ?? availableDoctors[0]?.id ?? null);
      } catch (cause) {
        if (!active) return;
        if (cause instanceof ApiError && cause.status === 401) {
          await logout();
          return;
        }
        setError(cause instanceof Error ? cause.message : 'Impossible de charger les rendez-vous.');
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [token, logout]);

  useEffect(() => {
    let active = true;
    async function loadSlots() {
      if (!token || selectedDoctor === null) {
        setSlots([]);
        return;
      }
      setIsLoadingSlots(true);
      setSlots([]);
      setSelectedSlot(null);
      setError(null);
      try {
        const available = await getDoctorSlots(token, selectedDoctor);
        if (active) setSlots(available);
      } catch (cause) {
        if (!active) return;
        if (cause instanceof ApiError && cause.status === 401) {
          await logout();
          return;
        }
        setError(cause instanceof Error ? cause.message : 'Créneaux indisponibles.');
      } finally {
        if (active) setIsLoadingSlots(false);
      }
    }
    void loadSlots();
    return () => { active = false; };
  }, [token, selectedDoctor, logout]);

  async function confirmBooking() {
    if (!token || selectedDoctor === null || !selectedSlot) return;
    setIsBooking(true);
    setError(null);
    setSuccess(null);
    try {
      const created = await bookAppointment(token, selectedDoctor, selectedSlot);
      setSuccess(`Rendez-vous réservé pour le ${formatDateTime(created.starts_at)}.`);
      const updatedAppointments = await getAppointments(token);
      setAppointments(updatedAppointments);
      const available = await getDoctorSlots(token, selectedDoctor);
      setSlots(available);
      setSelectedSlot(null);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        await logout();
      } else {
        setError(cause instanceof Error ? cause.message : 'Réservation impossible.');
        if (cause instanceof ApiError && cause.status === 409) {
          const available = await getDoctorSlots(token, selectedDoctor).catch(() => []);
          setSlots(available);
          setSelectedSlot(null);
        }
      }
    } finally {
      setIsBooking(false);
    }
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ScreenHeader title="Rendez-vous" />
        <PageHeading title="Vos rendez-vous" description="Consultez vos visites et choisissez un créneau disponible." />
        {error ? <Notice>{error}</Notice> : null}
        {success ? <Notice tone="success">{success}</Notice> : null}

        <Card>
          <Text style={styles.sectionTitle}>Mes rendez-vous</Text>
          {isLoading ? <LoadingState label="Chargement…" /> : appointments.length === 0 ? (
            <EmptyState title="Rien de prévu" description="Vos rendez-vous réservés apparaîtront ici." />
          ) : appointments.map((appointment) => (
            <View key={appointment.id} style={styles.appointmentRow}>
              <View style={styles.dateMark}><Text style={styles.dateMarkText}>◷</Text></View>
              <View style={styles.appointmentDetails}>
                <Text style={styles.doctor}>{appointment.doctor}</Text>
                <Text style={styles.meta}>{appointment.specialty}</Text>
                <Text style={styles.meta}>{formatDateTime(appointment.starts_at)}</Text>
              </View>
              <View style={[styles.status, appointment.status === 'planned' ? styles.statusPlanned : styles.statusCancelled]}>
                <Text style={styles.statusText}>{appointment.status === 'planned' ? 'Prévu' : 'Annulé'}</Text>
              </View>
            </View>
          ))}
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>Réserver une visite</Text>
          {isLoading ? <LoadingState label="Chargement des médecins…" /> : doctors.length === 0 ? (
            <EmptyState title="Aucun médecin disponible" description="La liste des médecins n’est pas disponible pour le moment." />
          ) : (
            <>
              <Text style={styles.label}>Choisissez un médecin</Text>
              <View style={styles.doctorList}>
                {doctors.map((doctor) => {
                  const selected = doctor.id === selectedDoctor;
                  return (
                    <Pressable key={doctor.id} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => setSelectedDoctor(doctor.id)} style={[styles.doctorOption, selected && styles.doctorSelected]}>
                      <View style={[styles.radio, selected && styles.radioSelected]}>{selected ? <View style={styles.radioDot} /> : null}</View>
                      <View style={styles.doctorInfo}><Text style={styles.doctor}>{doctor.name}</Text><Text style={styles.meta}>{doctor.specialty}</Text></View>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.label}>Créneaux disponibles</Text>
              {isLoadingSlots ? <LoadingState label="Recherche de créneaux…" /> : slots.length === 0 ? (
                <Text style={styles.meta}>Aucun créneau disponible pour ce médecin.</Text>
              ) : (
                <View style={styles.slotGrid}>
                  {slots.map((slot) => {
                    const selected = slot === selectedSlot;
                    return (
                      <Pressable key={slot} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => setSelectedSlot(slot)} style={[styles.slot, selected && styles.slotSelected]}>
                        <Text style={[styles.slotText, selected && styles.slotTextSelected]}>{formatDateTime(slot)}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
              <PrimaryButton label="Confirmer le rendez-vous" disabled={!selectedSlot || isLoadingSlots} loading={isBooking} onPress={() => void confirmBooking()} />
            </>
          )}
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 18, paddingTop: 10, paddingBottom: 34 },
  sectionTitle: { color: colors.ink, fontSize: 17, fontWeight: '800', marginBottom: 2 },
  appointmentRow: { flexDirection: 'row', gap: 11, alignItems: 'center', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 14, marginTop: 3 },
  dateMark: { width: 40, height: 40, borderRadius: 14, backgroundColor: colors.tealLight, alignItems: 'center', justifyContent: 'center' },
  dateMarkText: { color: colors.teal, fontWeight: '900', fontSize: 18 },
  appointmentDetails: { flex: 1, gap: 2 },
  doctor: { color: colors.ink, fontSize: 14, fontWeight: '800' },
  meta: { color: colors.muted, fontSize: 12, lineHeight: 17 },
  status: { borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 5 },
  statusPlanned: { backgroundColor: '#E8F5ED' },
  statusCancelled: { backgroundColor: '#F4EAEA' },
  statusText: { color: colors.success, fontSize: 10, fontWeight: '800' },
  label: { color: colors.ink, fontSize: 13, fontWeight: '800', marginTop: 3 },
  doctorList: { gap: 8 },
  doctorOption: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 12 },
  doctorSelected: { borderColor: colors.teal, backgroundColor: '#F1FAF7' },
  radio: { width: 19, height: 19, borderRadius: 10, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  radioSelected: { borderColor: colors.teal },
  radioDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.teal },
  doctorInfo: { gap: 1 },
  slotGrid: { gap: 8 },
  slot: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 11 },
  slotSelected: { borderColor: colors.teal, backgroundColor: colors.tealLight },
  slotText: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  slotTextSelected: { color: colors.tealDark },
});
