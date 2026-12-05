import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Share, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { QrCode } from '@/components/QrCode';
import { Sheet } from '@/components/Sheet';
import { Section } from '@/features/settings/Section';
import { useT } from '@/i18n/I18nProvider';
import { getErrorMessage } from '@/lib/errors';
import { useHaptics } from '@/lib/useHaptics';
import { useTheme } from '@/theme/ThemeProvider';
import { useAuth } from '../AuthProvider';
import { CodeField, codeProblemText, ErrorText, kindOf } from './CodeField';
import { mfaApi } from './mfaApi';

export const mfaStatusKey = ['mfa', 'status'] as const;

type Dialog = 'setup' | 'disable' | 'regenerate' | null;

/** Settings → two-step verification: optional, off until the user turns it on here. */
export function MfaSection() {
  const t = useTheme();
  const p = t.palette;
  const tr = useT();
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const status = useQuery({
    queryKey: mfaStatusKey,
    queryFn: () => mfaApi.status(session!),
    enabled: session != null,
  });
  if (!session) return null;

  const close = (message?: string) => {
    setDialog(null);
    if (message) setNotice(message);
    void queryClient.invalidateQueries({ queryKey: mfaStatusKey });
  };
  const enabled = status.data?.enabled ?? false;

  return (
    <Section title={tr.mfa.title} description={tr.mfa.description}>
      {status.isPending ? (
        <ActivityIndicator color={p.accent} />
      ) : status.isError ? (
        <ErrorText text={getErrorMessage(status.error, tr.errors)} />
      ) : (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space(3) }}>
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: enabled ? p.accent : p.accentSoft,
              }}
            >
              <FontAwesome name={enabled ? 'shield' : 'unlock-alt'} size={20} color={enabled ? p.onAccent : p.text} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="label">{enabled ? tr.mfa.statusOn : tr.mfa.statusOff}</AppText>
              {enabled ? (
                <AppText variant="caption" muted>
                  {tr.mfa.recoveryLeft(status.data.recoveryCodesLeft)}
                </AppText>
              ) : null}
            </View>
          </View>
          {enabled ? (
            <View style={{ gap: t.space(3) }}>
              <Button label={tr.mfa.newCodes} icon="refresh" variant="outline" onPress={() => setDialog('regenerate')} />
              <Button label={tr.mfa.disable} icon="unlock" variant="danger" onPress={() => setDialog('disable')} />
            </View>
          ) : (
            <Button label={tr.mfa.enable} icon="lock" onPress={() => setDialog('setup')} />
          )}
        </>
      )}
      {notice ? (
        <AppText variant="caption" weight="bold" accessibilityLiveRegion="polite">
          {notice}
        </AppText>
      ) : null}

      {/* Mounted only while open: each opening starts from a clean state. */}
      {dialog === 'setup' ? <SetupSheet onClose={close} /> : null}
      {dialog === 'disable' ? (
        <ConfirmCodeSheet
          title={tr.mfa.disableTitle}
          body={tr.mfa.disableBody}
          confirmLabel={tr.mfa.disableConfirm}
          danger
          onConfirm={async (code) => {
            await mfaApi.disable(session, code);
            close(tr.mfa.disabledNotice);
          }}
          onClose={() => close()}
        />
      ) : null}
      {dialog === 'regenerate' ? (
        <ConfirmCodeSheet
          title={tr.mfa.regenerateTitle}
          body={tr.mfa.regenerateBody}
          confirmLabel={tr.mfa.regenerateConfirm}
          onConfirm={(code) => mfaApi.regenerateRecoveryCodes(session, code)}
          onClose={() => close()}
        />
      ) : null}
    </Section>
  );
}

