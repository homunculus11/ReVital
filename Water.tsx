import { ActionIcon } from './ActionIcon';
import { centeredText, Chevron, PlusMark } from './Alignment';
import { keys, readRecord, saveRecord } from './userData';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSound } from './useSoundEffect';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

const units = { ml: 1, oz: 29.5735295625 };
type Unit = keyof typeof units;
type Drink = { name: string; percent: number; color: string; shape: string };
function group(title: string, shape: string, items: [string, number, string][]) {
  return { title, drinks: items.map(([name, percent, color]) => ({ name, percent, color, shape })) };
}

// Approximate water content. Recipes and brands vary.
const groups = [
  group('Water', 'water', [
    ['Water', 100, '#389CE6'], ['Sparkling Water', 100, '#49BDD0'], ['Lemon water', 99, '#CEAE31'],
  ]),
  group('Hot drinks', 'mug', [
    ['Black coffee', 99, '#73462C'], ['Espresso', 97, '#482A21'], ['Latte', 89, '#C09368'],
    ['Cappuccino', 90, '#AA754F'], ['Black tea', 99, '#B56328'], ['Green tea', 99, '#79A341'],
    ['Herbal tea', 99, '#BD617C'], ['Hot chocolate', 83, '#885039'], ['Matcha latte', 89, '#89AC69'],
  ]),
  group('Dairy & plant drinks', 'bottle', [
    ['Milk', 88, '#7298BA'], ['Skim milk', 91, '#64B6BA'], ['Chocolate milk', 83, '#AD7659'],
    ['Oat milk', 90, '#C3A067'], ['Soy milk', 92, '#9DA55B'], ['Almond milk', 96, '#BD905E'],
    ['Kefir', 88, '#9186BD'], ['Yogurt drink', 82, '#C67593'], ['Milkshake', 70, '#DF8196'],
  ]),
  group('Juices & smoothies', 'straw', [
    ['Orange juice', 88, '#F59A21'], ['Apple juice', 88, '#E0AF37'], ['Grape juice', 84, '#8754A5'],
    ['Pineapple juice', 86, '#E9B627'], ['Tomato juice', 94, '#DF5342'], ['Coconut water', 95, '#65B494'],
    ['Berry smoothie', 80, '#BD4378'], ['Green smoothie', 85, '#67A958'], ['Lemonade', 90, '#D7BE32'],
  ]),
  group('Cold drinks', 'can', [
    ['Cola', 89, '#924E3F'], ['Diet cola', 99, '#536779'], ['Orange soda', 89, '#EF8130'],
    ['Iced tea', 92, '#BD7938'], ['Iced coffee', 95, '#986449'], ['Energy drink', 89, '#9254CA'],
    ['Sports drink', 94, '#238ACB'], ['Kombucha', 95, '#C38B39'], ['Protein shake', 85, '#6573AD'],
  ]),
  group('Alcohol', 'stem', [
    ['Beer', 92, '#D9A032'], ['Cider', 89, '#CC8033'], ['Red wine', 86, '#9C3450'],
    ['White wine', 86, '#C6AF67'], ['Champagne', 87, '#B6A65A'], ['Spirits', 60, '#A56C43'],
  ]),
];

