import { centeredText, Chevron, PlusMark } from './Alignment';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Animated, Dimensions, Easing, KeyboardAvoidingView, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSound } from './useSoundEffect';
import { healthyFacts } from './healthyFacts';
import Svg, { Circle, Path } from 'react-native-svg';

type EventKind = 'Birthday' | 'Event' | 'Holiday' | 'Anniversary' | 'Appointment' | 'Other';
type PersonalEvent = { id: string; title: string; date: string; kind: EventKind };
type Goal = { id: string; title: string; done: boolean };
type PersonalData = { events: PersonalEvent[]; goals: Goal[] };
const kinds: EventKind[] = ['Birthday', 'Event', 'Holiday', 'Anniversary', 'Appointment', 'Other'];
const kindColor: Record<EventKind, string> = { Birthday: '#D47C8D', Event: '#6D91BE', Holiday: '#DBA34A', Anniversary: '#B37EB1', Appointment: '#719F98', Other: '#9291A5' };
const icons: Record<EventKind, string> = { Birthday: 'M4.5 12h15v7.5h-15zM4.5 15c1.3 0 1.7 1 3 1s1.7-1 3-1 1.7 1 3 1 1.7-1 3-1 1.7 1 3 1M8 12V9m4 3V8m4 4V9M8 6.5v.3M12 5v.3m4 1.2v.3', Event: 'M5 6.5h14v12.8H5zM8 4v4m8-4v4M5 10.5h14M8.5 14h2m3 0h2m-7 3h2', Holiday: 'M12 4l2.6 5.3 5.9.9-4.25 4.1 1 5.7L12 17.3 6.75 20l1-5.7-4.25-4.1 5.9-.9Z', Anniversary: 'M12 20 4.5 13a4.5 4.5 0 0 1 6.4-6.3l1.1 1 1.1-1a4.5 4.5 0 0 1 6.4 6.3z', Appointment: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4v5l3 2', Other: 'M12 4v16M4 12h16' };
const key = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const fromKey = (value: string) => { const [y, m, d] = value.split('-').map(Number); return new Date(y, m - 1, d); };
const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
function occurs(event: PersonalEvent, date: Date) {
  const start = fromKey(event.date);
  if (date < start) return false;
  if (event.kind !== 'Birthday' && event.kind !== 'Holiday') return key(date) === event.date;
  const day = Math.min(start.getDate(), new Date(date.getFullYear(), start.getMonth() + 1, 0).getDate());
  return date.getMonth() === start.getMonth() && date.getDate() === day;
}
function nextOccurrence(event: PersonalEvent, today: Date): Date | null {
  const start = fromKey(event.date);
  if (event.kind !== 'Birthday' && event.kind !== 'Holiday') return start >= today ? start : null;
  const year = Math.max(today.getFullYear(), start.getFullYear());
  const occurrence = (y: number) => new Date(y, start.getMonth(), Math.min(start.getDate(), new Date(y, start.getMonth() + 1, 0).getDate()));
  const first = occurrence(year);
  return first < today ? occurrence(year + 1) : first;
}
function Icon({ kind, size = 22 }: { kind: EventKind; size?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none"><Path d={icons[kind]} stroke={kindColor[kind]} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" /></Svg>;
}
function Calendar({ month, setMonth, selected, setSelected, events, minimum }: { month: Date; setMonth: (d: Date) => void; selected: Date; setSelected: (d: Date) => void; events?: PersonalEvent[]; minimum?: Date }) {
  const sound = useSound();
  const canPrevious = !minimum || month.getFullYear() > minimum.getFullYear() || (month.getFullYear() === minimum.getFullYear() && month.getMonth() > minimum.getMonth());
  return <View>
    <View style={s.calendarHeader}>
      <Pressable disabled={!canPrevious} accessibilityLabel="Previous month" onPress={() => { sound('tick'); setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1)); }}><Chevron left disabled={!canPrevious} /></Pressable>
      <Text style={s.month}>{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</Text>
      <Pressable accessibilityLabel="Next month" onPress={() => { sound('tick'); setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1)); }}><Chevron /></Pressable>
    </View>
    <View style={s.calendarGrid}>
      {['S','M','T','W','T','F','S'].map((d, i) => <Text key={i} style={s.weekday}>{d}</Text>)}
      {Array.from({ length: month.getDay() }, (_, i) => <View key={`b${i}`} style={s.cell} />)}
      {Array.from({ length: new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate() }, (_, i) => {
        const date = new Date(month.getFullYear(), month.getMonth(), i + 1);
        const chosen = key(date) === key(selected);
        const disabled = !!minimum && date < minimum;
        const dayEvents = events?.filter(e => occurs(e, date)) ?? [];
        const displayedKinds = [...new Set(dayEvents.map(event => event.kind))].slice(0, 3);
        return <Pressable key={i} disabled={disabled} accessibilityRole="button" accessibilityLabel={`${key(date)}${dayEvents.length ? `, ${dayEvents.length} ${dayEvents.length === 1 ? 'event' : 'events'}` : ''}`} accessibilityState={{ selected: chosen, disabled }} onPress={() => { sound('tick'); setSelected(date); }} style={s.cell}>
          <View style={s.day}>{chosen && <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width={30} height={30} viewBox="0 0 30 30"><Circle cx={15} cy={15} r={events ? 13.5 : 15} fill={events ? "none" : "#171717"} stroke={events ? "#171717" : "none"} strokeWidth={1.7} /></Svg>}<Text style={[s.dayText, chosen && !events && { color: 'white' }, disabled && { opacity: 0.25 }]}>{i + 1}</Text></View>
          {events && displayedKinds.length > 0 && <View style={s.eventMarkers}>{displayedKinds.map(kind => <Icon key={kind} kind={kind} size={11} />)}{dayEvents.length > 3 && <Text style={s.eventMore}>+</Text>}</View>}
        </Pressable>;
      })}
    </View>
  </View>;
}
function GoalMenuButton({ goal, onOpen }: { goal: Goal; onOpen: (right: number, top: number) => void }) {
  const ref = useRef<ComponentRef<typeof Pressable>>(null);
  return <Pressable ref={ref} accessibilityRole="button" accessibilityLabel={`Options for ${goal.title}`} hitSlop={10} onPress={() => ref.current?.measureInWindow((x, y, width, height) => {
    const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
    onOpen(Math.max(10, screenWidth - x - width), Math.max(0, Math.min(y + height, screenHeight - 110)));
  })}><Svg width={28} height={32}>{[10, 16, 22].map(y => <Circle key={y} cx={14} cy={y} r={1.35} fill="#8B8A87" />)}</Svg></Pressable>;
}
export function PersonalPage({ today, addingEvent, closeEvent }: { today: Date; addingEvent: boolean; closeEvent: () => void }) {
  const [data, setData] = useState<PersonalData>({ events: [], goals: [] });
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [saveError, setSaveError] = useState(false);
  const queue = useRef(Promise.resolve());
  const [selected, setSelected] = useState(today);
  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [editor, setEditor] = useState<'event' | 'goal' | null>(null);
  const [editId, setEditId] = useState<string>();
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<EventKind>('Birthday');
  const [eventDate, setEventDate] = useState(today);
  const [editMonth, setEditMonth] = useState(month);
  const [dateOpen, setDateOpen] = useState(false);
  const [factIndex, setFactIndex] = useState(0);
  const [goalTab, setGoalTab] = useState(false);
  const sound = useSound();
  // Resolve scroll ownership on the UI thread before the page can intercept a drag.
  const pageScroll = useMemo(() => Gesture.Native(), []);
  const goalsScroll = useMemo(() => Gesture.Native()
    .disallowInterruption(true)
    .blocksExternalGesture(pageScroll), [pageScroll]);
  const [goalMenu, setGoalMenu] = useState<{ goal: Goal; x: number; y: number }>();
  const factMotion = useRef(new Animated.Value(0)).current;
  const factX = useRef(new Animated.Value(0)).current;
  const factY = useRef(new Animated.Value(0)).current;
  const factBusy = useRef(false);
  const changeFact = (direction: number, x: number, y: number) => {
    if (factBusy.current) return;
    factBusy.current = true;
    sound('swipe');
    Animated.parallel([
      Animated.timing(factMotion, { toValue: 1, duration: 140, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      Animated.timing(factX, { toValue: 75 * x, duration: 140, useNativeDriver: true }),
      Animated.timing(factY, { toValue: 50 * y, duration: 140, useNativeDriver: true }),
    ]).start(({ finished }) => {
      if (!finished) { factBusy.current = false; return; }
      setFactIndex(current => (current + direction + healthyFacts.length) % healthyFacts.length);
      factMotion.setValue(-0.3); factX.setValue(-12 * x); factY.setValue(-8 * y);
      Animated.parallel([
        Animated.timing(factMotion, { toValue: 0, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(factX, { toValue: 0, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(factY, { toValue: 0, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]).start(() => { factBusy.current = false; });
    });
  };
  const factGesture = Gesture.Pan().blocksExternalGesture(pageScroll).runOnJS(true).minDistance(20).onUpdate(event => { if (!factBusy.current) { factX.setValue(event.translationX * 0.5); factY.setValue(event.translationY * 0.5); } }).onEnd(event => {
    if (Math.max(Math.abs(event.translationX), Math.abs(event.translationY)) < 35) { Animated.parallel([Animated.spring(factX, { toValue: 0, useNativeDriver: true }), Animated.spring(factY, { toValue: 0, useNativeDriver: true })]).start(); return; }
    const horizontal = Math.abs(event.translationX) >= Math.abs(event.translationY);
    const signed = horizontal ? event.translationX : event.translationY;
    changeFact(signed < 0 ? 1 : -1, horizontal ? Math.sign(signed) : 0, horizontal ? 0 : Math.sign(signed));
  });
  const minimum = new Date(2027, 0, 1);
  useEffect(() => { let live = true; AsyncStorage.getItem('revital.personal.v1').then(raw => { if (!live) return; if (raw) { const parsed = JSON.parse(raw); setData({ events: parsed.events ?? [], goals: parsed.goals ?? [] }); } setStatus('ready'); }).catch(() => { if (live) setStatus('error'); }); return () => { live = false; }; }, []);
  useEffect(() => { if (status !== 'ready') return; queue.current = queue.current.then(() => AsyncStorage.setItem('revital.personal.v1', JSON.stringify(data))).then(() => setSaveError(false)).catch(() => setSaveError(true)); }, [data, status]);
  useEffect(() => { if (addingEvent) { setEditor('event'); setEditId(undefined); setTitle(''); setKind('Birthday'); setEventDate(today); setEditMonth(new Date(today.getFullYear(), today.getMonth(), 1)); setDateOpen(false); } }, [addingEvent]);
  const selectedEvents = data.events.filter(e => occurs(e, selected));
  const upcoming = useMemo(() => data.events.map(event => ({ event, date: nextOccurrence(event, today) })).filter((item): item is { event: PersonalEvent; date: Date } => item.date !== null).sort((a, b) => a.date.getTime() - b.date.getTime())[0], [data.events, today]);
  const close = () => { setEditor(null); setEditId(undefined); closeEvent(); };
  const editEvent = (event: PersonalEvent) => { sound('tap'); setEditor('event'); setEditId(event.id); setTitle(event.title); setKind(event.kind); const date = fromKey(event.date); setEventDate(date); setEditMonth(new Date(date.getFullYear(), date.getMonth(), 1)); setDateOpen(false); };
  const editGoal = (goal?: Goal) => { sound('tap'); setEditor('goal'); setEditId(goal?.id); setTitle(goal?.title ?? ''); };
  const save = () => {
    const name = title.trim(); if (!name) return;
    sound('done');
    if (editor === 'event') setData(prev => ({ ...prev, events: editId ? prev.events.map(e => e.id === editId ? { ...e, title: name, kind, date: key(eventDate) } : e) : [...prev.events, { id: newId(), title: name, kind, date: key(eventDate) }] }));
    else setData(prev => ({ ...prev, goals: editId ? prev.goals.map(g => g.id === editId ? { ...g, title: name } : g) : [...prev.goals, { id: newId(), title: name, done: false }] }));
    close();
  };
  const remove = () => { if (!editId) return; sound('tap'); setData(prev => editor === 'event' ? { ...prev, events: prev.events.filter(e => e.id !== editId) } : { ...prev, goals: prev.goals.filter(g => g.id !== editId) }); close(); };
  return <>
    <GestureDetector gesture={pageScroll}>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={s.page} showsVerticalScrollIndicator={false}>
      <Text style={s.title}>Personal</Text>
      {status !== 'ready' ? <Text style={s.muted}>{status === 'loading' ? 'Loading your page…' : 'Couldn’t load your personal entries. Reopen the app to try again.'}</Text> : <>
        {saveError && <Text style={{ color: '#AC5353' }}>Couldn’t save your changes on this device.</Text>}
        <Text style={s.section}>Upcoming</Text>
        <View style={s.card}>{upcoming ? <Pressable style={s.eventRow} onPress={() => editEvent(upcoming.event)}><View style={s.iconBackground}><Icon kind={upcoming.event.kind} size={34} /></View><View style={{ flex: 1 }}><Text style={s.itemTitle}>{upcoming.event.title}</Text><Text style={s.muted}>{upcoming.date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</Text></View></Pressable> : <Text style={s.muted}>Your upcoming events will appear here.</Text>}</View>
        <Text style={s.section}>Calendar</Text>
        <View style={s.card}><Calendar month={month} setMonth={setMonth} selected={selected} setSelected={setSelected} events={data.events} minimum={minimum} />
          <View style={s.divider} /><Text style={[s.smallHeading, { color: '#171717' }]}>{selected.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })}</Text>
          {selectedEvents.length ? selectedEvents.map(event => <Pressable key={event.id} onPress={() => editEvent(event)} style={s.eventRow}><Icon kind={event.kind} size={19} /><Text style={[s.itemTitle, { flex: 1 }]}>{event.title}</Text><Text style={s.muted}>{event.kind}</Text></Pressable>) : <Text style={s.muted}>No events on this day.</Text>}
        </View>
        <View style={s.headingRow}><Text style={s.section}>Personal goals</Text><Pressable accessibilityRole="button" accessibilityLabel="Add personal goal" onPress={() => editGoal()} style={s.goalPlus}><PlusMark size={18} color="white" /></Pressable></View>
        <View style={s.goalTabs} accessibilityRole="tablist">{[false, true].map(done => <Pressable key={String(done)} accessibilityRole="tab" accessibilityState={{ selected: goalTab === done }} onPress={() => { if (goalTab !== done) sound('tap'); setGoalTab(done); }} style={[s.goalTab, goalTab === done && s.goalTabSelected]}><Text style={[s.goalTabText, goalTab === done && s.goalTabTextSelected]}>{done ? 'Done' : 'Active'}</Text></Pressable>)}</View>
        {(() => { const done = goalTab; const goals = data.goals.filter(g => g.done === done); return <View style={[s.card, { marginBottom: 10 }]}>{goals.length ? <GestureDetector gesture={goalsScroll}>
          <ScrollView key={String(done)} style={{ maxHeight: 190 }} nestedScrollEnabled={false}
            overScrollMode="never" showsVerticalScrollIndicator keyboardShouldPersistTaps="handled">
            {goals.map(goal => <View key={goal.id} style={s.goalRow}><Pressable accessibilityRole="checkbox" accessibilityLabel={goal.title} accessibilityState={{ checked: goal.done }} onPress={() => { sound(done ? 'tap' : 'done'); setData(prev => ({ ...prev, goals: prev.goals.map(g => g.id === goal.id ? { ...g, done: !g.done } : g) })); }} style={s.check}><Svg width={22} height={22} viewBox="0 0 22 22"><Circle cx={11} cy={11} r={9} fill={done ? '#719F98' : 'none'} stroke={done ? '#719F98' : '#BDBCB7'} strokeWidth={1.5} />{done && <Path d="m6.5 11 3 3 6-6" fill="none" stroke="white" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />}</Svg></Pressable><Text style={[s.itemTitle, { flex: 1 }, done && { color: '#8B8A87' }]}>{goal.title}</Text><GoalMenuButton goal={goal} onOpen={(x, y) => { sound('tap'); setGoalMenu({ goal, x, y }); }} /></View>)}
          </ScrollView>
        </GestureDetector> : <Text style={s.muted}>{done ? 'Completed goals appear here.' : 'Add a goal to get started.'}</Text>}</View>; })()}
        <GestureDetector gesture={factGesture}><Animated.View style={[s.card, s.fact, { opacity: factMotion.interpolate({ inputRange: [-0.3, 0, 1], outputRange: [0, 1, 0] }), transform: [{ translateX: factX }, { translateY: factY }, { scale: factMotion.interpolate({ inputRange: [-0.3, 0, 1], outputRange: [0.98, 1, 0.96] }) }] }]}>
          <Svg width={30} height={30} viewBox="0 0 30 30" fill="none"><Path d="M15 4.5c4.2 0 7.3 3.1 7.3 7 0 2.4-1 4.3-2.8 5.8-.9.8-1.4 1.6-1.4 2.7h-6.2c0-1.1-.5-1.9-1.4-2.7-1.8-1.5-2.8-3.4-2.8-5.8 0-3.9 3.1-7 7.3-7ZM12 23h6m-5 2.5h4M15 1.5v1M3.5 10.5h1.7M24.8 10.5h1.7M5.8 3.8l1.3 1.3M24.2 3.8l-1.3 1.3" stroke="#C5963C" strokeWidth={1.65} strokeLinecap="round" strokeLinejoin="round" /><Path d="M12.5 12.5 15 15l2.5-2.5M15 15v5" stroke="#C5963C" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" /></Svg>
          <View style={{ flex: 1 }}><Text style={s.smallHeading}>Healthy fact</Text><Text style={s.factText}>{healthyFacts[factIndex].text}</Text><Text accessibilityRole="link" onPress={() => { Linking.openURL(healthyFacts[factIndex].source).catch(() => {}); }} style={s.factSource}>Source ↗</Text></View><Pressable accessibilityLabel="Next healthy fact" onPress={() => changeFact(1, -1, 0)}><Chevron /></Pressable>
        </Animated.View></GestureDetector>
      </>}
    </ScrollView>
    </GestureDetector>
    <Modal visible={!!goalMenu} transparent animationType="fade" onRequestClose={() => setGoalMenu(undefined)} statusBarTranslucent>
      <View style={{ flex: 1 }}><Pressable accessibilityLabel="Close menu" style={StyleSheet.absoluteFill} onPress={() => setGoalMenu(undefined)} />
        {goalMenu && <View style={[s.goalMenu, { top: goalMenu.y, right: goalMenu.x }]}>
          <Pressable style={s.goalMenuItem} onPress={() => { const goal = goalMenu.goal; setGoalMenu(undefined); editGoal(goal); }}><Svg width={18} height={18} viewBox="0 0 20 20" fill="none"><Path d="m4 13.9-.7 3 3-.7L16.1 6.4a1.7 1.7 0 0 0-2.4-2.4L4 13.9ZM12.7 5l2.4 2.4" stroke="#383835" strokeWidth={1.45} strokeLinejoin="round" /></Svg><Text style={s.goalMenuText}>Edit</Text></Pressable>
          <View style={s.menuDivider} /><Pressable style={s.goalMenuItem} onPress={() => { sound('tap'); const id = goalMenu.goal.id; setData(prev => ({ ...prev, goals: prev.goals.filter(goal => goal.id !== id) })); setGoalMenu(undefined); }}><Svg width={18} height={18} viewBox="0 0 20 20" fill="none"><Path d="M4.5 5.5h11M8 3.5h4m-6 2 1 10.5h6l1-10.5M8.5 8v5.5m3-5.5v5.5" stroke="#A65A59" strokeWidth={1.45} strokeLinecap="round" strokeLinejoin="round" /></Svg><Text style={[s.goalMenuText, { color: '#A65A59' }]}>Delete</Text></Pressable>
        </View>}
      </View>
    </Modal>
    <Modal visible={editor !== null} transparent animationType="slide" onRequestClose={close}><KeyboardAvoidingView behavior="height" style={s.backdrop}><Pressable style={StyleSheet.absoluteFill} onPress={close} /><View style={s.sheet}><View style={s.sheetHeader}><Text style={s.section}>{editor === 'event' ? (editId ? 'Edit event' : 'New event') : (editId ? 'Edit goal' : 'New goal')}</Text><Pressable accessibilityLabel="Close" onPress={close}><Text style={s.close}>×</Text></Pressable></View><ScrollView keyboardShouldPersistTaps="handled" nestedScrollEnabled>
      <TextInput value={title} onChangeText={setTitle} maxLength={100} placeholder={editor === 'event' ? 'Event name' : 'Your goal'} placeholderTextColor="#A5A49F" style={s.input} />
      {editor === 'event' && <><Text style={s.formLabel}>Type</Text><View style={s.kindGrid}>{kinds.map(k => <Pressable key={k} accessibilityRole="radio" accessibilityState={{ selected: kind === k }} onPress={() => { sound('tick'); setKind(k); }} style={[s.kindChip, kind === k && { backgroundColor: kindColor[k] + '22', borderColor: kindColor[k] }]}><Icon kind={k} size={16} /><Text style={s.kindText}>{k}</Text></Pressable>)}</View><Text style={s.recurrence}>{kind === 'Birthday' || kind === 'Holiday' ? 'Repeats every year' : 'One-time event'}</Text><Pressable style={s.dateButton} onPress={() => { sound('tick'); setDateOpen(!dateOpen); }}><Text style={s.itemTitle}>Date</Text><Text style={s.muted}>{eventDate.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}  ▾</Text></Pressable>{dateOpen && <Calendar month={editMonth} setMonth={setEditMonth} selected={eventDate} setSelected={d => { setEventDate(d); setDateOpen(false); }} minimum={minimum} />}</>}
      <Pressable disabled={!title.trim() || status !== 'ready'} style={[s.save, (!title.trim() || status !== 'ready') && { opacity: 0.4 }]} onPress={save}><Text style={s.saveText}>{editId ? 'Save changes' : editor === 'event' ? 'Add event' : 'Add goal'}</Text></Pressable>{editId && editor === 'event' && <Pressable style={s.delete} onPress={remove}><Text style={s.deleteText}>Delete {editor}</Text></Pressable>}
    </ScrollView></View></KeyboardAvoidingView></Modal>
  </>;
}
const medium = 'JosefinSans_500Medium';
const bold = 'JosefinSans_600SemiBold';
const s = StyleSheet.create({
  goalMenu: { position: 'absolute', width: 150, backgroundColor: '#FFFFFF', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 4, elevation: 8, borderWidth: 1, borderColor: '#EAEAE8' }, goalMenuItem: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 44 }, goalMenuText: { fontFamily: medium, ...centeredText(15, 'label'), color: '#171717' }, menuDivider: { height: 1, backgroundColor: '#EAEAE8' }, eventMarkers: { position: 'absolute', bottom: -2, flexDirection: 'row', alignItems: 'center', gap: 1 }, eventMore: { fontFamily: bold, color: '#777773', fontSize: 10 },
  goalTabs: { flexDirection: 'row', backgroundColor: '#EEEDEA', borderRadius: 13, padding: 3, marginBottom: 10 }, goalTab: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 10 }, goalTabSelected: { backgroundColor: '#FFFFFF' }, goalTabText: { fontFamily: medium, color: '#888884', ...centeredText(13, 'label') }, goalTabTextSelected: { color: '#171717' },
  page: { paddingHorizontal: 25, paddingBottom: 48 }, title: { fontSize: 24, color: '#171717', fontFamily: bold, marginTop: 8 }, section: { ...centeredText(19, 'label'), fontFamily: bold, color: '#171717', marginTop: 24, marginBottom: 12 }, card: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 16, borderColor: '#EDEDEA', borderWidth: 1 }, headingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, goalPlus: { marginTop: 12, width: 30, height: 30, borderRadius: 15, backgroundColor: '#171717', alignItems: 'center', justifyContent: 'center' }, itemTitle: { fontFamily: medium, ...centeredText(15, 'label'), color: '#292929' }, muted: { fontFamily: medium, color: '#888884', fontSize: 13, marginTop: 4 }, smallHeading: { fontFamily: bold, color: '#555551', fontSize: 13, marginBottom: 8 }, eventRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 }, iconBackground: { width: 42, height: 42, borderRadius: 14, justifyContent: 'center', alignItems: 'center' }, calendarHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }, month: { color: '#171717', ...centeredText(15, 'label'), fontFamily: bold }, calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' }, weekday: { width: '14.2857%', textAlign: 'center', fontSize: 12, color: '#999995', fontFamily: medium, marginBottom: 5 }, cell: { width: '14.2857%', height: 46, alignItems: 'center', justifyContent: 'center' }, day: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 15 }, chosen: { backgroundColor: '#171717' }, dayText: { fontFamily: medium, color: '#333330', ...centeredText(13, 'number') }, dot: { position: 'absolute', bottom: 1, width: 4, height: 4, borderRadius: 2 }, divider: { height: 1, backgroundColor: '#EDEDEA', marginVertical: 12 }, goalRow: { minHeight: 45, flexDirection: 'row', alignItems: 'center', gap: 10 }, check: { padding: 2 }, fact: { marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }, factSource: { fontFamily: medium, fontSize: 11, color: '#888884', marginTop: 6 }, factText: { fontFamily: medium, fontSize: 14, lineHeight: 20, color: '#444440' }, backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#17171755' }, sheet: { maxHeight: '90%', backgroundColor: '#F8F8F6', borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 22, paddingBottom: 30 }, sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, close: { fontSize: 30, color: '#777773' }, input: { fontFamily: medium, fontSize: 17, color: '#171717', backgroundColor: 'white', padding: 16, borderRadius: 14, marginTop: 10 }, formLabel: { fontFamily: bold, fontSize: 15, marginTop: 20, marginBottom: 9, color: '#171717' }, kindGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, kindChip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: '#EAEAE8', backgroundColor: 'white', borderRadius: 18, paddingHorizontal: 11, paddingVertical: 9 }, kindText: { fontFamily: medium, ...centeredText(13, 'label'), color: '#333330' }, recurrence: { fontFamily: medium, color: '#888884', fontSize: 12, marginTop: 10 }, dateButton: { backgroundColor: 'white', borderRadius: 14, marginTop: 16, padding: 15, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }, save: { backgroundColor: '#171717', borderRadius: 15, alignItems: 'center', padding: 17, marginTop: 20 }, saveText: { color: 'white', fontFamily: bold, fontSize: 15 }, delete: { backgroundColor: '#EAEAE8', alignItems: 'center', padding: 16, borderRadius: 15, marginTop: 8 }, deleteText: { fontFamily: bold, color: '#AD5757', fontSize: 15 },
});