/** Authenticator app → code → recovery codes. */
function SetupSheet({ onClose }: { onClose: (message?: string) => void }) {
  const t = useTheme();
  const p = t.palette;
  const tr = useT();
  const haptic = useHaptics();
  const { session } = useAuth();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [noApp, setNoApp] = useState(false);
  const start = useMutation({ mutationFn: () => mfaApi.startSetup(session!) });
  const confirm = useMutation({ mutationFn: (value: string) => mfaApi.confirmSetup(session!, value) });
  const { mutate: startSetup } = start;

  useEffect(() => startSetup(), [startSetup]);

  const submit = () => {
    const problem = codeProblemText('totp', code, tr);
    if (problem) return setError(problem);
    setError(null);
    confirm.mutate(code, {
      onSuccess: () => haptic('success'),
      onError: (e) => {
        setError(getErrorMessage(e, tr.errors));
        haptic('warning');
      },
    });
  };

  const codes = confirm.data;
  const finish = () => onClose(codes ? tr.mfa.enabledNotice : undefined);

  return (
    <Sheet visible title={codes ? tr.mfa.codesTitle : tr.mfa.setupTitle} onClose={finish}>
      {codes ? (
        <RecoveryCodes codes={codes} onDone={finish} />
      ) : start.isError ? (
        <ErrorText text={getErrorMessage(start.error, tr.errors)} />
      ) : !start.data ? (
        <ActivityIndicator color={p.accent} />
      ) : (
        <>
          <View style={{ gap: t.space(2) }}>
            <AppText variant="label">{tr.mfa.step1Title}</AppText>
            <AppText variant="caption" muted>
              {tr.mfa.step1Body}
            </AppText>
          </View>
          {/* On the phone itself there is nothing to scan: the link opens the authenticator. */}
          <Button
            label={tr.mfa.openApp}
            icon="external-link"
            variant="secondary"
            onPress={() => Linking.openURL(start.data.otpauthUri).catch(() => setNoApp(true))}
          />
          {noApp ? <ErrorText text={tr.mfa.noApp} /> : null}
          <AppText variant="caption" muted>
            {tr.mfa.qrHint}
          </AppText>
          <QrCode value={start.data.otpauthUri} accessibilityLabel={tr.mfa.qrLabel} />
          <View style={{ gap: t.space(1) }}>
            <AppText variant="caption" muted>
              {tr.mfa.manualKey}
            </AppText>
            <AppText
              variant="label"
              selectable
              accessibilityLabel={`${tr.mfa.manualKey}: ${start.data.secret.split('').join(' ')}`}
              style={{ letterSpacing: 1.5, fontFamily: 'monospace' }}
            >
              {start.data.secret.match(/.{1,4}/g)?.join(' ')}
            </AppText>
          </View>

          <View style={{ gap: t.space(2), marginTop: t.space(2) }}>
            <AppText variant="label">{tr.mfa.step2Title}</AppText>
            <AppText variant="caption" muted>
              {tr.mfa.step2Body}
            </AppText>
          </View>
          <CodeField
            kind="totp"
            value={code}
            onChange={(value) => {
              setCode(value);
              setError(null);
            }}
            onSubmit={submit}
            label={tr.mfa.codeLabel}
            error={error}
          />
          <Button label={tr.mfa.confirm} icon="check" loading={confirm.isPending} onPress={submit} />
        </>
      )}
    </Sheet>
  );
}

interface ConfirmCodeSheetProps {
  title: string;
  body: string;
  confirmLabel: string;
  danger?: boolean;
  /** Returns new recovery codes to show, or nothing. */
  onConfirm: (code: string) => Promise<string[] | void>;
  onClose: () => void;
}

/** Asks for a TOTP or recovery code before a sensitive change. */
function ConfirmCodeSheet({ title, body, confirmLabel, danger, onConfirm, onClose }: ConfirmCodeSheetProps) {
  const tr = useT();
  const haptic = useHaptics();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [codes, setCodes] = useState<string[] | null>(null);

  const submit = async () => {
    const value = code.trim();
    const problem = codeProblemText(kindOf(value), value, tr);
    if (problem) return setError(problem);
    setPending(true);
    setError(null);
    try {
      const result = await onConfirm(value);
      haptic('success');
      if (result) setCodes(result);
    } catch (e) {
      setError(getErrorMessage(e, tr.errors));
      haptic('warning');
    } finally {
      setPending(false);
    }
  };

  return (
    <Sheet visible title={codes ? tr.mfa.codesTitle : title} onClose={onClose}>
      {codes ? (
        <RecoveryCodes codes={codes} onDone={onClose} />
      ) : (
        <>
          <AppText muted>{body}</AppText>
          <CodeField
            kind="any"
            value={code}
            onChange={(value) => {
              setCode(value);
              setError(null);
            }}
            onSubmit={() => void submit()}
            label={tr.mfa.codeLabel}
            error={error}
          />
          <Button
            label={confirmLabel}
            icon={danger ? 'unlock' : 'refresh'}
            variant={danger ? 'danger' : 'accent'}
            loading={pending}
            onPress={() => void submit()}
          />
        </>
      )}
    </Sheet>
  );
}

function RecoveryCodes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const t = useTheme();
  const p = t.palette;
  const tr = useT();

  return (
    <>
      <AppText muted>{tr.mfa.codesBody}</AppText>
      <View
        testID="recovery-codes"
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: t.space(2),
          backgroundColor: p.accentSoft,
          borderRadius: t.radius.md,
          padding: t.space(4),
        }}
      >
        {codes.map((code) => (
          <AppText key={code} variant="label" selectable style={{ width: '46%', fontFamily: 'monospace', letterSpacing: 1 }}>
            {code}
          </AppText>
        ))}
      </View>
      <Button
        label={tr.mfa.share}
        icon="share-alt"
        variant="outline"
        // Web without the Share API throws: the codes are selectable text there anyway.
        onPress={() => void Share.share({ message: tr.mfa.shareMessage(codes.join('\n')) }).catch(() => {})}
      />
      <Button label={tr.mfa.done} icon="check" onPress={onDone} />
    </>
  );
}