function DrinkIcon({ drink }: { drink: Drink }) {
  const { shape, color } = drink;
  return (
    <Svg width={36} height={36} viewBox="0 0 36 36" fill="none">
      {shape === 'water' && <Path d="M17 3Q18 1.6 19 3C22.4 7.8 30 15.1 30 22a12 12 0 0 1-24 0C6 15.1 13.6 7.8 17 3Z" fill={color} />}
      {shape === 'mug' && <>
        <Path d="M25 15h3a5.5 5.5 0 0 1 0 11h-4M11 9C8 6 13 6 11 3M19 9C16 6 21 6 19 3" stroke={color} strokeWidth={2.5} strokeLinecap="round" />
        <Path d="M5 12h20q1.5 0 1.5 1.5V22q0 10-10 10h-3q-10 0-10-10v-8.5Q3.5 12 5 12Z" fill={color} />
      </>}
      {shape === 'bottle' && <>
        <Rect x={12} y={2} width={12} height={4} rx={1.5} fill={color} />
        <Path d="M13 8h10c0 5 5 5 5 11v11q0 4-4 4H12q-4 0-4-4V19c0-6 5-6 5-11Z" fill={color} />
        <Path d="M8 18h20v9H8Z" fill="white" opacity={0.6} />
      </>}
      {shape === 'straw' && <>
        <Path d="M19 18l4-12q.6-2 3-2h4" stroke={color} strokeWidth={3} strokeLinecap="round" />
        <Path d="M6 10h24l-3.6 21q-.4 2-2.4 2H12q-2 0-2.4-2Z" fill={color} />
        <Path d="M7 14h22" stroke="white" opacity={0.7} strokeWidth={2} />
      </>}
      {shape === 'can' && <>
        <Rect x={8} y={5} width={20} height={28} rx={5} fill={color} />
        <Path d="M11 3h14" stroke={color} strokeWidth={2} strokeLinecap="round" />
        <Path d="M8 18C16 21 20 12 28 13v6c-8-1-12 8-20 5Z" fill="white" opacity={0.6} />
      </>}
      {shape === 'glass' && <><Path d="M7 6h22l-2.7 23q-.3 2-2.3 2H12q-2 0-2.3-2Z" fill={color} /><Path d="M8 13q5-2 10 0t10 0" stroke="white" strokeWidth={2} opacity={0.7} /></>}
      {shape === 'cup' && <><Path d="M6 7h24l-3.6 23q-.4 2-2.4 2H12q-2 0-2.4-2Z" fill={color} /><Path d="M4 7h28M8 6l1-2.5h18L28 6" stroke={color} strokeWidth={2.5} strokeLinecap="round" /></>}
      {shape === 'carton' && <><Path d="M12 3h12l4 8v20q0 2-2 2H10q-2 0-2-2V11Z" fill={color} /><Path d="M8 11h20M23 4l-2 7v21M11 18h7" stroke="white" strokeWidth={2} opacity={0.7} /></>}
      {shape === 'stem' && <>
        <Path d="M9 4h18l1.4 8a10.55 10.55 0 1 1-20.8 0Z" fill={color} />
        <Path d="M18 22v10m-6 0h12" stroke={color} strokeWidth={2.5} strokeLinecap="round" />
      </>}
      <Path d={shape === 'stem' ? 'M12 10q-1 4 1 6' : shape === 'water' ? 'M11 21q0 5 4 7' : shape === 'mug' ? 'M8 17v5q0 3 2 4' : 'M13 21v4'} stroke="white" strokeWidth={2.5} opacity={0.65} strokeLinecap="round" />
      {(drink.name === 'Sparkling' || drink.name === 'Sparkling Water') && <Circle cx={27} cy={8} r={3} fill={color} />}
    </Svg>
  );
}

type Log = { drink: Drink; ml: number; timestamp: number };
type WaterData = { goal: number; unit: Unit; days: Record<string, Log[]>; adjustments?: Record<string, number>; customDrinks?: Record<string, Drink[]> };
const storageKey = keys.water;
const initial: WaterData = { goal: 2000, unit: 'ml', days: {} };
const waterMl = (log: Log) => log.ml * log.drink.percent / 100;

function display(ml: number, unit: Unit) {
  return String(Number((ml / units[unit]).toFixed(unit === 'ml' ? 0 : 2)));
}

