import { useLayoutEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, View, useColorScheme } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import type { ScreenProps } from '../App';
import { failed } from '../DumpRow';
import { checkServer, type ServerCheck } from '../../../src/core/connection';
import { connect, signIn, switchTo, useSession, useSnapshot } from '../notebook';
import { origin } from '../origin';
import { registry } from '../profiles';
import { radius, surfaceShadow, useColors, type Colors } from '../theme';
import { Button, Icon, icons, Mark, Row, Section, syncLabel, syncTint } from '../ui';

export function Settings({ navigation }: ScreenProps<'Settings'>) {
  const session = useSession();
  const snapshot = useSnapshot();
  const colors = useColors();
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const server = session.profile.server;
  const [switching, setSwitching] = useState(false);
  const others = registry.others();

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => <Button title="Done" onPress={() => navigation.goBack()} />,
    });
  }, [navigation]);

  return (
    <KeyboardAwareScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      bottomOffset={24}
    >
      {session.firstRun ? (
        <View
          style={[
            styles.welcome,
            surfaceShadow(scheme),
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Mark size={42} />
          <View style={styles.welcomeText}>
            <Text style={[styles.headline, { color: colors.foreground }]}>Dump is ready</Text>
            <Text style={[styles.body, { color: colors.muted }]}>
              Your notes are saved on this phone right away. Connect your server below to sync them
              with your other devices.
            </Text>
          </View>
        </View>
      ) : null}
      {session.openError ? (
        <View
          style={[
            styles.alertBanner,
            { backgroundColor: colors.destructiveSoft, borderColor: colors.destructive },
          ]}
        >
          <Text style={[styles.body, { color: colors.destructive }]}>{session.openError}</Text>
        </View>
      ) : null}

      <Section
        title="Sync"
        footer={snapshot.syncError && snapshot.sync !== 'synced' ? snapshot.syncError : undefined}
      >
        <Row last={!server}>
          <View
            style={[styles.statusRing, { backgroundColor: `${syncTint(snapshot.sync, colors)}28` }]}
          >
            <View style={[styles.status, { backgroundColor: syncTint(snapshot.sync, colors) }]} />
          </View>
          <Text style={[styles.label, { color: colors.foreground }]}>
            {syncLabel(snapshot.sync)}
          </Text>
          {snapshot.sync === 'error' ? (
            <Button
              title="Retry"
              kind="secondary"
              onPress={() => void session.client.syncNow()}
              style={styles.inlineButton}
            />
          ) : null}
        </Row>
        {server ? (
          <Row last>
            <Text style={[styles.label, { color: colors.foreground }]}>Server</Text>
            <Text selectable style={[styles.value, { color: colors.muted }]} numberOfLines={1}>
              {server.baseUrl}
            </Text>
          </Row>
        ) : null}
      </Section>

      {server && snapshot.sync === 'signed-out' ? <SignIn colors={colors} /> : null}

      {server ? (
        <Section
          title="Another server"
          footer="Switching opens that server’s own notebook. Notes stay with their server; move them with export and import in the web app."
        >
          {switching ? (
            <ServerConnection action="Switch to This Server" colors={colors} />
          ) : (
            <Row onPress={() => setSwitching(true)} last>
              <Text style={[styles.label, { color: colors.tint, fontWeight: '600' }]}>
                Switch to another server…
              </Text>
              <Icon name={icons.chevron} size={13} color={colors.faint} />
            </Row>
          )}
        </Section>
      ) : (
        <Section
          title="Connect your server"
          footer="This notebook lives only on this phone. Your notes here will be added to the server’s notebook."
        >
          <ServerConnection action="Connect and Sync" colors={colors} />
        </Section>
      )}

      {others.length > 0 ? (
        <Section title="Other notebooks on this phone">
          {others.map((profile, index) => (
            <Row
              key={profile.id}
              last={index === others.length - 1}
              onPress={() => void switchTo(profile).catch(failed)}
              accessibilityLabel={`Open ${profile.server?.baseUrl ?? 'This phone only'}`}
            >
              <Text style={[styles.label, { color: colors.foreground }]} numberOfLines={1}>
                {profile.server ? new URL(profile.server.baseUrl).host : 'This phone only'}
              </Text>
              <Text style={[styles.openAction, { color: colors.tint }]}>Open</Text>
            </Row>
          ))}
        </Section>
      ) : null}

      <Advanced
        colors={colors}
        server={server?.baseUrl}
        retry={() => void session.client.syncNow()}
      />
    </KeyboardAwareScrollView>
  );
}

function ServerConnection({ action, colors }: { action: string; colors: Colors }) {
  const [address, setAddress] = useState('');
  const [key, setKey] = useState('');
  const [checked, setChecked] = useState<ServerCheck | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [focusedField, setFocusedField] = useState<'address' | 'key' | null>(null);

  const run = async (work: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  };
  const check = () =>
    void run(async () => {
      setChecked(await checkServer(address));
    });
  const join = () =>
    void run(async () => {
      if (checked) await connect(checked, key);
    });

  return (
    <View style={styles.form}>
      <TextInput
        value={address}
        onFocus={() => setFocusedField('address')}
        onBlur={() => setFocusedField(null)}
        onChangeText={(text) => {
          setAddress(text);
          setChecked(null);
          setError(null);
        }}
        placeholder="https://dump-api.example.com"
        placeholderTextColor={colors.faint}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        textContentType="URL"
        returnKeyType="go"
        onSubmitEditing={check}
        accessibilityLabel="Server address"
        style={[
          styles.field,
          {
            color: colors.foreground,
            backgroundColor: colors.fill,
            borderColor: focusedField === 'address' ? colors.borderStrong : colors.border,
          },
        ]}
      />
      {checked ? (
        <>
          <View style={[styles.foundBanner, { backgroundColor: colors.soft }]}>
            <Icon name={icons.checked} size={16} color={colors.tint} />
            <Text style={[styles.foundText, { color: colors.foreground }]}>
              Dump server found · Automatic filing {checked.classify ? 'available' : 'off'}
            </Text>
          </View>
          {checked.auth === 'owner-key' ? (
            <>
              <TextInput
                value={key}
                onFocus={() => setFocusedField('key')}
                onBlur={() => setFocusedField(null)}
                onChangeText={setKey}
                placeholder="Owner key"
                placeholderTextColor={colors.faint}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="password"
                returnKeyType="go"
                onSubmitEditing={join}
                accessibilityLabel="Owner key"
                style={[
                  styles.field,
                  {
                    color: colors.foreground,
                    backgroundColor: colors.fill,
                    borderColor: focusedField === 'key' ? colors.borderStrong : colors.border,
                  },
                ]}
              />
              <Button title={action} kind="prominent" onPress={join} disabled={busy || !key} />
            </>
          ) : (
            <Text style={[styles.body, { color: colors.destructive }]}>
              This server has no owner key yet. Set OWNER_KEY on it, redeploy, then check again.
            </Text>
          )}
        </>
      ) : (
        <Button
          title="Check Server"
          kind="prominent"
          onPress={check}
          disabled={busy || !address.trim()}
        />
      )}
      {busy ? <ActivityIndicator color={colors.tint} /> : null}
      {error ? <Text style={[styles.body, { color: colors.destructive }]}>{error}</Text> : null}
    </View>
  );
}

function SignIn({ colors }: { colors: Colors }) {
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [focused, setFocused] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async () => {
    if (busy || !key) return;
    setBusy(true);
    setError(null);
    try {
      await signIn(key);
      setKey('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Section
      title="Sign in"
      footer="This phone is signed out. Your notes are still here; enter the owner key to sync again."
    >
      <View style={styles.form}>
        <TextInput
          value={key}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChangeText={setKey}
          placeholder="Owner key"
          placeholderTextColor={colors.faint}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          textContentType="password"
          onSubmitEditing={() => void submit()}
          accessibilityLabel="Owner key"
          style={[
            styles.field,
            {
              color: colors.foreground,
              backgroundColor: colors.fill,
              borderColor: focused ? colors.borderStrong : colors.border,
            },
          ]}
        />
        <Button
          title="Sign In"
          kind="prominent"
          onPress={() => void submit()}
          disabled={busy || !key}
        />
        {error ? <Text style={[styles.body, { color: colors.destructive }]}>{error}</Text> : null}
      </View>
    </Section>
  );
}

function Advanced({
  colors,
  server,
  retry,
}: {
  colors: Colors;
  server: string | undefined;
  retry: () => void;
}) {
  const [address, setAddress] = useState(origin.chosen() ?? '');
  const [focused, setFocused] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const change = (text: string) => {
    setAddress(text);
    try {
      origin.choose(text);
      setError(null);
    } catch {
      // Explained on end editing.
    }
  };
  const finish = () => {
    setFocused(false);
    try {
      setAddress(origin.choose(address) ?? '');
      setError(null);
      retry();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    }
  };
  return (
    <Section
      title="Web app address"
      footer={
        error ??
        'Servers answer only the web app addresses listed in their ALLOWED_CLIENT_ORIGINS, and this phone introduces itself as one. Leave it empty to use the hosted app (or the dev client for a localhost server).'
      }
    >
      <View style={styles.form}>
        <TextInput
          value={address}
          onFocus={() => setFocused(true)}
          onChangeText={change}
          onEndEditing={finish}
          placeholder={origin.standard(server)}
          placeholderTextColor={colors.faint}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          returnKeyType="done"
          accessibilityLabel="Web app address"
          style={[
            styles.field,
            {
              color: colors.foreground,
              backgroundColor: colors.fill,
              borderColor: focused ? colors.borderStrong : colors.border,
            },
          ]}
        />
      </View>
    </Section>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 48 },
  welcome: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    marginHorizontal: 16,
    marginTop: 20,
    padding: 18,
    borderRadius: radius.card,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
  },
  welcomeText: { flex: 1, gap: 4 },
  headline: { fontSize: 18, fontWeight: '700', letterSpacing: -0.3 },
  body: { fontSize: 14.5, lineHeight: 20 },
  alertBanner: {
    marginHorizontal: 16,
    marginTop: 16,
    padding: 14,
    borderRadius: radius.control,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
  },
  label: { flex: 1, fontSize: 16, fontWeight: '500' },
  value: { fontSize: 15, flexShrink: 1 },
  openAction: { fontSize: 16, fontWeight: '600' },
  statusRing: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  status: { width: 9, height: 9, borderRadius: 4.5 },
  inlineButton: { minHeight: 34, paddingVertical: 6, paddingHorizontal: 14 },
  form: { padding: 16, gap: 12 },
  foundBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radius.chip,
  },
  foundText: { flex: 1, fontSize: 14, lineHeight: 19, fontWeight: '500' },
  field: {
    fontSize: 16,
    borderWidth: 1,
    borderRadius: radius.control,
    borderCurve: 'continuous',
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
});
