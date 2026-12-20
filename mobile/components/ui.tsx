import type { PropsWithChildren, ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius } from '@/constants/theme';

export function Screen({ children }: PropsWithChildren) {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.screen}>{children}</View>
    </SafeAreaView>
  );
}

export function PageHeading({ eyebrow, title, description }: { eyebrow?: string; title: string; description?: string }) {
  return (
    <View style={styles.heading}>
      {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
      <Text style={styles.title}>{title}</Text>
      {description ? <Text style={styles.description}>{description}</Text> : null}
    </View>
  );
}

export function Card({ children, style }: PropsWithChildren<{ style?: object }>) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function PrimaryButton({
  label,
  onPress,
  disabled,
  loading,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled || loading), busy: Boolean(loading) }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed, (disabled || loading) && styles.disabled]}
    >
      {loading ? <ActivityIndicator color={colors.surface} /> : <Text style={styles.primaryButtonText}>{label}</Text>}
    </Pressable>
  );
}

export function InlineButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.inlineButton}>
      <Text style={styles.inlineButtonText}>{label}</Text>
    </Pressable>
  );
}

export function Notice({ children, tone = 'error' }: { children: ReactNode; tone?: 'error' | 'info' | 'success' }) {
  const toneStyle = tone === 'error' ? styles.errorNotice : tone === 'success' ? styles.successNotice : styles.infoNotice;
  return <View accessibilityRole="alert" style={[styles.notice, toneStyle]}><Text style={styles.noticeText}>{children}</Text></View>;
}

export function LoadingState({ label = 'Chargement…' }: { label?: string }) {
  return (
    <View style={styles.loading} accessibilityLiveRegion="polite">
      <ActivityIndicator color={colors.teal} />
      <Text style={styles.muted}>{label}</Text>
    </View>
  );
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyMark}><Text style={styles.emptyMarkText}>✓</Text></View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.muted}>{description}</Text>
    </View>
  );
}

export function SectionTitle({ children }: PropsWithChildren) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  screen: { flex: 1, backgroundColor: colors.canvas, paddingHorizontal: 22 },
  heading: { gap: 8, paddingTop: 20, paddingBottom: 20 },
  eyebrow: { color: colors.teal, fontSize: 12, fontWeight: '800', letterSpacing: 1.4, textTransform: 'uppercase' },
  title: { color: colors.ink, fontSize: 30, fontWeight: '800', letterSpacing: -0.7 },
  description: { color: colors.muted, fontSize: 15, lineHeight: 22 },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.card, padding: 18, gap: 12 },
  primaryButton: { minHeight: 52, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.teal, borderRadius: radius.field, paddingHorizontal: 18 },
  primaryButtonText: { color: colors.surface, fontSize: 15, fontWeight: '800' },
  pressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
  disabled: { opacity: 0.55 },
  inlineButton: { paddingVertical: 8, paddingHorizontal: 4 },
  inlineButtonText: { color: colors.tealDark, fontSize: 14, fontWeight: '800' },
  notice: { borderRadius: radius.field, borderWidth: 1, padding: 13 },
  errorNotice: { borderColor: '#F3D0CC', backgroundColor: colors.dangerLight },
  infoNotice: { borderColor: colors.border, backgroundColor: colors.tealLight },
  successNotice: { borderColor: '#C7E4D8', backgroundColor: '#ECF8F1' },
  noticeText: { color: colors.ink, fontSize: 14, lineHeight: 20 },
  loading: { minHeight: 140, alignItems: 'center', justifyContent: 'center', gap: 12 },
  muted: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  empty: { alignItems: 'center', justifyContent: 'center', paddingVertical: 34, gap: 9 },
  emptyMark: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.tealLight, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  emptyMarkText: { color: colors.tealDark, fontWeight: '900', fontSize: 18 },
  emptyTitle: { color: colors.ink, fontSize: 16, fontWeight: '800' },
  sectionTitle: { color: colors.ink, fontSize: 17, fontWeight: '800', marginBottom: 2 },
});