export function WaterPage({ water, day, picking, close }: {
  water: ReturnType<typeof useWater>; day: string; picking: boolean; close: () => void;
}) {
  const { data, setData, totals, status, failed } = water;
  const [goalMode, setGoalMode] = useState(false);
  const [drink, setDrink] = useState<Drink>();
  const [customCategory, setCustomCategory] = useState<string>();
  const [editingIndex, setEditingIndex] = useState<number>();
  const [customName, setCustomName] = useState('');
  const [customPercent, setCustomPercent] = useState('');
  const [customShape, setCustomShape] = useState('water');
  const customPercentValue = Number(customPercent.replace(',', '.'));
  const customValid = customName.trim().length > 0 && customPercent.trim() !== '' && Number.isFinite(customPercentValue) && customPercentValue >= 0 && customPercentValue <= 100;
  const iconChoices = ['water', 'mug', 'bottle', 'straw', 'can', 'stem', 'glass', 'cup', 'carton'];
  const iconLabels: Record<string, string> = { water: 'Drop', mug: 'Mug', bottle: 'Bottle', straw: 'Straw cup', can: 'Can', stem: 'Wine glass', glass: 'Glass', cup: 'Takeaway cup', carton: 'Carton' };
  const [unit, setUnit] = useState(data.unit);
  const [amount, setAmount] = useState('');
  const [exactMl, setExactMl] = useState<number>();
  const ml = exactMl ?? Number(amount.replace(',', '.')) * units[unit];
  const valid = Number.isFinite(ml) && ml >= 1 && ml <= 100000;
  const exceedsLimit = ml > 100000;
  const total = totals[day] ?? 0;
  const fraction = total / data.goal;
  const logs = data.days[day] ?? [];
  const sound = useSound();
  const celebration = useRef(new Animated.Value(0)).current;
  const previousTotal = useRef(total);
  useEffect(() => {
    if (previousTotal.current < data.goal && total >= data.goal) {
      celebration.setValue(0);
      Animated.sequence([
        Animated.timing(celebration, { toValue: 1, duration: 350, useNativeDriver: true }),
        Animated.delay(1400),
        Animated.timing(celebration, { toValue: 0, duration: 500, useNativeDriver: true }),
      ]).start();
    }
    previousTotal.current = total;
  }, [total, data.goal, celebration]);
  const format = (value: number) => display(value, data.unit) + ' ' + data.unit;
  function editVolume(value: number, nextUnit: Unit) {
    setUnit(nextUnit);
    setExactMl(value);
    setAmount(display(value, nextUnit));
  }
  function dismiss() {
    setGoalMode(false);
    setDrink(undefined);
    setCustomCategory(undefined);
    setEditingIndex(undefined);
    close();
  }
  function save() {
    if (!valid) return;
    if (goalMode) {
      sound('done');
      setData(prev => ({ ...prev, goal: ml, unit }));
    } else if (drink) {
      const log = { drink, ml, timestamp: Date.now() };
      setData(prev => ({ ...prev, days: { ...prev.days, [day]: [log, ...(prev.days[day] ?? [])] } }));
      sound('pour');
    }
    dismiss();
  }
  if (status !== 'ready') return <Text style={s.notice}>{status === 'loading' ? 'Loading drinks…' : 'Couldn’t load your drinks. Reopen ReVital to try again.'}</Text>;
  return (
    <>
      <ScrollView contentContainerStyle={s.page} showsVerticalScrollIndicator={false}>
        <View style={s.row}>
          <Text style={s.title}>Water</Text>
        </View>
        {failed && <Text style={s.notice}>Couldn’t save your changes on this device.</Text>}
        <Glass fraction={fraction} />
        <Pressable style={s.progressRow} accessibilityRole="button" accessibilityLabel={`${format(total)} of ${format(data.goal)}. Change daily water goal`} onPress={() => { sound('tap'); editVolume(data.goal, data.unit); setGoalMode(true); }}>
          <Text style={s.total}>{display(total, data.unit)}<Text style={s.goal}> / {format(data.goal)}</Text></Text>
          <ActionIcon name="edit" size={12} color="#868682" />
        </Pressable>
        <Animated.View pointerEvents="none" style={{ opacity: celebration, transform: [{ scale: celebration.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }], alignItems: 'center', height: 24 }}>
          <Text style={{ color: '#3B96D1', fontFamily: bold, fontSize: 14 }}>✦  Goal reached  ✦</Text>
        </Animated.View>
        <Text style={s.heading}>Today’s drinks</Text>
        {!logs.length && <Text style={s.small}>Tap + to log your first drink.</Text>}
        {logs.map(log => (
          <View style={[s.row, s.log]} key={log.timestamp}>
            <DrinkIcon drink={log.drink} />
            <View style={{ flex: 1 }}>
              <Text style={s.label}>{format(log.ml)} {log.drink.name}</Text>
              <Text style={s.small}>{new Date(log.timestamp).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</Text>
            </View>
            <Text style={s.label}>+{format(waterMl(log))}</Text>
            <Pressable hitSlop={8} accessibilityLabel={'Remove ' + log.drink.name} onPress={() => { sound('tap'); setData(prev => ({
              ...prev, days: { ...prev.days, [day]: prev.days[day].filter(item => item !== log) },
            })); }}><ActionIcon name="close" size={21} color="#65717A" /></Pressable>
          </View>
        ))}
      </ScrollView>
      <Modal transparent animationType="slide" visible={picking || goalMode} onRequestClose={customCategory ? () => setCustomCategory(undefined) : drink ? () => setDrink(undefined) : dismiss}>
        <KeyboardAvoidingView behavior="height" style={s.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={dismiss} />
          <View style={s.sheet}>
            <View style={s.row}>
              {(drink || customCategory) && <Pressable accessibilityLabel="Back to drinks" onPress={() => { setDrink(undefined); setCustomCategory(undefined); setEditingIndex(undefined); }}><Chevron left color="#65717A" /></Pressable>}
              <Text style={[s.title, { flex: 1 }]}>{customCategory ? (editingIndex === undefined ? 'New drink' : 'Edit drink') : goalMode ? 'Daily water goal' : drink?.name ?? 'Add a drink'}</Text>
              <Pressable hitSlop={8} accessibilityLabel="Close" onPress={dismiss}><ActionIcon name="close" size={30} color="#777671" /></Pressable>
            </View>
            <ScrollView key={customCategory ?? drink?.name ?? 'list'} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              {customCategory ? (
                <>
                  <Text style={s.formLabel}>Drink name</Text>
                  <TextInput accessibilityLabel="Drink name" placeholder="Name your drink" placeholderTextColor="#999995" value={customName} onChangeText={setCustomName} maxLength={60} style={s.formInput} />
                  <Text style={s.formLabel}>Water percentage</Text>
                  <TextInput accessibilityLabel="Water percentage" placeholder="0–100%" placeholderTextColor="#999995" keyboardType="decimal-pad" value={customPercent} onChangeText={setCustomPercent} style={s.formInput} />
                  {customPercent.trim() !== '' && (!Number.isFinite(customPercentValue) || customPercentValue < 0 || customPercentValue > 100) && <Text accessibilityRole="alert" style={s.volumeError}>Enter a percentage from 0 to 100.</Text>}
                  <Text style={s.formLabel}>Choose an icon</Text>
                  <View style={s.iconGrid}>{iconChoices.map(shape => (
                    <Pressable key={shape} accessibilityRole="radio" accessibilityLabel={iconLabels[shape]} accessibilityState={{ selected: customShape === shape }} onPress={() => { sound('tick'); setCustomShape(shape); }} style={[s.iconChoice, customShape === shape && s.iconSelected]}>
                      <DrinkIcon drink={{ name: '', percent: 100, color: '#606A70', shape }} />
                    </Pressable>
                  ))}</View>
                  <Pressable disabled={!customValid} style={[s.save, !customValid && { opacity: 0.4 }]} onPress={() => {
                    if (!customValid) return;
                    sound('done');
                    const item: Drink = { name: customName.trim(), percent: customPercentValue, shape: customShape, color: editingIndex === undefined ? '#637F91' : (data.customDrinks?.[customCategory]?.[editingIndex]?.color ?? '#637F91') };
                    setData(prev => {
                      const existing = prev.customDrinks?.[customCategory] ?? [];
                      const updated = editingIndex === undefined ? [...existing, item] : existing.map((entry, index) => index === editingIndex ? item : entry);
                      return { ...prev, customDrinks: { ...prev.customDrinks, [customCategory]: updated } };
                    });
                    setCustomCategory(undefined);
                    setEditingIndex(undefined);
                  }}><Text style={[s.deleteDrinkText, s.white]}>Save drink</Text></Pressable>
                  {editingIndex !== undefined && <Pressable accessibilityRole="button" style={s.deleteDrink} onPress={() => {
                    sound('tap'); const category = customCategory;
                    const index = editingIndex;
                    setData(prev => ({ ...prev, customDrinks: { ...prev.customDrinks, [category]: (prev.customDrinks?.[category] ?? []).filter((_, i) => i !== index) } }));
                    setCustomCategory(undefined);
                    setEditingIndex(undefined);
                  }}><Text style={s.deleteDrinkText}>Delete drink</Text></Pressable>}
                </>
              ) : goalMode || drink ? (
                <>
                  <TextInput accessibilityLabel={goalMode ? 'Daily goal' : 'Serving size'} keyboardType="decimal-pad" selectTextOnFocus
                    value={amount} style={s.input} onChangeText={text => { setAmount(text); setExactMl(undefined); }} />
                  <View style={s.row}>
                    {(Object.keys(units) as Unit[]).map(u => (
                      <Pressable key={u} style={[s.chip, unit === u && s.active]} onPress={() => {
                        sound('tap'); if (valid) editVolume(ml, u);
                        else setUnit(u);
                      }}><Text style={[s.label, { color: '#222222' }, unit === u && s.white]}>{u}</Text></Pressable>
                    ))}
                  </View>
                  {!goalMode && <View style={s.presets}>
                    <Text style={s.presetHeading}>QUICK AMOUNTS</Text>
                    <View style={s.presetRow}>
                      {[200, 400, 600].map(size => (
                        <Pressable key={size} accessibilityRole="button" accessibilityLabel={`Set amount to ${display(size, unit)} ${unit}`} onPress={() => { sound('tick'); editVolume(size, unit); }} style={s.presetButton}>
                          <Text style={s.presetText}>{display(size, unit)} {unit}</Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>}
                  {exceedsLimit ? (
                    <Text accessibilityRole="alert" style={s.volumeError}>Maximum volume is {unit === 'ml' ? '100,000 ml' : 'approximately 3,381.4 oz'}.</Text>
                  ) : null}
                  <Pressable disabled={!valid} style={[s.save, !valid && { opacity: 0.4 }]} onPress={save}>
                    <Text style={[s.label, s.white]}>{goalMode ? 'Save goal' : 'Add drink'}</Text>
                  </Pressable>
                </>
              ) : (
                <>
                  {groups.map(category => (
                    <View key={category.title}>
                      <Text style={s.heading}>{category.title}</Text>
                      <View style={s.grid}>
                        {[...category.drinks, ...(data.customDrinks?.[category.title] ?? [])].map((item, index) => (
                          <Pressable key={`${item.name}-${index}`} style={({ pressed }) => [s.tile, pressed && { opacity: 0.5 }]}
                            onPress={() => { sound('tap'); setUnit(data.unit); setExactMl(undefined); setAmount(''); setDrink(item); }}
                            onLongPress={index >= category.drinks.length ? () => { sound('tap'); setCustomCategory(category.title); setEditingIndex(index - category.drinks.length); setCustomName(item.name); setCustomPercent(String(item.percent)); setCustomShape(item.shape); } : undefined}>
                            <DrinkIcon drink={item} />
                            <Text style={[s.label, { textAlign: 'center' }]}>{item.name}</Text>
                            <Text style={s.small}>{item.percent}% water</Text>
                          </Pressable>
                        ))}
                        <Pressable accessibilityRole="button" accessibilityLabel={`Add drink to ${category.title}`} style={[s.tile, s.addTile]} onPress={() => { sound('tap'); setCustomCategory(category.title); setEditingIndex(undefined); setCustomName(''); setCustomPercent(''); setCustomShape(category.drinks[0].shape); }}>
                          <PlusMark size={27} color="#777773" />
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </>
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

export function useWater() {
  const [data, setData] = useState(initial);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    readRecord(storageKey).then(raw => {
      if (!active) return;
      if (raw) {
        const saved = JSON.parse(raw);
        setData({ ...saved, unit: saved.unit === 'US fl oz' || saved.unit === 'US cups' || saved.unit === 'oz' ? 'oz' : 'ml' });
      }
      setStatus('ready');
    }).catch(() => { if (active) setStatus('error'); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (status !== 'ready') return;
    saveRecord(storageKey, JSON.stringify(data))
      .then(() => setFailed(false)).catch(() => setFailed(true));
  }, [data, status]);
  const totals = useMemo(() => {
    const result: Record<string, number> = {};
    for (const [day, logs] of Object.entries(data.days)) {
      if (logs.length) result[day] = logs.reduce((sum, log) => sum + waterMl(log), 0);
    }
    for (const [day, adjustment] of Object.entries(data.adjustments ?? {})) result[day] = Math.max(0, (result[day] ?? 0) + adjustment);
    return result;
  }, [data.days, data.adjustments]);
  function setManualTotal(day: string, value: number) {
    setData(prev => {
      const logged = (prev.days[day] ?? []).reduce((sum, log) => sum + waterMl(log), 0);
      return { ...prev, adjustments: { ...prev.adjustments, [day]: value - logged } };
    });
  }
  return { data, setData, totals, status, failed, setManualTotal };
}

function Glass({ fraction }: { fraction: number }) {
  const level = useRef(new Animated.Value(0)).current;
  const wave = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const fill = Animated.timing(level, { toValue: Math.min(1, fraction), duration: 750, easing: Easing.inOut(Easing.cubic), useNativeDriver: true });
    fill.start();
    return () => fill.stop();
  }, [fraction, level]);
  useEffect(() => {
    const motion = Animated.loop(Animated.timing(wave, { toValue: -200, duration: 3700, easing: Easing.linear, useNativeDriver: true, isInteraction: false }));
    motion.start();
    return () => motion.stop();
  }, [wave]);
  return (
    <View style={s.glass}>
      <Animated.View style={{ width: 400, transform: [{ translateY: level.interpolate({ inputRange: [0, 1], outputRange: [210, 29] }) }, { translateX: wave }] }}>
        <Svg width={400} height={220}>
          <Defs><LinearGradient id="blue" x1="0" y1="0" x2="0" y2="100%">
            <Stop offset="0" stopColor="#56BCF8" /><Stop offset="1" stopColor="#226FE1" />
          </LinearGradient></Defs>
          <Path d="M0 7q50-11 100 0t100 0t100 0t100 0v215H0Z" fill="#93DCFF" />
          <Path d="M0 10q50 12 100 0t100 0t100 0t100 0v215H0Z" fill="url(#blue)" />
        </Svg>
      </Animated.View>
      <Svg width={200} height={240} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="glassEdge" x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0" stopColor="#BAD1E0" />
            <Stop offset="0.15" stopColor="#FFFFFF" />
            <Stop offset="0.55" stopColor="#DCEBF4" />
            <Stop offset="0.88" stopColor="#FFFFFF" />
            <Stop offset="1" stopColor="#AAC6DA" />
          </LinearGradient>
        </Defs>
        {/* Cut out the interior so the moving water follows the taper. */}
        <Path fillRule="evenodd" fill="#F8F8F6" d="M0 0H200V240H0Z M26 19H174L157 193Q155 205 144 207Q100 213 56 207Q45 205 43 193Z" />
        <Ellipse cx="100" cy="218" rx="66" ry="6" fill="#E5EAEC" />
        <Path fillRule="evenodd" fill="url(#glassEdge)" d="M20 19H180L162 197Q160 213 146 215Q100 222 54 215Q40 213 38 197Z M26 19H174L157 193Q155 205 144 207Q100 213 56 207Q45 205 43 193Z" />
        <Path d="M20 19L38 197Q40 213 54 215Q100 222 146 215Q160 213 162 197L180 19" stroke="#A6C0D0" strokeWidth="1.6" fill="none" />
        <Path d="M35 36L44 129" stroke="white" strokeOpacity="0.55" strokeWidth="5" strokeLinecap="round" />
        <Path d="M161 62L151 164" stroke="white" strokeOpacity="0.38" strokeWidth="2" strokeLinecap="round" />
        <Ellipse cx="100" cy="19" rx="80" ry="10" fill="#FDFEFE" stroke="#A6C0D0" strokeWidth="1.6" />
        <Ellipse cx="100" cy="19" rx="74" ry="6.5" fill="#DAEBF4" />
      </Svg>
    </View>
  );
}

const bold = 'JosefinSans_600SemiBold';
const medium = 'JosefinSans_500Medium';
const s = StyleSheet.create({
  page: { padding: 25, paddingBottom: 48 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { fontSize: 24, fontFamily: bold, color: '#171717' },
  pill: { paddingHorizontal: 14, paddingVertical: 12, backgroundColor: '#E4EFF9', borderRadius: 20 },
  label: { fontSize: 13, fontFamily: medium, color: '#263745' },
  small: { fontSize: 11, fontFamily: medium, color: '#67737C', marginTop: 4 },
  notice: { margin: 18, fontFamily: medium, color: '#994343' },
  glass: { width: 200, height: 240, alignSelf: 'center', overflow: 'hidden', backgroundColor: '#E9F3F9', marginVertical: 18 },
  progressRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, minHeight: 48 },
  total: { flexShrink: 1, textAlign: 'center', ...centeredText(34, 'number'), fontFamily: bold, color: '#171717' },
  goal: { fontSize: 23, fontFamily: medium, color: '#737370' },
  volumeError: { textAlign: 'center', fontSize: 14, fontFamily: medium, color: '#AC5353', marginTop: 10 },
  summary: { textAlign: 'center', fontSize: 14, fontFamily: medium, color: '#51687B', marginTop: 10 },
  heading: { fontSize: 18, fontFamily: bold, marginTop: 25, marginBottom: 10, color: '#171717' },
  log: { padding: 12, backgroundColor: 'white', borderRadius: 16, marginBottom: 8 },

  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#17171755' },
  sheet: { maxHeight: '86%', backgroundColor: '#F8F8F6', padding: 20, paddingBottom: 32, borderTopLeftRadius: 26, borderTopRightRadius: 26, gap: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: '2%', rowGap: 9 },
  tile: { width: '32%', paddingVertical: 13, paddingHorizontal: 3, borderRadius: 16, backgroundColor: 'white', alignItems: 'center', gap: 4 },
  deleteDrink: { alignItems: 'center', padding: 16, marginTop: 8, backgroundColor: '#EAEAE8', borderRadius: 15 },
  deleteDrinkText: { fontFamily: bold, fontSize: 15, color: '#AD5757' },
  formLabel: { fontFamily: bold, fontSize: 15, color: '#272727', marginTop: 20, marginBottom: 8 },
  formInput: { fontFamily: medium, fontSize: 17, color: '#171717', backgroundColor: 'white', paddingHorizontal: 15, paddingVertical: 13, borderRadius: 14 },
  iconGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  iconChoice: { width: 58, height: 58, alignItems: 'center', justifyContent: 'center', backgroundColor: 'white', borderRadius: 15, borderWidth: 1.5, borderColor: 'transparent' },
  iconSelected: { borderColor: '#171717' },
  addTile: { justifyContent: 'center', minHeight: 95 },
  input: { fontSize: 32, textAlign: 'center', fontFamily: bold, color: '#171717', padding: 14, backgroundColor: 'white', borderRadius: 14 },
  chip: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 44, marginTop: 10, borderRadius: 12, backgroundColor: 'white' },
  presets: { marginTop: 20 },
  presetHeading: { fontFamily: bold, fontSize: 10, letterSpacing: 1, color: '#858585', marginBottom: 9 },
  presetRow: { flexDirection: 'row', gap: 8 },
  presetButton: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 42, borderRadius: 21, backgroundColor: '#EAEAE8' },
  presetText: { fontFamily: bold, ...centeredText(15, 'number'), color: '#222222' },
  active: { backgroundColor: '#171717' },
  white: { color: 'white' },
  save: { backgroundColor: '#171717', borderRadius: 15, alignItems: 'center', padding: 18, marginTop: 20 },
});
