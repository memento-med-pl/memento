// Kreator przedmiotu: jedno pytanie na ekran, Kostek prowadzi, pasek postępu na górze.

import { router } from 'expo-router';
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
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Stepper } from '@/components/ui/Stepper';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { TextField } from '@/components/ui/TextField';
import { createSubject, listSubjectsWithData } from '@/db/subjects';
import { useLiveQuery } from '@/db/useLiveQuery';
import { useAppSettings } from '@/hooks/useAppSettings';
import { formatNumber } from '@/lib/calc';
import {
  COMPONENT_PRESETS,
  SUBJECT_GROUPS,
  SUBJECT_SUGGESTIONS,
  componentTotal,
  expandComponents,
  type PointComponent,
} from '@/lib/components';
import type { KostekMood } from '@/lib/messages';
import { countPl } from '@/lib/plural';
import { MAX_GRADE, PASS_GRADE, type GradingMode } from '@/lib/types';
import { useColors } from '@/theme/colors';
import { enterUp } from '@/theme/motion';

const STEPS = ['name', 'limit', 'threshold', 'points', 'summary'] as const;
type Step = (typeof STEPS)[number];

export function SubjectWizardScreen() {
  const settings = useAppSettings();
  const colors = useColors();
  const { data: existing } = useLiveQuery(listSubjectsWithData);

  const [stepIndex, setStepIndex] = useState(0);
  const [name, setName] = useState('');
  const [absenceLimit, setAbsenceLimit] = useState(2);
  const [gradingMode, setGradingMode] = useState<GradingMode>('points');
  const [passPercent, setPassPercent] = useState(60);
  const [passGrade, setPassGrade] = useState(PASS_GRADE);
  const [components, setComponents] = useState<PointComponent[]>([]);
  const [customName, setCustomName] = useState('');
  const [saving, setSaving] = useState(false);

  const step: Step = STEPS[stepIndex];
  const subject = name.trim();
  const userName = settings?.userName?.trim();
  const total = componentTotal(components);
  const threshold = Math.round(((total * passPercent) / 100) * 100) / 100;
  const grades = gradingMode === 'grades';
  const itemCount = components.reduce((n, c) => n + c.count, 0);

  const existingNames = new Set((existing ?? []).map((s) => s.name.toLowerCase()));
  const [group, setGroup] = useState(SUBJECT_GROUPS[0].label);
  const suggestions = (SUBJECT_GROUPS.find((g) => g.label === group)?.subjects ?? []).filter(
    (s) => !existingNames.has(s.toLowerCase()),
  );
  const isCustom = subject.length > 0 && !SUBJECT_SUGGESTIONS.some((s) => s.toLowerCase() === subject.toLowerCase());
  const duplicate = subject.length > 0 && existingNames.has(subject.toLowerCase());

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
      await createSubject({
        name: subject,
        absenceLimit,
        gradingMode,
        passPercent,
        passGrade,
        assessments: expandComponents(grades ? components.map((c) => ({ ...c, pointsEach: MAX_GRADE })) : components),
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
      text = `${userName ? `${userName}, jaki` : 'Jaki'} przedmiot dodajemy? Wpisz dowolną nazwę albo wybierz z podpowiedzi.`;
      break;
    case 'limit':
      text = `Ile nieobecności można mieć na zajęciach z przedmiotu ${subject}? Zwykle jest to w regulaminie.`;
      break;
    case 'threshold':
      text = grades
        ? 'Jaka średnia ocen wystarczy do zaliczenia? Zwykle 3.'
        : 'Jak liczone jest zaliczenie? Jeśli z punktów – ile procent trzeba zdobyć?';
      break;
    case 'points':
      if (grades) {
        text =
          components.length === 0
            ? 'Z czego są oceny? Wybierz, co pasuje – zmienisz to później. Jeśli ocen nie ma, po prostu idź dalej.'
            : `Razem ${countPl(itemCount, 'ocena', 'oceny', 'ocen')}, średnia musi wynieść co najmniej ${formatNumber(passGrade)}. Coś jeszcze?`;
      } else {
        text =
          components.length === 0
            ? 'Z czego są punkty? Wybierz, co pasuje – liczby zmienisz później. Jeśli punktów nie ma, po prostu idź dalej.'
            : `Razem ${formatNumber(total)} pkt, więc do zaliczenia potrzeba ${formatNumber(threshold)} pkt. Coś jeszcze?`;
      }
      break;
    case 'summary':
      mood = 'celebrating';
      text = 'Gotowe! Sprawdź, czy wszystko się zgadza, i zapisz.';
      break;
  }

  const nextDisabled = step === 'name' && (subject.length === 0 || duplicate);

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
            label={step === 'points' && components.length === 0 ? (grades ? 'Pomiń – bez ocen' : 'Pomiń – bez punktów') : 'Dalej'}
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
              label="Nazwa przedmiotu – dowolna"
              placeholder="Wpisz, np. Embriologia"
              value={name}
              onChangeText={setName}
              autoCapitalize="sentences"
              returnKeyType="next"
              onSubmitEditing={() => subject && !duplicate && goNext()}
              maxLength={40}
              error={duplicate ? 'taki przedmiot już jest' : null}
            />
            {duplicate ? (
              <AppText variant="caption" style={{ color: colors.level.danger.fg }}>
                Masz już przedmiot „{subject}”. Wpisz inną nazwę.
              </AppText>
            ) : isCustom ? (
              <AppText variant="caption" tone="accent" weight="bold">
                ✓ Dodasz własny przedmiot: „{subject}”
              </AppText>
            ) : null}
            <AppText variant="label" tone="muted">
              Podpowiedzi
            </AppText>
            <SegmentedControl
              value={group}
              onChange={setGroup}
              options={SUBJECT_GROUPS.map((g) => ({ value: g.label, label: g.label }))}
            />
            <View className="flex-row flex-wrap gap-2">
              {suggestions.map((s) => (
                <Chip key={s} label={s} selected={subject === s} onPress={() => setName(s)} />
              ))}
              {suggestions.length === 0 && (
                <AppText tone="muted">Wszystkie z tej grupy już masz.</AppText>
              )}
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
            <SegmentedControl
              value={gradingMode}
              onChange={setGradingMode}
              options={[
                { value: 'points', label: 'Punkty' },
                { value: 'grades', label: 'Średnia ocen 2–5' },
              ]}
            />
            {grades ? (
              <>
                <Card className="py-6">
                  <Stepper value={passGrade} onChange={setPassGrade} min={2.5} max={5} step={0.5} label="Minimalna średnia" />
                </Card>
                <AppText variant="caption" tone="muted" className="text-center">
                  Liczę średnią arytmetyczną wszystkich ocen. Pojedyncza ocena jest zaliczona od 3.
                </AppText>
              </>
            ) : (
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
                {!grades && (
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
                )}
                <SwitchRow
                  label={c.count === 1 ? 'Musi być zaliczone' : 'Każde musi być zaliczone'}
                  hint={
                    grades
                      ? 'Bez oceny co najmniej 3 nie zaliczysz przedmiotu.'
                      : `Bez ${passPercent}% z ${c.count === 1 ? 'tego' : 'każdego'} nie zaliczysz przedmiotu.`
                  }
                  value={!!c.required}
                  onChange={(v) => updateComponent(i, { required: v })}
                />
                {!grades && (
                  <AppText variant="caption" tone="muted">
                    {c.category}: {c.count} × {formatNumber(c.pointsEach)} pkt = {formatNumber(c.count * c.pointsEach)} pkt
                  </AppText>
                )}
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
            <SummaryRow
              label="Zaliczenie"
              value={grades ? `średnia ocen co najmniej ${formatNumber(passGrade)}` : `${passPercent}% punktów`}
              onEdit={() => setStepIndex(2)}
            />
            <SummaryRow
              label={grades ? 'Oceny' : 'Punkty'}
              value={
                components.length
                  ? components
                      .map(
                        (c) =>
                          (grades ? `${c.category}: ${c.count}` : `${c.category}: ${c.count} × ${formatNumber(c.pointsEach)} pkt`) +
                          (c.required ? ' (obowiązkowe)' : ''),
                      )
                      .join('\n') +
                    (grades
                      ? `\nRazem ${countPl(itemCount, 'ocena', 'oceny', 'ocen')}`
                      : `\nRazem ${formatNumber(total)} pkt, próg ${formatNumber(threshold)} pkt`)
                  : grades
                    ? 'bez ocen'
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
