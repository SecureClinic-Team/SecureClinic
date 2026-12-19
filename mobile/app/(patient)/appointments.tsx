import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Card, EmptyState, LoadingState, Notice, PageHeading, PrimaryButton, Screen } from '@/components/ui';
import { ScreenHeader } from '@/components/screen-header';
import { colors, radius } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { bookAppointment, cancelAppointment, getAppointments, getDoctors, getDoctorSlots } from '@/services/clinic';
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
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [calendarMonth, setCalendarMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [isBooking, setIsBooking] = useState(false);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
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
      setSelectedDate(null);
      setError(null);
      try {
        const available = await getDoctorSlots(token, selectedDoctor);
        if (active) {
          setSlots(available);
          const firstDateKey = available.map(dateKeyFromIso).find((key): key is string => key !== null) ?? null;
          setSelectedDate(firstDateKey);
          if (firstDateKey) {
            const [year, month] = firstDateKey.split('-').map(Number);
            setCalendarMonth(new Date(year, month - 1, 1));
          }
        }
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

  const availableDateKeys = new Set(slots.map(dateKeyFromIso).filter((key): key is string => key !== null));
  const selectedDateSlots = slots.filter((slot) => dateKeyFromIso(slot) === selectedDate);
  const calendarCells = getCalendarCells(calendarMonth);
  const firstAvailableDate = slots.map(dateKeyFromIso).filter((key): key is string => key !== null).sort()[0];
  const lastAvailableDate = slots.map(dateKeyFromIso).filter((key): key is string => key !== null).sort().at(-1);
  const previousMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1);
  const nextMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1);
  const canShowPreviousMonth = Boolean(firstAvailableDate && monthKey(previousMonth) >= firstAvailableDate.slice(0, 7));
  const canShowNextMonth = Boolean(lastAvailableDate && monthKey(nextMonth) <= lastAvailableDate.slice(0, 7));

  function requestCancellation(appointment: Appointment) {
    Alert.alert('Annuler le rendez-vous ?', 'Cette action annulera votre rendez-vous.', [
      { text: 'Garder', style: 'cancel' },
      { text: 'Annuler le rendez-vous', style: 'destructive', onPress: () => void performCancellation(appointment.id) },
    ]);
  }

  async function performCancellation(appointmentId: number) {
    if (!token) return;
    setCancellingId(appointmentId);
    setError(null);
    setSuccess(null);
    try {
      await cancelAppointment(token, appointmentId);
      setAppointments(await getAppointments(token));
      setSuccess('Votre rendez-vous a été annulé.');
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) await logout();
      else setError(cause instanceof Error ? cause.message : 'Annulation impossible.');
    } finally {
      setCancellingId(null);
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
              {appointment.status === 'planned' ? <Pressable accessibilityRole="button" disabled={cancellingId === appointment.id} onPress={() => requestCancellation(appointment)} style={styles.cancelButton}>
                <Text style={styles.cancelText}>{cancellingId === appointment.id ? '…' : 'Annuler'}</Text>
              </Pressable> : null}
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

              <Text style={styles.label}>Choisissez une date</Text>
              {isLoadingSlots ? <LoadingState label="Recherche de créneaux…" /> : slots.length === 0 ? (
                <Text style={styles.meta}>Aucun créneau disponible pour ce médecin.</Text>
              ) : (
                <View style={styles.calendar}>
                  <View style={styles.monthHeader}>
                    <Pressable accessibilityRole="button" accessibilityLabel="Mois précédent" disabled={!canShowPreviousMonth} onPress={() => setCalendarMonth(previousMonth)} style={styles.monthButton}>
                      <Text style={[styles.monthButtonText, !canShowPreviousMonth && styles.monthButtonDisabled]}>‹</Text>
                    </Pressable>
                    <Text style={styles.monthTitle}>{formatMonth(calendarMonth)}</Text>
                    <Pressable accessibilityRole="button" accessibilityLabel="Mois suivant" disabled={!canShowNextMonth} onPress={() => setCalendarMonth(nextMonth)} style={styles.monthButton}>
                      <Text style={[styles.monthButtonText, !canShowNextMonth && styles.monthButtonDisabled]}>›</Text>
                    </Pressable>
                  </View>
                  <View style={styles.calendarGrid}>
                    {WEEKDAYS.map((weekday) => <Text key={weekday} style={styles.weekday}>{weekday}</Text>)}
                    {calendarCells.map((date, index) => {
                      if (!date) return <View key={`empty-${index}`} style={styles.dayCell} />;
                      const key = localDateKey(date);
                      const isAvailable = availableDateKeys.has(key);
                      const isSelected = selectedDate === key;
                      return (
                        <Pressable
                          key={key}
                          accessibilityRole="button"
                          accessibilityLabel={`${date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}${isAvailable ? ', disponible' : ', indisponible'}`}
                          accessibilityState={{ selected: isSelected, disabled: !isAvailable }}
                          disabled={!isAvailable}
                          onPress={() => { setSelectedDate(key); setSelectedSlot(null); }}
                          style={[styles.dayCell, isAvailable && styles.dayAvailable, isSelected && styles.daySelected]}
                        >
                          <Text style={[styles.dayText, isAvailable && styles.dayTextAvailable, isSelected && styles.dayTextSelected]}>{date.getDate()}</Text>
                          {isAvailable ? <View style={[styles.dayDot, isSelected && styles.dayDotSelected]} /> : null}
                        </Pressable>
                      );
                    })}
                  </View>
                  <Text style={styles.label}>Horaires disponibles</Text>
                  {!selectedDate ? (
                    <Text style={styles.meta}>Aucune date disponible pour ce médecin.</Text>
                  ) : selectedDateSlots.length === 0 ? (
                    <Text style={styles.meta}>Aucun horaire disponible à cette date.</Text>
                  ) : (
                    <View style={styles.slotGrid}>
                      {selectedDateSlots.map((slot) => {
                        const selected = slot === selectedSlot;
                        return (
                          <Pressable key={slot} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => setSelectedSlot(slot)} style={[styles.slot, selected && styles.slotSelected]}>
                            <Text style={[styles.slotText, selected && styles.slotTextSelected]}>{formatTime(slot)}</Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  )}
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

const WEEKDAYS = ['Lu', 'Ma', 'Me', 'Je', 'Ve', 'Sa', 'Di'];

function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function dateKeyFromIso(value: string): string | null {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : localDateKey(date);
}

function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonth(date: Date): string {
  return new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(date);
}

function formatTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Heure indisponible' : new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' }).format(date);
}

function getCalendarCells(month: Date): Array<Date | null> {
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1);
  const offset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  return [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => new Date(month.getFullYear(), month.getMonth(), index + 1)),
  ];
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
  cancelButton: { paddingVertical: 8, paddingHorizontal: 6 },
  cancelText: { color: colors.danger, fontSize: 12, fontWeight: '800' },
  label: { color: colors.ink, fontSize: 13, fontWeight: '800', marginTop: 3 },
  doctorList: { gap: 8 },
  doctorOption: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 12 },
  doctorSelected: { borderColor: colors.teal, backgroundColor: '#F1FAF7' },
  radio: { width: 19, height: 19, borderRadius: 10, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  radioSelected: { borderColor: colors.teal },
  radioDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.teal },
  doctorInfo: { gap: 1 },
  calendar: { gap: 10 },
  monthHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  monthButton: { width: 38, height: 38, borderRadius: 13, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  monthButtonText: { color: colors.ink, fontSize: 25, lineHeight: 29 },
  monthButtonDisabled: { color: colors.border },
  monthTitle: { color: colors.ink, fontSize: 15, fontWeight: '800', textTransform: 'capitalize' },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  weekday: { width: '14.2857%', height: 34, textAlign: 'center', textAlignVertical: 'center', color: colors.muted, fontSize: 11, fontWeight: '800' },
  dayCell: { width: '14.2857%', height: 43, alignItems: 'center', justifyContent: 'center', borderRadius: 13 },
  dayAvailable: { backgroundColor: '#F1FAF7' },
  daySelected: { backgroundColor: colors.teal },
  dayText: { color: colors.muted, fontSize: 13 },
  dayTextAvailable: { color: colors.tealDark, fontWeight: '800' },
  dayTextSelected: { color: colors.surface },
  dayDot: { position: 'absolute', bottom: 4, width: 4, height: 4, borderRadius: 2, backgroundColor: colors.teal },
  dayDotSelected: { backgroundColor: colors.surface },
  slotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slot: { minWidth: 88, alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 11 },
  slotSelected: { borderColor: colors.teal, backgroundColor: colors.tealLight },
  slotText: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  slotTextSelected: { color: colors.tealDark },
});
