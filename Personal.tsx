import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

type EventKind = 'Birthday' | 'Event' | 'Holiday' | 'Anniversary' | 'Appointment' | 'Other';
type PersonalEvent = { id: string; title: string; date: string; kind: EventKind };
type Goal = { id: string; title: string; done: boolean };
type PersonalData = { events: PersonalEvent[]; goals: Goal[] };
const kinds: EventKind[] = ['Birthday', 'Event', 'Holiday', 'Anniversary', 'Appointment', 'Other'];
const kindColor: Record<EventKind, string> = { Birthday: '#D47C8D', Event: '#6D91BE', Holiday: '#DBA34A', Anniversary: '#B37EB1', Appointment: '#719F98', Other: '#9291A5' };
const icons: Record<EventKind, string> = { Birthday: 'M5 12h14v7H5zM4 19h16M7 12V9m5 3V8m5 4V9M7 6v1m5-3v2m5 0v1', Event: 'M5 6h14v13H5zM8 4v4m8-4v4M5 10h14', Holiday: 'M12 3 14 8h5l-4 3 1.5 5L12 13l-4.5 3L9 11 5 8h5z', Anniversary: 'M12 20 4.5 13a4.5 4.5 0 0 1 6.4-6.3l1.1 1 1.1-1a4.5 4.5 0 0 1 6.4 6.3z', Appointment: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4v5l3 2', Other: 'M12 4v16M4 12h16' };
const facts = [
  'Water helps your body function normally and prevents dehydration.',
  'Regular physical activity can improve sleep quality.',
  'Getting enough sleep supports attention and memory.',
  'Water needs vary with activity, age and other factors.',
];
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
  const canPrevious = !minimum || month.getFullYear() > minimum.getFullYear() || (month.getFullYear() === minimum.getFullYear() && month.getMonth() > minimum.getMonth());
  return <View>
    <View style={s.calendarHeader}>
      <Pressable disabled={!canPrevious} accessibilityLabel="Previous month" onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><Text style={[s.arrow, !canPrevious && { opacity: 0.25 }]}>‹</Text></Pressable>
      <Text style={s.month}>{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</Text>
      <Pressable accessibilityLabel="Next month" onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><Text style={s.arrow}>›</Text></Pressable>
    </View>
    <View style={s.calendarGrid}>
      {['S','M','T','W','T','F','S'].map((d, i) => <Text key={i} style={s.weekday}>{d}</Text>)}
      {Array.from({ length: month.getDay() }, (_, i) => <View key={`b${i}`} style={s.cell} />)}
      {Array.from({ length: new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate() }, (_, i) => {
        const date = new Date(month.getFullYear(), month.getMonth(), i + 1);
        const chosen = key(date) === key(selected);
        const disabled = !!minimum && date < minimum;
        const first = events?.find(e => occurs(e, date));
        return <Pressable key={i} disabled={disabled} accessibilityRole="button" accessibilityLabel={key(date)} accessibilityState={{ selected: chosen, disabled }} onPress={() => setSelected(date)} style={s.cell}>
          <View style={[s.day, chosen && s.chosen]}><Text style={[s.dayText, chosen && { color: 'white' }, disabled && { opacity: 0.25 }]}>{i + 1}</Text></View>
          {first && <View style={[s.dot, { backgroundColor: kindColor[first.kind] }]} />}
        </Pressable>;
      })}
    </View>
  </View>;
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
  const minimum = new Date(2027, 0, 1);
  useEffect(() => { let live = true; AsyncStorage.getItem('revital.personal.v1').then(raw => { if (!live) return; if (raw) { const parsed = JSON.parse(raw); setData({ events: parsed.events ?? [], goals: parsed.goals ?? [] }); } setStatus('ready'); }).catch(() => { if (live) setStatus('error'); }); return () => { live = false; }; }, []);
  useEffect(() => { if (status !== 'ready') return; queue.current = queue.current.then(() => AsyncStorage.setItem('revital.personal.v1', JSON.stringify(data))).then(() => setSaveError(false)).catch(() => setSaveError(true)); }, [data, status]);
  useEffect(() => { if (addingEvent) { setEditor('event'); setEditId(undefined); setTitle(''); setKind('Birthday'); setEventDate(today); setEditMonth(new Date(today.getFullYear(), today.getMonth(), 1)); setDateOpen(false); } }, [addingEvent]);
  const selectedEvents = data.events.filter(e => occurs(e, selected));
  const upcoming = useMemo(() => data.events.map(event => ({ event, date: nextOccurrence(event, today) })).filter((item): item is { event: PersonalEvent; date: Date } => item.date !== null).sort((a, b) => a.date.getTime() - b.date.getTime())[0], [data.events, today]);
  const close = () => { setEditor(null); setEditId(undefined); closeEvent(); };
  const editEvent = (event: PersonalEvent) => { setEditor('event'); setEditId(event.id); setTitle(event.title); setKind(event.kind); const date = fromKey(event.date); setEventDate(date); setEditMonth(new Date(date.getFullYear(), date.getMonth(), 1)); setDateOpen(false); };
  const editGoal = (goal?: Goal) => { setEditor('goal'); setEditId(goal?.id); setTitle(goal?.title ?? ''); };
  const save = () => {
    const name = title.trim(); if (!name) return;
    if (editor === 'event') setData(prev => ({ ...prev, events: editId ? prev.events.map(e => e.id === editId ? { ...e, title: name, kind, date: key(eventDate) } : e) : [...prev.events, { id: newId(), title: name, kind, date: key(eventDate) }] }));
    else setData(prev => ({ ...prev, goals: editId ? prev.goals.map(g => g.id === editId ? { ...g, title: name } : g) : [...prev.goals, { id: newId(), title: name, done: false }] }));
    close();
  };
  const remove = () => { if (!editId) return; setData(prev => editor === 'event' ? { ...prev, events: prev.events.filter(e => e.id !== editId) } : { ...prev, goals: prev.goals.filter(g => g.id !== editId) }); close(); };
  return <>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={s.page} showsVerticalScrollIndicator={false}>
      <Text style={s.title}>Personal</Text>
      {status !== 'ready' ? <Text style={s.muted}>{status === 'loading' ? 'Loading your page…' : 'Couldn’t load your personal entries. Reopen the app to try again.'}</Text> : <>
        {saveError && <Text style={{ color: '#AC5353' }}>Couldn’t save your changes on this device.</Text>}
        <Text style={s.section}>Upcoming</Text>
        <View style={s.card}>{upcoming ? <Pressable style={s.eventRow} onPress={() => editEvent(upcoming.event)}><View style={[s.iconBackground, { backgroundColor: kindColor[upcoming.event.kind] + '22' }]}><Icon kind={upcoming.event.kind} /></View><View style={{ flex: 1 }}><Text style={s.itemTitle}>{upcoming.event.title}</Text><Text style={s.muted}>{upcoming.date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</Text></View></Pressable> : <Text style={s.muted}>Your upcoming events will appear here.</Text>}</View>
        <Text style={s.section}>Calendar</Text>
        <View style={s.card}><Calendar month={month} setMonth={setMonth} selected={selected} setSelected={setSelected} events={data.events} minimum={minimum} />
          <View style={s.divider} /><Text style={s.smallHeading}>{selected.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })}</Text>
          {selectedEvents.length ? selectedEvents.map(event => <Pressable key={event.id} onPress={() => editEvent(event)} style={s.eventRow}><Icon kind={event.kind} size={19} /><Text style={[s.itemTitle, { flex: 1 }]}>{event.title}</Text><Text style={s.muted}>{event.kind}</Text></Pressable>) : <Text style={s.muted}>No events on this day.</Text>}
        </View>
        <View style={s.headingRow}><Text style={s.section}>Personal goals</Text><Pressable accessibilityRole="button" accessibilityLabel="Add personal goal" onPress={() => editGoal()} style={s.goalPlus}><Text style={s.plusText}>+</Text></Pressable></View>
        {[false, true].map(done => { const goals = data.goals.filter(g => g.done === done); return <View key={String(done)} style={[s.card, { marginBottom: 10 }]}><Text style={s.smallHeading}>{done ? 'Accomplished' : 'To accomplish'}</Text>{goals.length ? <ScrollView style={{ maxHeight: 190 }} nestedScrollEnabled showsVerticalScrollIndicator>{goals.map(goal => <View key={goal.id} style={s.goalRow}><Pressable accessibilityRole="checkbox" accessibilityLabel={goal.title} accessibilityState={{ checked: goal.done }} onPress={() => setData(prev => ({ ...prev, goals: prev.goals.map(g => g.id === goal.id ? { ...g, done: !g.done } : g) }))} style={s.check}><Svg width={22} height={22} viewBox="0 0 22 22"><Circle cx={11} cy={11} r={9} fill={done ? '#719F98' : 'none'} stroke={done ? '#719F98' : '#BDBCB7'} strokeWidth={1.5} />{done && <Path d="m6.5 11 3 3 6-6" fill="none" stroke="white" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />}</Svg></Pressable><Text style={[s.itemTitle, { flex: 1 }, done && { color: '#8B8A87' }]}>{goal.title}</Text><Pressable accessibilityLabel={`Edit ${goal.title}`} onPress={() => editGoal(goal)} hitSlop={10}><Text style={s.more}>⋮</Text></Pressable></View>)}</ScrollView> : <Text style={s.muted}>{done ? 'Completed goals appear here.' : 'Add a goal to get started.'}</Text>}</View>; })}
        <View style={[s.card, s.fact]}><View style={[s.iconBackground, { backgroundColor: '#FBF0D8' }]}><Svg width={22} height={22} viewBox="0 0 24 24" fill="none"><Path d="M9 18h6m-5 3h4M8 14c-1.5-1.2-2.2-3-2.2-4.5a6.2 6.2 0 1 1 12.4 0c0 1.5-.7 3.3-2.2 4.5-.8.6-1 1.3-1 2H9c0-.7-.2-1.4-1-2Z" stroke="#C5963C" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" /></Svg></View><View style={{ flex: 1 }}><Text style={s.smallHeading}>Healthy fact</Text><Text style={s.factText}>{facts[factIndex]}</Text></View><Pressable accessibilityLabel="Next healthy fact" onPress={() => setFactIndex((factIndex + 1) % facts.length)}><Text style={s.arrow}>›</Text></Pressable></View>
      </>}
    </ScrollView>
    <Modal visible={editor !== null} transparent animationType="slide" onRequestClose={close}><KeyboardAvoidingView behavior="height" style={s.backdrop}><Pressable style={StyleSheet.absoluteFill} onPress={close} /><View style={s.sheet}><View style={s.sheetHeader}><Text style={s.section}>{editor === 'event' ? (editId ? 'Edit event' : 'New event') : (editId ? 'Edit goal' : 'New goal')}</Text><Pressable accessibilityLabel="Close" onPress={close}><Text style={s.close}>×</Text></Pressable></View><ScrollView keyboardShouldPersistTaps="handled" nestedScrollEnabled>
      <TextInput value={title} onChangeText={setTitle} maxLength={100} placeholder={editor === 'event' ? 'Event name' : 'Your goal'} placeholderTextColor="#A5A49F" style={s.input} />
      {editor === 'event' && <><Text style={s.formLabel}>Type</Text><View style={s.kindGrid}>{kinds.map(k => <Pressable key={k} accessibilityRole="radio" accessibilityState={{ selected: kind === k }} onPress={() => setKind(k)} style={[s.kindChip, kind === k && { backgroundColor: kindColor[k] + '22', borderColor: kindColor[k] }]}><Icon kind={k} size={16} /><Text style={s.kindText}>{k}</Text></Pressable>)}</View><Text style={s.recurrence}>{kind === 'Birthday' || kind === 'Holiday' ? 'Repeats every year' : 'One-time event'}</Text><Pressable style={s.dateButton} onPress={() => setDateOpen(!dateOpen)}><Text style={s.itemTitle}>Date</Text><Text style={s.muted}>{eventDate.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}  ▾</Text></Pressable>{dateOpen && <Calendar month={editMonth} setMonth={setEditMonth} selected={eventDate} setSelected={d => { setEventDate(d); setDateOpen(false); }} minimum={minimum} />}</>}
      <Pressable disabled={!title.trim() || status !== 'ready'} style={[s.save, (!title.trim() || status !== 'ready') && { opacity: 0.4 }]} onPress={save}><Text style={s.saveText}>{editId ? 'Save changes' : editor === 'event' ? 'Add event' : 'Add goal'}</Text></Pressable>{editId && <Pressable style={s.delete} onPress={remove}><Text style={s.deleteText}>Delete {editor}</Text></Pressable>}
    </ScrollView></View></KeyboardAvoidingView></Modal>
  </>;
}
const medium = 'JosefinSans_500Medium';
const bold = 'JosefinSans_600SemiBold';
const s = StyleSheet.create({
  page: { paddingHorizontal: 25, paddingBottom: 48 }, title: { fontSize: 24, color: '#171717', fontFamily: bold, marginTop: 8 }, section: { fontSize: 19, fontFamily: bold, color: '#171717', marginTop: 24, marginBottom: 12 }, card: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 16, borderColor: '#EDEDEA', borderWidth: 1 }, headingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, goalPlus: { marginTop: 13, width: 34, height: 34, borderRadius: 17, backgroundColor: '#171717', alignItems: 'center', justifyContent: 'center' }, plusText: { color: 'white', fontSize: 26, lineHeight: 30 }, itemTitle: { fontFamily: medium, fontSize: 15, color: '#292929' }, muted: { fontFamily: medium, color: '#888884', fontSize: 13, marginTop: 4 }, smallHeading: { fontFamily: bold, color: '#555551', fontSize: 13, marginBottom: 8 }, eventRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 }, iconBackground: { width: 42, height: 42, borderRadius: 14, justifyContent: 'center', alignItems: 'center' }, calendarHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }, month: { color: '#171717', fontSize: 15, fontFamily: bold }, arrow: { fontSize: 27, color: '#555551', paddingHorizontal: 7 }, calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' }, weekday: { width: '14.2857%', textAlign: 'center', fontSize: 12, color: '#999995', fontFamily: medium, marginBottom: 5 }, cell: { width: '14.2857%', height: 39, alignItems: 'center', justifyContent: 'center' }, day: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 15 }, chosen: { backgroundColor: '#171717' }, dayText: { fontFamily: medium, color: '#333330', fontSize: 13 }, dot: { position: 'absolute', bottom: 1, width: 4, height: 4, borderRadius: 2 }, divider: { height: 1, backgroundColor: '#EDEDEA', marginVertical: 12 }, goalRow: { minHeight: 45, flexDirection: 'row', alignItems: 'center', gap: 10 }, check: { padding: 2 }, more: { fontSize: 24, color: '#8B8A87', paddingHorizontal: 5 }, fact: { marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }, factText: { fontFamily: medium, fontSize: 14, lineHeight: 20, color: '#444440' }, backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#17171755' }, sheet: { maxHeight: '90%', backgroundColor: '#F8F8F6', borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 22, paddingBottom: 30 }, sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, close: { fontSize: 30, color: '#777773' }, input: { fontFamily: medium, fontSize: 17, color: '#171717', backgroundColor: 'white', padding: 16, borderRadius: 14, marginTop: 10 }, formLabel: { fontFamily: bold, fontSize: 15, marginTop: 20, marginBottom: 9, color: '#171717' }, kindGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, kindChip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: '#EAEAE8', backgroundColor: 'white', borderRadius: 18, paddingHorizontal: 11, paddingVertical: 9 }, kindText: { fontFamily: medium, fontSize: 13, color: '#333330' }, recurrence: { fontFamily: medium, color: '#888884', fontSize: 12, marginTop: 10 }, dateButton: { backgroundColor: 'white', borderRadius: 14, marginTop: 16, padding: 15, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }, save: { backgroundColor: '#171717', borderRadius: 15, alignItems: 'center', padding: 17, marginTop: 20 }, saveText: { color: 'white', fontFamily: bold, fontSize: 15 }, delete: { backgroundColor: '#EAEAE8', alignItems: 'center', padding: 16, borderRadius: 15, marginTop: 8 }, deleteText: { fontFamily: bold, color: '#AD5757', fontSize: 15 },
});
