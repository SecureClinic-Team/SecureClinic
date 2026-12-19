import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Redirect } from 'expo-router';
import { Card, Notice, PrimaryButton, Screen } from '@/components/ui';
import { colors, radius } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { ApiError } from '@/utils/errors';

export default function LoginScreen() {
  const { isRestoring, login, register, restoreMessage, user } = useAuth();
  const [isRegistering, setIsRegistering] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [requiresMfaCode, setRequiresMfaCode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isRestoring && user) return <Redirect href="/(patient)/home" />;

  async function submit() {
    setError(null);
    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || password.length === 0) {
      setError('Saisissez une adresse e-mail valide et votre mot de passe.');
      return;
    }
    if (isRegistering && name.trim().length < 2) {
      setError('Saisissez votre nom complet.');
      return;
    }
    if (isRegistering && (password.length < 12 || password !== passwordConfirmation)) {
      setError('Le mot de passe doit contenir au moins 12 caractères et les deux saisies doivent correspondre.');
      return;
    }
    if (requiresMfaCode && !/^\d{6}$/.test(mfaCode)) {
      setError('Saisissez le code à 6 chiffres de votre application d’authentification.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (isRegistering) {
        await register(name.trim(), cleanEmail, password, passwordConfirmation);
      } else {
        await login(cleanEmail, password, requiresMfaCode ? mfaCode : undefined);
      }
    } catch (cause) {
      if (cause instanceof ApiError && isMfaChallenge(cause.payload)) {
        setRequiresMfaCode(true);
        setError('Votre compte utilise la double authentification. Saisissez le code de votre application.');
        return;
      }
      setError(cause instanceof ApiError ? cause.message : cause instanceof Error ? cause.message : 'Connexion impossible. Réessayez.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Screen>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.brandRow}>
            <View style={styles.brandMark}><Text style={styles.brandMarkText}>S</Text></View>
            <Text style={styles.brandName}>SecureClinic</Text>
          </View>
          <View style={styles.hero}>
            <Text style={styles.eyebrow}>Votre espace patient</Text>
            <Text style={styles.title}>Vos soins,{ '\n' }en toute sérénité.</Text>
            <Text style={styles.subtitle}>Connectez-vous pour retrouver vos rendez-vous et vos informations de santé.</Text>
          </View>

          <Card style={styles.formCard}>
            <Text style={styles.formTitle}>Connexion</Text>
            {restoreMessage ? <Notice tone="info">{restoreMessage}</Notice> : null}
            {error ? <Notice>{error}</Notice> : null}
            {isRegistering ? <View style={styles.fieldGroup}>
              <Text style={styles.label}>Nom complet</Text>
              <TextInput accessibilityLabel="Nom complet" autoCapitalize="words" onChangeText={setName} placeholder="Votre nom" placeholderTextColor={colors.muted} style={styles.input} value={name} />
            </View> : null}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Adresse e-mail</Text>
              <TextInput
                accessibilityLabel="Adresse e-mail"
                autoCapitalize="none"
                autoComplete="email"
                autoCorrect={false}
                keyboardType="email-address"
                onChangeText={setEmail}
                placeholder="vous@exemple.fr"
                placeholderTextColor={colors.muted}
                returnKeyType="next"
                style={styles.input}
                textContentType="emailAddress"
                value={email}
              />
            </View>
            {requiresMfaCode && !isRegistering ? <View style={styles.fieldGroup}>
              <Text style={styles.label}>Code d’authentification</Text>
              <TextInput accessibilityLabel="Code d’authentification" autoComplete="one-time-code" keyboardType="number-pad" maxLength={6} onChangeText={setMfaCode} placeholder="000000" placeholderTextColor={colors.muted} style={styles.input} textContentType="oneTimeCode" value={mfaCode} />
            </View> : null}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Mot de passe</Text>
              <TextInput
                accessibilityLabel="Mot de passe"
                autoCapitalize="none"
                onChangeText={setPassword}
                onSubmitEditing={() => void submit()}
                placeholder="Votre mot de passe"
                placeholderTextColor={colors.muted}
                returnKeyType="go"
                secureTextEntry
                style={styles.input}
                textContentType="password"
                value={password}
              />
            </View>
            {isRegistering ? <View style={styles.fieldGroup}>
              <Text style={styles.label}>Confirmer le mot de passe</Text>
              <TextInput accessibilityLabel="Confirmer le mot de passe" autoCapitalize="none" onChangeText={setPasswordConfirmation} placeholder="Répétez le mot de passe" placeholderTextColor={colors.muted} secureTextEntry style={styles.input} textContentType="newPassword" value={passwordConfirmation} />
            </View> : null}
            <PrimaryButton label={isRegistering ? 'Créer mon compte patient' : 'Se connecter'} loading={isSubmitting} onPress={() => void submit()} />
            <Text accessibilityRole="button" onPress={() => { setIsRegistering((value) => !value); setRequiresMfaCode(false); setError(null); }} style={styles.modeToggle}>
              {isRegistering ? 'Déjà un compte ? Se connecter' : 'Nouveau patient ? Créer un compte'}
            </Text>
            <Text style={styles.privacyNote}>Vos informations sont transmises de façon sécurisée.</Text>
          </Card>
          <Text style={styles.footer}>Un problème de connexion ? Contactez votre clinique.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', paddingTop: 30, paddingBottom: 28, gap: 22 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandMark: { width: 38, height: 38, borderRadius: 13, backgroundColor: colors.teal, alignItems: 'center', justifyContent: 'center' },
  brandMarkText: { color: colors.surface, fontSize: 20, fontWeight: '900' },
  brandName: { color: colors.ink, fontSize: 17, fontWeight: '800', letterSpacing: -0.2 },
  hero: { gap: 10, paddingTop: 12 },
  eyebrow: { color: colors.teal, fontSize: 12, fontWeight: '800', letterSpacing: 1.2, textTransform: 'uppercase' },
  title: { color: colors.ink, fontSize: 37, fontWeight: '900', lineHeight: 43, letterSpacing: -1.2 },
  subtitle: { maxWidth: 330, color: colors.muted, fontSize: 15, lineHeight: 23 },
  formCard: { gap: 17, padding: 20 },
  formTitle: { color: colors.ink, fontSize: 20, fontWeight: '800' },
  fieldGroup: { gap: 7 },
  label: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  input: { minHeight: 50, borderWidth: 1, borderColor: colors.border, borderRadius: radius.field, backgroundColor: colors.surface, paddingHorizontal: 14, color: colors.ink, fontSize: 15 },
  privacyNote: { color: colors.muted, fontSize: 12, textAlign: 'center' },
  modeToggle: { color: colors.tealDark, fontWeight: '700', fontSize: 13, textAlign: 'center', padding: 4 },
  footer: { color: colors.muted, textAlign: 'center', fontSize: 13 },
});

function isMfaChallenge(payload: unknown): boolean {
  return typeof payload === 'object' && payload !== null && 'requires_mfa_code' in payload && payload.requires_mfa_code === true;
}
