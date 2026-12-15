// Kreator przedmiotu: jedno pytanie na ekran, Kostek prowadzi, pasek postępu na górze.

import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { KostekSays } from '@/components/kostek/KostekSays';
import { AppText } from '@/components/ui/AppText';
import { Button, IconButton } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Screen } from '@/components/ui/Screen';
import { Stepper } from '@/components/ui/Stepper';
import { TextField } from '@/components/ui/TextField';
import { createSubject, listSubjectsWithData } from '@/db/subjects';
import { useLiveQuery } from '@/db/useLiveQuery';
import { useAppSettings } from '@/hooks/useAppSettings';
import { formatNumber } from '@/lib/calc';
import {
  COMPONENT_PRESETS,
  SUBJECT_SUGGESTIONS,
  componentTotal,
  expandComponents,
  type PointComponent,
} from '@/lib/components';
import type { KostekMood } from '@/lib/messages';
import { countPl } from '@/lib/plural';
import { enterUp } from '@/theme/motion';

const STEPS = ['name', 'limit', 'threshold', 'points', 'summary'] as const;
type Step = (typeof STEPS)[number];

export function SubjectWizardScreen() {
  const db = useSQLiteContext();
  const settings = useAppSettings();
  const { data: existing } = useLiveQuery(listSubjectsWithData);

  const [stepIndex, setStepIndex] = useState(0);
  const [name, setName] = useState('');
  const [absenceLimit, setAbsenceLimit] = useState(2);
  const [passPercent, setPassPercent] = useState(60);
  const [components, setComponents] = useState<PointComponent[]>([]);
  const [customName, setCustomName] = useState('');
  const [saving, setSaving] = useState(false);

  const step: Step = STEPS[stepIndex];
  const subject = name.trim();
  const userName = settings?.userName?.trim();
  const total = componentTotal(components);
  const threshold = Math.round(((total * passPercent) / 100) * 100) / 100;

  const existingNames = new Set((existing ?? []).map((s) => s.name.toLowerCase()));
  const suggestions = SUBJECT_SUGGESTIONS.filter((s) => !existingNames.has(s.toLowerCase()));

  const goBack = () => (stepIndex === 0 ? router.back() : setStepIndex(stepIndex - 1));
  const goNext = () => setStepIndex(Math.min(STEPS.length - 1, stepIndex + 1));

  function updateComponent(i: number, patch: Partial<PointComponent>) {
    setComponents((list) => list.map((c, idx) => (idx === i ? { ...c, ...patch } : c)));
  }

  function addComponent(c: PointComponent) {
    setComponents((list) => [...list, { ...c }]);
  }

  async function save() {
    setSaving(true);
    try {
      await createSubject(db, {
        name: subject,
        absenceLimit,
        passPercent,
        assessments: expandComponents(components),
      });
      router.back();
    } finally {
      setSaving(false);
    }
  }

  // ---- Co mówi Kostek na każdym kroku ----
  let mood: KostekMood = 'happy';
  let text = '';
  switch (step) {
    case 'name':
      text = userName ? `${userName}, jaki przedmiot dodajemy?` : 'Jaki przedmiot dodajemy?';
      break;
    case 'limit':
      text = `Ile nieobecności można mieć na zajęciach z przedmiotu ${subject}? Zwykle jest to w regulaminie.`;
      break;
    case 'threshold':
      text = 'Ile procent punktów trzeba zdobyć, żeby zaliczyć?';
      break;
    case 'points':
      text =
        components.length === 0
          ? 'Z czego są punkty? Wybierz, co pasuje – liczby zmienisz później. Jeśli punktów nie ma, po prostu idź dalej.'
          : `Razem ${formatNumber(total)} pkt, więc do zaliczenia potrzeba ${formatNumber(threshold)} pkt. Coś jeszcze?`;
      break;
    case 'summary':
      mood = 'celebrating';
      text = 'Gotowe! Sprawdź, czy wszystko się zgadza, i zapisz.';
      break;
  }

  const nextDisabled = step === 'name' && subject.length === 0;

  return (
    <Screen
      header={
        <View className="gap-2 px-2 pb-1">
          <View className="flex-row items-center">
            <IconButton icon="chevron-back" label="Wstecz" onPress={goBack} />
            <AppText variant="caption" tone="muted" className="flex-1 text-center">
              Krok {stepIndex + 1} z {STEPS.length}
            </AppText>
            <IconButton icon="close" label="Zamknij kreator" onPress={() => router.back()} />
          </View>
          <View className="px-3">
            <ProgressBar value={(stepIndex + 1) / STEPS.length} height={8} accessibilityLabel="Postęp kreatora" />
          </View>
        </View>
      }
      footer={
        step === 'summary' ? (
          <Button label="Zapisz przedmiot" icon="checkmark" onPress={save} loading={saving} />
        ) : (
          <Button
            label={step === 'points' && components.length === 0 ? 'Pomiń – bez punktów' : 'Dalej'}
            icon="arrow-forward"
            onPress={goNext}
            disabled={nextDisabled}
          />
        )
      }
    >
      <KostekSays mood={mood} text={text} size={88} />

      <Animated.View key={step} entering={enterUp(1)} className="gap-4">
        {step === 'name' && (
          <>
            <TextField
              label="Nazwa przedmiotu"
              placeholder="np. Anatomia"
              value={name}
              onChangeText={setName}
              autoCapitalize="sentences"
              returnKeyType="next"
              onSubmitEditing={() => subject && goNext()}
              maxLength={40}
            />
            <View className="flex-row flex-wrap gap-2">
              {suggestions.map((s) => (
                <Chip
                  key={s}
                  label={s}
                  selected={subject === s}
                  onPress={() => {
                    setName(s);
                  }}
                />
              ))}
            </View>
          </>
        )}

        {step === 'limit' && (
          <Card className="gap-3 py-6">
            <Stepper value={absenceLimit} onChange={setAbsenceLimit} min={0} max={30} label="Limit nieobecności" />
            <AppText variant="label" tone="muted" className="text-center">
              {countPl(absenceLimit, 'nieobecność', 'nieobecności', 'nieobecności')} w semestrze
            </AppText>
          </Card>
        )}

        {step === 'threshold' && (
          <>
            <Card className="py-6">
              <Stepper value={passPercent} onChange={setPassPercent} min={1} max={100} suffix="%" label="Próg zaliczenia" />
            </Card>
            <View className="flex-row flex-wrap justify-center gap-2">
              {[50, 51, 55, 60, 70].map((v) => (
                <Chip key={v} label={`${v}%`} selected={passPercent === v} onPress={() => setPassPercent(v)} />
              ))}
            </View>
          </>
        )}

        {step === 'points' && (
          <>
            {components.map((c, i) => (
              <Card key={`${c.category}-${i}`} className="gap-3">
                <View className="flex-row items-center justify-between">
                  <AppText variant="heading" className="flex-1">
                    {c.category}
                  </AppText>
                  <IconButton
                    icon="trash-outline"
                    tone="danger"
                    label={`Usuń: ${c.category}`}
                    onPress={() => setComponents((list) => list.filter((_, idx) => idx !== i))}
                  />
                </View>
                <View className="flex-row items-center justify-between">
                  <AppText variant="label" tone="muted">
                    Ile razy?
                  </AppText>
                  <Stepper
                    size="compact"
                    value={c.count}
                    onChange={(v) => updateComponent(i, { count: v })}
                    min={1}
                    max={40}
                    label={`${c.category}: ile razy`}
                  />
                </View>
                <View className="flex-row items-center justify-between">
                  <AppText variant="label" tone="muted">
                    Po ile pkt?
                  </AppText>
                  <Stepper
                    size="compact"
                    value={c.pointsEach}
                    onChange={(v) => updateComponent(i, { pointsEach: v })}
                    min={0.5}
                    max={200}
                    step={c.pointsEach >= 10 ? 5 : c.pointsEach >= 2 ? 1 : 0.5}
                    label={`${c.category}: punkty za jedno`}
                  />
                </View>
                <AppText variant="caption" tone="muted">
                  {c.category}: {c.count} × {formatNumber(c.pointsEach)} pkt = {formatNumber(c.count * c.pointsEach)} pkt
                </AppText>
              </Card>
            ))}

            <AppText variant="label" tone="muted">
              {components.length ? 'Dodaj kolejne:' : 'Dodaj:'}
            </AppText>
            <View className="flex-row flex-wrap gap-2">
              {COMPONENT_PRESETS.filter((p) => !components.some((c) => c.category === p.category)).map((p) => (
                <Chip key={p.category} label={`+ ${p.category}`} onPress={() => addComponent(p)} />
              ))}
            </View>
            <View className="flex-row items-end gap-2">
              <TextField
                className="flex-1"
                label="Albo coś innego"
                placeholder="np. Prezentacja"
                value={customName}
                onChangeText={setCustomName}
                maxLength={30}
              />
              <Button
                label="Dodaj"
                variant="secondary"
                size="compact"
                className="min-h-[52px]"
                disabled={!customName.trim()}
                onPress={() => {
                  const n = customName.trim();
                  addComponent({ category: n, itemName: n, count: 1, pointsEach: 10 });
                  setCustomName('');
                }}
              />
            </View>
          </>
        )}

        {step === 'summary' && (
          <Card className="gap-1">
            <SummaryRow label="Przedmiot" value={subject} onEdit={() => setStepIndex(0)} />
            <SummaryRow
              label="Limit nieobecności"
              value={String(absenceLimit)}
              onEdit={() => setStepIndex(1)}
            />
            <SummaryRow label="Próg zaliczenia" value={`${passPercent}%`} onEdit={() => setStepIndex(2)} />
            <SummaryRow
              label="Punkty"
              value={
                components.length
                  ? components.map((c) => `${c.category}: ${c.count} × ${formatNumber(c.pointsEach)} pkt`).join('\n') +
                    `\nRazem ${formatNumber(total)} pkt, próg ${formatNumber(threshold)} pkt`
                  : 'bez punktów'
              }
              onEdit={() => setStepIndex(3)}
            />
          </Card>
        )}
      </Animated.View>
    </Screen>
  );
}

function SummaryRow({ label, value, onEdit }: { label: string; value: string; onEdit: () => void }) {
  return (
    <Pressable
      onPress={onEdit}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}. Zmień`}
      className="min-h-[56px] flex-row items-center gap-3 rounded-xl px-1 py-2 active:bg-line dark:active:bg-line-dark"
    >
      <View className="flex-1 gap-0.5">
        <AppText variant="caption" tone="muted">
          {label}
        </AppText>
        <AppText variant="label">{value}</AppText>
      </View>
      <AppText variant="caption" tone="accent" weight="bold">
        Zmień
      </AppText>
    </Pressable>
  );
}
