import 'react-native-gesture-handler';
import { SoundContext, useAppSounds, useSound } from './useSoundEffect';
import { centeredText, Chevron } from './Alignment';
import { keys, readRecord, saveRecord, clearRecords, exportRecords } from './userData';
import { WaterPage, useWater } from './Water';
import { PersonalPage } from './Personal';
import { useFonts } from 'expo-font';
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import {
  JosefinSans_300Light,
  JosefinSans_400Regular,
  JosefinSans_500Medium,
  JosefinSans_600SemiBold,
  JosefinSans_700Bold,
} from '@expo-google-fonts/josefin-sans';
import {
  Animated,
  AppState,
  Alert,
  BackHandler,
  Easing,
  KeyboardAvoidingView,
  Modal,
  FlatList,
  Keyboard,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import AnimatedView, { measure, runOnJS, scrollTo, useAnimatedRef, useAnimatedScrollHandler, useAnimatedStyle, useDerivedValue, useFrameCallback, useSharedValue, withTiming } from 'react-native-reanimated';
import type { AnimatedRef, SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

const ink = '#171717';
const muted = '#8B8A87';
const paper = '#F8F8F6';
const line = '#E9E8E4';

type IconName = 'home' | 'plan' | 'track' | 'progress' | 'settings';
type TabName = 'home' | 'plan' | 'track' | 'progress';
type Task = { id: string; title: string; completed: boolean; date: string; time?: string; kind?: 'daily' | 'deadline' };
type WellbeingEntry = Record<string, number>;
type ExtraKind = 'sleep' | 'medication' | 'period' | 'sex' | 'screenTime' | 'studying';
type CategoryKind = 'mood' | 'workout' | 'water' | ExtraKind;
const allCategories: CategoryKind[] = ['mood', 'sleep', 'water', 'workout', 'medication', 'period', 'sex', 'screenTime', 'studying'];
const defaultCategories: CategoryKind[] = ['mood', 'sleep', 'water', 'workout'];

const medicationIcon = 'M7.3 16.7a4 4 0 0 1 0-5.7l3.7-3.7a4 4 0 0 1 5.7 5.7L13 16.7a4 4 0 0 1-5.7 0ZM9.2 9.2l5.6 5.6';
const periodIcon = 'M12 3.5c-2 3-6.4 7.1-6.4 10.9a6.4 6.4 0 0 0 12.8 0C18.4 10.6 14 6.5 12 3.5Z';
const sexIcon = 'M12 19.2 4.9 12.6a4.5 4.5 0 0 1 6.4-6.3l.7.8.7-.8a4.5 4.5 0 0 1 6.4 6.3L12 19.2Z';
const categoryIcons: Record<CategoryKind, string> = {
  mood: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17ZM8.8 9.3v1.1M15.2 9.3v1.1M8.6 14.2a4 4 0 0 0 6.8 0',
  workout: 'M8 12h8M4.5 8.5v7M7 7v10M17 7v10M19.5 8.5v7',
  water: periodIcon,
  sleep: 'M14 3.5A8.6 8.6 0 1 0 20.5 15 7.5 7.5 0 0 1 14 3.5Z',
  medication: medicationIcon,
  period: periodIcon,
  sex: sexIcon,
  studying: 'M3.5 5.5c3-1 5.5-.5 8.5 1.5 3-2 5.5-2.5 8.5-1.5v12c-3-1-5.5-.5-8.5 1.5-3-2-5.5-2.5-8.5-1.5ZM12 7v12',
  screenTime: 'M8 3.5h8a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2ZM10 6h4M11 17.7h2',
};
const sleepShades = ['#E6E1F0', '#D7D0E8', '#C8BEDF', '#B7AAD4', '#A595C9', '#917EBB', '#7D69AD', '#69579C', '#57458B'];

function sleepColor(hours: number) {
  return hours >= 0 && hours <= 16 ? sleepShades[8 - Math.abs(8 - hours)] : '#8175A9';
}

function sleepLabel(value: number) {
  if (value >= 17) return ['Poor', 'Okay', 'Good'][value - 17] ?? 'Recorded';
  return `${value} ${value === 1 ? 'hour' : 'hours'}`;
}

function screenTimeColor(hours: number) {
  const amount = Math.max(0, Math.min(1, hours / 24));
  const start = [252, 231, 229];
  const end = [220, 40, 40];
  const channels = start.map((channel, index) => Math.round(channel + (end[index] - channel) * amount));
  return `rgb(${channels.join(',')})`;
}

function durationLabel(hours: number) {
  const whole = Math.floor(hours);
  return `${whole} h${hours % 1 ? ' 30 min' : ''}`;
}

const extraCategories: Record<ExtraKind, { title: string; color: string; prompt: string; options: { label: string; icon: string; negated?: boolean }[] }> = {
  sleep: { title: 'Sleep', color: '#8175A9', prompt: 'How did you sleep?', options: [
    { label: 'Poor', icon: 'M7.5 9.5v1M16.5 9.5v1M8 16c2-2.5 6-2.5 8 0' },
    { label: 'Okay', icon: 'M7.5 9.5v1M16.5 9.5v1M8 15h8' },
    { label: 'Good', icon: 'M7.5 9.5v1M16.5 9.5v1M8 14c2 2.5 6 2.5 8 0' },
  ] },
  medication: { title: 'Medication', color: '#719A91', prompt: 'Did you take your medication?', options: [
    { label: 'Taken', icon: medicationIcon },
    { label: 'Not taken', icon: medicationIcon, negated: true },
  ] },
  period: { title: 'Period', color: '#C47782', prompt: 'Are you on your period?', options: [
    { label: 'Yes', icon: periodIcon },
    { label: 'No', icon: periodIcon, negated: true },
  ] },
  sex: { title: 'Sex', color: '#B47999', prompt: 'Did you have sex?', options: [
    { label: 'Yes', icon: sexIcon },
    { label: 'No', icon: sexIcon, negated: true },
  ] },
  studying: { title: 'Studying', color: '#7284B5', prompt: 'How long did you study?', options: [] },
  screenTime: { title: 'Screen time', color: '#E0524D', prompt: 'How much time did you spend on screens?', options: [] },
};

function categoryDetails(kind: CategoryKind) {
  if (kind === 'mood') return { title: 'Mood', color: '#5987AC' };
  if (kind === 'workout') return { title: 'Workout', color: '#D78345' };
  if (kind === 'water') return { title: 'Water', color: '#5796CD' };
  return extraCategories[kind];
}

function updateWellbeingEntry(entries: WellbeingEntry, date: string, value: number | null): WellbeingEntry {
  const next = { ...entries };
  if (value === null) delete next[date];
  else next[date] = value;
  return next;
}

const moodOptions = [
  { label: 'Very low', color: '#31558B', eyes: 'M7.5 7.2l2.5 1M14 8.2l2.5-1M8.8 9.4v1.2M15.2 9.4v1.2', mouth: 'M8 16.5c1.8-3 6.2-3 8 0' },
  { label: 'Low', color: '#4978A5', eyes: 'M7.6 8l2.4.8M14 8.8l2.4-.8M8.8 10v1M15.2 10v1', mouth: 'M8.3 16c1.8-2.1 5.6-2.1 7.4 0' },
  { label: 'Down', color: '#7196AD', eyes: 'M8.8 9v1.4M15.2 9v1.4', mouth: 'M8.5 15.7c2-1.3 5-1.3 7 0' },
  { label: 'Okay', color: '#859A98', eyes: 'M8.8 9v1.4M15.2 9v1.4', mouth: 'M8.5 15h7' },
  { label: 'Fine', color: '#96AD87', eyes: 'M8.8 9v1.4M15.2 9v1.4', mouth: 'M8.5 14.8c2 1.2 5 1.2 7 0' },
  { label: 'Good', color: '#77A375', eyes: 'M8.8 9v1.4M15.2 9v1.4', mouth: 'M8 14c2.2 3 5.8 3 8 0' },
  { label: 'Great', color: '#43825B', eyes: 'M7.5 9.8q1.2-2 2.4 0M14.1 9.8q1.2-2 2.4 0', mouth: 'M7.5 13.5c.9 4.7 8.1 4.7 9 0H7.5Z' },
];

const minimumTaskDate = new Date(2027, 0, 1);
const starterTasks: Task[] = [
  { id: 'plan-week', title: 'Plan the week ahead', completed: false, date: getDateKey(getWellbeingToday()) },
  { id: 'mindful-walk', title: 'Take a mindful walk', completed: false, date: getDateKey(getWellbeingToday()) },
  { id: 'drink-water', title: 'Drink a glass of water', completed: true, date: getDateKey(getWellbeingToday()) },
];

function addDays(date: Date, days: number) {
  const nextDate = new Date(date);
  nextDate.setDate(nextDate.getDate() + days);
  return nextDate;
}

function getDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getWellbeingToday() {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return today < minimumTaskDate ? new Date(minimumTaskDate) : today;
}

function AppIcon({
  name,
  active = false,
  size = 22,
}: {
  name: IconName;
  active?: boolean;
  size?: number;
}) {
  const color = active ? ink : '#92918E';
  const strokeWidth = active ? 1.9 : 1.65;

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {name === 'home' && (
        <Path
          d="M3.9 11.1Q3.9 9.8 5 8.9L10.4 4.4Q12 3.1 13.6 4.4L19 8.9Q20.1 9.8 20.1 11.1V17.5Q20.1 20.3 17.3 20.3H14.4V15.6A2.4 2.4 0 0 0 9.6 15.6V20.3H6.7Q3.9 20.3 3.9 17.5Z"
          stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round"
        />
      )}
      {name === 'plan' && (
        <>
          <Circle cx={12} cy={12} r={8.6} stroke={color} strokeWidth={strokeWidth} />
          <Circle cx={8.9} cy={10.1} r={1.05} fill={color} />
          <Circle cx={15.1} cy={10.1} r={1.05} fill={color} />
          <Path d="M8.3 14Q12 18.4 15.7 14" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
        </>
      )}
      {name === 'track' && (
        <>
          <Path d="M11.4 3.9Q12 3.1 12.6 3.9C15 6.9 18.8 10.5 18.8 14A6.8 6.8 0 1 1 5.2 14C5.2 10.5 9 6.9 11.4 3.9Z"
            stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" />
          <Path d="M8.7 14.2Q9 16.8 11.5 17.3" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
        </>
      )}
      {name === 'progress' && (
        <>
          <Circle cx={12} cy={7.1} r={3.65} stroke={color} strokeWidth={strokeWidth} />
          <Path d="M4.3 20.3C4.3 16.1 7.6 13.7 12 13.7S19.7 16.1 19.7 20.3"
            stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
        </>
      )}
      {name === 'settings' && (
        <>
          <Path d="M19.63 9.96L21.68 10.47A9.8 9.8 0 0 1 21.68 13.53L19.63 14.04A7.9 7.9 0 0 1 18.84 15.95L19.93 17.76A9.8 9.8 0 0 1 17.76 19.93L15.95 18.84A7.9 7.9 0 0 1 14.04 19.63L13.53 21.68A9.8 9.8 0 0 1 10.47 21.68L9.96 19.63A7.9 7.9 0 0 1 8.05 18.84L6.24 19.93A9.8 9.8 0 0 1 4.07 17.76L5.16 15.95A7.9 7.9 0 0 1 4.37 14.04L2.32 13.53A9.8 9.8 0 0 1 2.32 10.47L4.37 9.96A7.9 7.9 0 0 1 5.16 8.05L4.07 6.24A9.8 9.8 0 0 1 6.24 4.07L8.05 5.16A7.9 7.9 0 0 1 9.96 4.37L10.47 2.32A9.8 9.8 0 0 1 13.53 2.32L14.04 4.37A7.9 7.9 0 0 1 15.95 5.16L17.76 4.07A9.8 9.8 0 0 1 19.93 6.24L18.84 8.05A7.9 7.9 0 0 1 19.63 9.96Z" stroke={ink} strokeWidth={1.75} strokeLinejoin="round" />
          <Circle cx={12} cy={12} r={3.35} stroke={ink} strokeWidth={1.75} />
        </>
      )}
    </Svg>
  );
}

function TaskCheck({ checked, onToggle }: { checked: boolean; onToggle: () => void }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={checked ? 'Mark task as incomplete' : 'Mark task as complete'}
      accessibilityState={{ checked }}
      onPress={onToggle}
      style={styles.taskCheckButton}
    >
      <Svg width={21} height={21} viewBox="0 0 22 22" fill="none">
        <Circle
          cx="11"
          cy="11"
          r="9"
          fill={checked ? ink : 'transparent'}
          stroke={checked ? ink : '#BDBCB7'}
          strokeWidth={checked ? 1.5 : 1.35}
        />
        {checked && (
          <Path
            d="m6.8 11.2 2.8 2.7 5.7-5.9"
            stroke="#FFFFFF"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </Svg>
    </Pressable>
  );
}

function ExpandableSection({ open, children }: { open: boolean; children: ReactNode }) {
  const [mounted, setMounted] = useState(open);
  const [contentHeight, setContentHeight] = useState(0);
  const height = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (open && !mounted) {
      setMounted(true);
      return;
    }
    if (open && !contentHeight) return;

    const animation = Animated.parallel([
      Animated.timing(height, { toValue: open ? contentHeight : 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: false }),
      Animated.timing(opacity, { toValue: open ? 1 : 0, duration: open ? 230 : 150, easing: Easing.out(Easing.quad), useNativeDriver: false }),
    ]);
    animation.start(({ finished }) => {
      if (finished && !open) {
        setMounted(false);
        setContentHeight(0);
      }
    });
    return () => animation.stop();
  }, [open, mounted, contentHeight, height, opacity]);

  return (
    <Animated.View style={{ height, overflow: 'hidden', alignSelf: 'stretch' }} pointerEvents={open ? 'auto' : 'none'}>
      {mounted && (
        <Animated.View
          onLayout={event => setContentHeight(event.nativeEvent.layout.height)}
          style={{ position: 'absolute', left: 0, right: 0, opacity }}
        >
          {children}
        </Animated.View>
      )}
    </Animated.View>
  );
}

function TimeCheck({ checked, onToggle }: { checked: boolean; onToggle: () => void }) {
  const progress = useRef(new Animated.Value(checked ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(progress, { toValue: checked ? 1 : 0, duration: 300, useNativeDriver: true }).start();
  }, [checked, progress]);

  return (
    <Pressable accessibilityRole="checkbox" accessibilityLabel="Add time" accessibilityState={{ checked }} onPress={onToggle} style={styles.timeToggle}>
      <View style={styles.timeCheck}>
        <Svg width={21} height={21} viewBox="0 0 22 22" fill="none">
          <Circle cx="11" cy="11" r="9" stroke="#BDBCB7" strokeWidth="1.35" />
        </Svg>
        <Animated.View pointerEvents="none" style={[styles.timeCheckOverlay, { opacity: progress, transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.65, 1] }) }] }]}>
          <Svg width={21} height={21} viewBox="0 0 22 22" fill="none">
            <Circle cx="11" cy="11" r="9" fill={ink} stroke={ink} strokeWidth="1.5" />
            <Path d="m6.8 11.2 2.8 2.7 5.7-5.9" stroke="#FFFFFF" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </Animated.View>
      </View>
      <Text style={styles.timeLabel}>Add time</Text>
    </Pressable>
  );
}

function TimeWheel({ value, count, label, onChange }: { value: number; count: number; label: string; onChange: (value: number) => void }) {
  const sound = useSound();
  const interacted = useRef(false);
  const lastValue = useRef(value);
  const initialIndex = useRef(count * 50 + value).current;
  const offset = useRef(new Animated.Value(initialIndex * 36)).current;
  const list = useRef<FlatList<number>>(null);
  const values = useMemo(() => Array.from({ length: count * 101 }, (_, index) => index), [count]);
  return (
    <Animated.FlatList
      ref={list}
      accessibilityLabel={label}
      data={values}
      keyExtractor={item => String(item)}
      style={styles.timeWheel}
      contentContainerStyle={styles.timeWheelContent}
      showsVerticalScrollIndicator={false}
      snapToInterval={36}
      decelerationRate="fast"
      nestedScrollEnabled
      getItemLayout={(_, index) => ({ length: 36, offset: 36 * index, index })}
      onScrollBeginDrag={() => { interacted.current = true; }}
      initialScrollIndex={initialIndex}
      scrollEventThrottle={16}
      onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: offset } } }], {
        useNativeDriver: true,
        listener: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
          const index = Math.round(event.nativeEvent.contentOffset.y / 36);
          const next = ((index % count) + count) % count;
          if (next === lastValue.current) return;
          lastValue.current = next;
          if (interacted.current) sound('tick');
          onChange(next);
        },
      })}
      onMomentumScrollEnd={event => {
        const index = Math.round(event.nativeEvent.contentOffset.y / 36);
        if (index < count * 10 || index > count * 90) {
          const current = ((index % count) + count) % count;
          list.current?.scrollToOffset({ offset: (count * 50 + current) * 36, animated: false });
        }
      }}
      renderItem={({ item }) => {
        const inputRange = [(item - 1) * 36, item * 36, (item + 1) * 36];
        return (
          <Animated.View style={[styles.timeWheelItem, {
            opacity: offset.interpolate({ inputRange, outputRange: [0.35, 1, 0.35], extrapolate: 'clamp' }),
            transform: [{ scale: offset.interpolate({ inputRange, outputRange: [0.82, 1, 0.82], extrapolate: 'clamp' }) }],
          }]}>
            <Text style={styles.timeValue}>{String(item % count).padStart(2, '0')}</Text>
          </Animated.View>
        );
      }}
    />
  );
}

function AddTaskButton({ onPress, label }: { onPress: () => void; label: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={styles.addTaskButton}
    >
      <Svg width={34} height={34} viewBox="0 0 30 30" fill="none">
        <Path d="M15 6.5v17M6.5 15h17" stroke="#FFFFFF" strokeWidth="2.15" strokeLinecap="round" />
      </Svg>
    </Pressable>
  );
}

function TaskMenu({ onPress }: { onPress: (button: ComponentRef<typeof Pressable>) => void }) {
  const button = useRef<ComponentRef<typeof Pressable>>(null);
  return (
    <Pressable ref={button} accessibilityRole="button" accessibilityLabel="Task options" onPress={() => button.current && onPress(button.current)} style={styles.taskMore}>
      <Svg width={20} height={20} viewBox="0 0 20 20" fill="none">
        <Circle cx="10" cy="4.5" r="1.15" fill="#888782" />
        <Circle cx="10" cy="10" r="1.15" fill="#888782" />
        <Circle cx="10" cy="15.5" r="1.15" fill="#888782" />
      </Svg>
    </Pressable>
  );
}

type Drag = { id: string; startY: number; y: number; startScroll: number };
type RowHeights = Record<string, number>;

function previewOrder(order: string[], heights: RowHeights, drag: Drag | null, scroll: number) {
  'worklet';
  if (!drag) return order;
  const from = order.indexOf(drag.id);
  const delta = drag.y - drag.startY + scroll - drag.startScroll;
  const step = delta > 0 ? 1 : -1;
  let remaining = Math.abs(delta);
  let to = from;
  while (to + step >= 0 && to + step < order.length) {
    const height = heights[order[to + step]];
    if (!height || remaining < height / 2) break;
    remaining -= height;
    to += step;
  }
  if (from === to) return order;
  const next = order.slice();
  next.splice(from, 1);
  next.splice(to, 0, drag.id);
  return next;
}

function useTaskDrag(ids: string[], scroll: SharedValue<number>) {
  const order = useSharedValue(ids);
  const heights = useSharedValue<RowHeights>({});
  const drag = useSharedValue<Drag | null>(null);
  const preview = useDerivedValue(() => previewOrder(order.value, heights.value, drag.value, scroll.value));
  const positions = useDerivedValue(() => {
    const tops: Record<string, number> = {};
    let top = 0;
    for (const id of preview.value) {
      tops[id] = top;
      top += heights.value[id] ?? 59;
    }
    return tops;
  });
  return { order, heights, drag, scroll, positions };
}

type DragState = ReturnType<typeof useTaskDrag>;

function TaskRows({ tasks, scroll, children, scrollRef, viewport, maxScroll }: {
  tasks: Task[];
  scrollRef: AnimatedRef<AnimatedView.ScrollView>;
  viewport: AnimatedRef<View>;
  maxScroll: SharedValue<number>;
  scroll: SharedValue<number>;
  children: (task: Task, state: DragState) => ReactNode;
}) {
  // Keep native rows mounted in a stable order. Only their visual positions change on drop.
  const [ids] = useState(() => tasks.map(task => task.id));
  const state = useTaskDrag(ids, scroll);
  const { drag } = state;
  useFrameCallback(frame => {
    const current = drag.value;
    if (!current) return;
    const bounds = measure(viewport);
    if (!bounds) return;
    const y = current.y - bounds.pageY;
    const speed = Math.max(-1, Math.min(1, (y - Math.max(52, Math.min(bounds.height - 52, y))) / 52));
    if (!speed) return;
    const next = Math.min(maxScroll.value, Math.max(0, scroll.value + speed * Math.min(32, frame.timeSincePreviousFrame ?? 16) * 0.45));
    if (next !== scroll.value) scrollTo(scrollRef, 0, next, false);
  });
  const byId = new Map(tasks.map(task => [task.id, task]));
  return <View>{ids.map(id => children(byId.get(id)!, state))}</View>;
}

function DraggableTaskRow({ taskId, state, card, viewport, onDragStart, onFinish, children }: {
  taskId: string;
  state: DragState;
  card: AnimatedRef<View>;
  viewport: AnimatedRef<View>;
  onDragStart: () => void;
  onFinish: (ids: string[] | null) => void;
  children: (gesture: ReturnType<typeof Gesture.Pan>) => ReactNode;
}) {
  const { order, heights, drag, scroll, positions } = state;
  const baseY = useSharedValue(-1);
  const origin = useSharedValue(0);
  const gesture = useMemo(() => Gesture.Pan()
    .activateAfterLongPress(330)
    .maxPointers(1)
    .onStart(event => {
      if (drag.value) return;
      origin.value = positions.value[taskId];
      drag.value = { id: taskId, startY: event.absoluteY, y: event.absoluteY, startScroll: scroll.value };
      runOnJS(onDragStart)();
    })
    .onUpdate(event => {
      const current = drag.value;
      if (current?.id === taskId) drag.value = { ...current, y: event.absoluteY };
    })
    .onFinalize((event, success) => {
      const current = drag.value;
      if (current?.id !== taskId) return;
      const box = measure(card);
      const window = measure(viewport);
      const x = event.absoluteX;
      const y = event.absoluteY;
      const valid = success && box && window && x >= box.pageX && x <= box.pageX + box.width
        && y >= Math.max(box.pageY, window.pageY)
        && y <= Math.min(box.pageY + box.height, window.pageY + window.height);
      if (valid) {
        order.value = previewOrder(order.value, heights.value, { ...current, y }, scroll.value);
      }
      drag.value = null;
      runOnJS(onFinish)(valid ? order.value : null);
    }), [card, viewport, drag, heights, onDragStart, onFinish, order, origin, positions, scroll, taskId]);

  const animatedStyle = useAnimatedStyle(() => {
    const current = drag.value;
    const held = current?.id === taskId;
    const destination = baseY.value < 0 ? 0 : positions.value[taskId] - baseY.value;
    const translateY = held
      ? origin.value - baseY.value + current.y - current.startY + scroll.value - current.startScroll
      : current ? withTiming(destination, { duration: 115 }) : destination;
    return {
      transform: [{ translateY }, { scale: held ? 1.015 : 1 }],
      zIndex: held ? 30 : 0,
      elevation: held ? 6 : 0,
      backgroundColor: held ? '#FFFFFF' : 'transparent',
      shadowOpacity: held ? 0.12 : 0,
    };
  });

  return (
    <AnimatedView.View collapsable={false} style={[styles.taskEntry, animatedStyle]}
      onLayout={({ nativeEvent: { layout } }) => {
        baseY.value = layout.y;
        heights.modify(values => {
          'worklet';
          values[taskId] = layout.height;
          return values;
        });
      }}>
      {children(gesture)}
    </AnimatedView.View>
  );
}

const dayPitch = 46;
const wheelPadding = 2 * dayPitch;

const WheelDay = memo(function WheelDay({ day, selected, offset, onPick }: {
  day: number; selected: boolean; offset: Animated.Value; onPick: (day: number) => void;
}) {
  const date = addDays(minimumTaskDate, day);
  const center = day * dayPitch;
  const focus = offset.interpolate({
    inputRange: [center - dayPitch, center, center + dayPitch],
    outputRange: [0, 1, 0], extrapolate: 'clamp',
  });
  const tilt = offset.interpolate({
    inputRange: [center - 2 * dayPitch, center, center + 2 * dayPitch],
    outputRange: ['-32deg', '0deg', '32deg'], extrapolate: 'clamp',
  });
  const scale = offset.interpolate({
    inputRange: [-2, -1, 0, 1, 2].map(distance => center + distance * dayPitch),
    outputRange: [0.9, 1.06, 1.16, 1.06, 0.9], extrapolate: 'clamp',
  });
  const color = offset.interpolate({
    inputRange: [center - dayPitch * 0.65, center, center + dayPitch * 0.65],
    outputRange: ['#777671', '#FFFFFF', '#777671'], extrapolate: 'clamp',
  });
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={date.toDateString()}
      accessibilityState={{ selected: selected }} onPress={() => onPick(day)}
      style={[styles.dateButton, { width: dayPitch }]}>
      <Animated.View pointerEvents="none" style={[styles.dateSelectionPill, {
        left: (dayPitch - 38) / 2,
        opacity: focus,
        transform: [{ scale: focus.interpolate({ inputRange: [0, 1], outputRange: [0.72, 1] }) }],
      }]} />
      <Animated.Text style={[styles.dateText, { color, transform: [{ perspective: 300 }, { rotateY: tilt }, { scale }] }]}>
        {String(date.getDate()).padStart(2, '0')}
      </Animated.Text>
    </Pressable>
  );
});

function DateSelector({ selectedDate, onSelect }: { selectedDate: Date; onSelect: (date: Date) => void }) {
  const sound = useSound();
  const interacted = useRef(false);
  const initialDay = useRef(Math.round((Date.UTC(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate())
    - Date.UTC(minimumTaskDate.getFullYear(), minimumTaskDate.getMonth(), minimumTaskDate.getDate())) / 86400000)).current;
  const wheel = useRef<FlatList<number>>(null);
  const offset = useRef(new Animated.Value(initialDay * dayPitch)).current;
  const activeDay = useRef(initialDay);
  const [dayCount, setDayCount] = useState(initialDay + 366);
  const days = useMemo(() => Array.from({ length: dayCount }, (_, i) => i), [dayCount]);
  const followScroll = useMemo(() => Animated.event([{ nativeEvent: { contentOffset: { x: offset } } }], {
    useNativeDriver: true,
    listener: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const day = Math.max(0, Math.round(event.nativeEvent.contentOffset.x / dayPitch));
      if (day !== activeDay.current) {
        activeDay.current = day;
        if (interacted.current) sound('tick');
        onSelect(addDays(minimumTaskDate, day));
      }
    },
  }), [offset, onSelect, sound]);

  const goTo = useCallback((day: number) => {
    interacted.current = true;
    wheel.current?.scrollToOffset({ offset: Math.max(0, day) * dayPitch, animated: true });
  }, []);
  const arrow = (direction: number) => (
    <Pressable accessibilityRole="button" accessibilityLabel={direction < 0 ? 'Previous day' : 'Next day'}
      disabled={direction < 0 && activeDay.current === 0}
      style={[styles.dateArrow, direction < 0 && activeDay.current === 0 && styles.dateArrowDisabled]}
      onPress={() => goTo(activeDay.current + direction)}>
      <Svg width={18} height={18} viewBox="0 0 20 20" fill="none">
        <Path d={direction < 0 ? 'm12.5 4.5-5.5 5.5 5.5 5.5' : 'm7.5 4.5 5.5 5.5-5.5 5.5'}
          stroke={ink} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </Pressable>
  );

  return (
    <View style={styles.dateSelector}>
      {arrow(-1)}
      <View style={{ width: dayPitch * 5, height: 38 }}>
        <Animated.FlatList
          ref={wheel} horizontal data={days} showsHorizontalScrollIndicator={false}
          initialScrollIndex={initialDay || undefined}
          getItemLayout={(_, index) => ({ index, length: dayPitch, offset: index * dayPitch })}
          keyExtractor={(day) => String(day)}
          contentContainerStyle={{ paddingHorizontal: wheelPadding }}
          snapToInterval={dayPitch} decelerationRate="fast" bounces={false}
          scrollEventThrottle={16}
          onEndReachedThreshold={3} onEndReached={() => setDayCount(count => count + 366)}
          onScrollBeginDrag={() => { interacted.current = true; }}
          onScroll={followScroll}
          renderItem={({ item: day }) => {
            return <WheelDay day={day} selected={day === activeDay.current} offset={offset} onPick={goTo} />;
          }}
        />
      </View>
      {arrow(1)}
    </View>
  );
}

function DurationSlider({ kind, value, onChange }: { kind: 'sleep' | 'screenTime' | 'studying'; value: number | undefined; onChange: (value: number | null) => void }) {
  const isScreenTime = kind !== 'sleep';
  const isStudying = kind === 'studying';
  const maximum = isScreenTime ? 24 : 16;
  const step = isScreenTime ? 0.5 : 1;
  const color = isStudying ? '#7284B5' : isScreenTime ? '#E0524D' : '#8175A9';
  const formatValue = (hours: number) => isScreenTime ? durationLabel(hours) : sleepLabel(hours);
  const [width, setWidth] = useState(0);
  const [preview, setPreview] = useState<number | undefined>(value !== undefined && value <= maximum ? value : undefined);
  useEffect(() => {
    setPreview(value !== undefined && value <= maximum ? value : undefined);
  }, [value, maximum]);
  const valueAt = (x: number) => {
    const position = Math.max(0, Math.min(1, x / Math.max(width, 1)));
    const hours = isScreenTime ? (position <= 0.5 ? position * 12 : 6 + (position - 0.5) * 36) : position * 16;
    return Math.round(hours / step) * step;
  };
  const showValue = (next: number | undefined) => {
    setPreview(next);
  };
  const pan = Gesture.Pan().runOnJS(true).activeOffsetX([-3, 3])
    .onUpdate(event => showValue(valueAt(event.x)))
    .onEnd((event, success) => {
      if (success) onChange(valueAt(event.x));
      else showValue(value !== undefined && value <= maximum ? value : undefined);
    });
  const tap = Gesture.Tap().runOnJS(true).onEnd((event, success) => {
    if (success) {
      const next = valueAt(event.x);
      showValue(next);
      onChange(next);
    }
  });
  const current = preview;
  const position = current === undefined ? 0 : isScreenTime
    ? (current <= 6 ? current / 12 : 0.5 + (current - 6) / 36)
    : current / 16;
  return (
    <View style={styles.sleepSliderContainer}>
      <View style={styles.sleepSliderHeader}>
        <Text style={styles.sleepSliderValue}>{current === undefined ? (value === undefined ? 'Select hours' : formatValue(value)) : formatValue(current)}</Text>
        {value !== undefined && <Pressable accessibilityRole="button" accessibilityLabel={`Clear ${isStudying ? 'studying' : isScreenTime ? 'screen time' : 'sleep'} entry`} onPress={() => { setPreview(undefined); onChange(null); }}><Text style={[styles.sleepClear, { color }]}>Clear</Text></Pressable>}
      </View>
      <GestureDetector gesture={Gesture.Exclusive(pan, tap)}>
        <View
          accessibilityRole="adjustable"
          accessibilityLabel={isStudying ? 'Study time' : isScreenTime ? 'Screen time' : 'Hours slept'}
          accessibilityValue={{ min: 0, max: maximum, now: current, text: current === undefined ? 'Not set' : formatValue(current) }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={event => {
            const change = event.nativeEvent.actionName === 'increment' ? step : -step;
            const next = Math.max(0, Math.min(maximum, (current ?? (isScreenTime ? 6 : 8)) + change));
            showValue(next);
            onChange(next);
          }}
          onLayout={event => setWidth(event.nativeEvent.layout.width)}
          style={styles.sleepSliderTouch}
        >
          <View pointerEvents="none" style={styles.sleepTrack}>
            {current !== undefined && <View style={[styles.sleepTrackFill, { width: `${position * 100}%`, backgroundColor: color }]} />}
          </View>
          {current !== undefined && <View pointerEvents="none" style={[styles.sleepThumb, { left: `${position * 100}%`, backgroundColor: color }]} />}
        </View>
      </GestureDetector>
      <View style={styles.sleepSliderEnds}><Text style={styles.sleepSliderEnd}>0 h</Text><Text style={styles.sleepSliderEnd}>{isScreenTime ? '6 h' : '8 h'}</Text><Text style={styles.sleepSliderEnd}>{maximum} h</Text></View>
    </View>
  );
}

function WaterSlider({ value, goal, onChange }: { value: number; goal: number; onChange: (value: number) => void }) {
  const [width, setWidth] = useState(0);
  const [preview, setPreview] = useState(value);
  const max = goal * 3;
  const fromPosition = (x: number) => {
    const position = Math.max(0, Math.min(1, x / Math.max(width, 1)));
    const amount = position <= 0.5 ? position * 2 * goal : goal + (position - 0.5) * 4 * goal;
    return Math.min(max, Math.max(0, Math.round(amount / 50) * 50));
  };
  const pan = Gesture.Pan().runOnJS(true).activeOffsetX([-3, 3]).onUpdate(e => setPreview(fromPosition(e.x))).onEnd((e, success) => { if (success) onChange(fromPosition(e.x)); else setPreview(value); });
  const tap = Gesture.Tap().runOnJS(true).onEnd((e, success) => { if (success) { const next = fromPosition(e.x); setPreview(next); onChange(next); } });
  const position = preview <= goal ? preview / goal / 2 : 0.5 + (preview - goal) / (4 * goal);
  return <View style={styles.sleepSliderContainer}>
    <View style={styles.sleepSliderHeader}><Text style={styles.sleepSliderValue}>{Math.round(preview)} ml</Text></View>
    <GestureDetector gesture={Gesture.Exclusive(pan, tap)}><View style={styles.sleepSliderTouch} onLayout={e => setWidth(e.nativeEvent.layout.width)} accessibilityRole="adjustable" accessibilityLabel="Water intake" accessibilityValue={{ min: 0, max, now: preview, text: `${Math.round(preview)} ml` }} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={e => { const next = Math.max(0, Math.min(max, Math.round((preview + (e.nativeEvent.actionName === 'increment' ? 50 : -50)) / 50) * 50)); setPreview(next); onChange(next); }}>
      <View pointerEvents="none" style={styles.sleepTrack}><View style={[styles.sleepTrackFill, { width: `${Math.min(1, position) * 100}%`, backgroundColor: '#5796CD' }]} /></View>
      <View pointerEvents="none" style={[styles.sleepThumb, { left: `${Math.min(1, position) * 100}%`, backgroundColor: '#5796CD' }]} />
    </View></GestureDetector>
    <View style={styles.sleepSliderEnds}><Text style={styles.sleepSliderEnd}>0 ml</Text><Text style={styles.sleepSliderEnd}>{Math.round(goal)} ml</Text><Text style={styles.sleepSliderEnd}>{Math.round(max)} ml</Text></View>
  </View>;
}

function WellbeingCard({
  kind,
  entries,
  onChange,
  today,
  section,
  waterGoal,
  waterUnit,
  openWater,
}: {
  kind: CategoryKind;
  entries: WellbeingEntry;
  onChange?: (date: string, value: number | null) => void;
  today: Date;
  section: 'wellbeing' | 'tracker';
  waterGoal: number;
  waterUnit: 'ml' | 'oz';
  openWater: () => void;
}) {
  const sound = useSound();
  const [selectedDay, setSelectedDay] = useState(() => new Date(today));
  const [editingDay, setEditingDay] = useState(false);
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const todayKey = getDateKey(today);
  const selectedKey = section === 'tracker' ? todayKey : getDateKey(selectedDay);
  const entry = entries[selectedKey];
  const todayEntry = entries[todayKey];
  const canEdit = section === 'tracker' || (section === 'wellbeing' && editingDay);
  const accentEntry = canEdit ? entry : todayEntry;
  const extra = kind === 'mood' || kind === 'workout' || kind === 'water' ? undefined : extraCategories[kind];
  const title = kind === 'mood' ? 'Mood' : kind === 'workout' ? 'Workout' : kind === 'water' ? 'Water' : extra!.title;
  const accent = kind === 'mood' ? (accentEntry === undefined ? '#5987AC' : moodOptions[accentEntry].color) : kind === 'sleep' && accentEntry !== undefined ? sleepColor(accentEntry) : kind === 'workout' ? '#D78345' : kind === 'water' ? '#5796CD' : extra!.color;
  const goToDay = (date: Date) => {
    if (date < minimumTaskDate || getDateKey(date) > todayKey) return;
    sound('tick');
    if (editingDay && getDateKey(date) === getDateKey(selectedDay)) {
      setEditingDay(false);
      return;
    }
    setSelectedDay(date);
    setMonth(new Date(date.getFullYear(), date.getMonth(), 1));
    setEditingDay(true);
  };
  const selectEntry = (value: number | null) => {
    onChange?.(selectedKey, value);
    if (section === 'wellbeing') {
      setEditingDay(false);
    }
  };

  return (
    <Pressable style={styles.wellbeingCard} disabled={section !== 'tracker' || kind !== 'water'} onPress={openWater} accessibilityRole={section === 'tracker' && kind === 'water' ? 'button' : undefined}>
      <View style={styles.wellbeingCardHeader}>
        <View style={styles.wellbeingTitleRow}>
          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
            <Path d={categoryIcons[kind]} stroke={kind === 'sleep' ? extraCategories.sleep.color : accent} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
          <Text style={styles.wellbeingCardTitle}>{title}</Text>
        </View>
      </View>
      <ExpandableSection open={canEdit && (kind !== 'water' || section === 'wellbeing')}>
      {section === 'wellbeing' && (
        <Text style={styles.wellbeingEditingDate}>
          {selectedDay.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
        </Text>
      )}
      {kind === 'mood' && (
        <>
          <Text style={styles.wellbeingPrompt}>{selectedKey === todayKey ? 'How are you feeling today?' : 'How did you feel?'}</Text>
          <View style={styles.moodChoices}>
            {moodOptions.map((option, index) => {
              const selected = entry === index;
              return (
                <Pressable key={option.label} accessibilityRole="radio" accessibilityLabel={option.label} accessibilityState={{ selected }} onPress={() => selectEntry(selected ? null : index)} style={styles.moodChoice}>
                  <View style={[styles.moodFace, { borderColor: option.color, backgroundColor: selected ? option.color : 'transparent' }]}>
                    <Svg width={28} height={28} viewBox="0 0 24 24" fill="none" style={styles.moodFaceDrawing}>
                      <Path d={option.eyes} stroke={selected ? '#FFFFFF' : option.color} strokeWidth="1.6" strokeLinecap="round" />
                      <Path d={option.mouth} stroke={selected ? '#FFFFFF' : option.color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    </Svg>
                  </View>
                  <Text numberOfLines={1} style={[styles.moodLabel, selected && { color: option.color }]}>{option.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </>
      )}
      {kind === 'workout' && (
        <>
          <Text style={styles.wellbeingPrompt}>{selectedKey === todayKey ? 'Did you work out today?' : 'Did you work out?'}</Text>
          <View style={styles.workoutChoices}>
            {([{ label: 'Yes', value: 1 }, { label: 'No', value: 2 }, { label: 'Rest day', value: 0 }] as const).map(option => (
              <Pressable key={option.label} accessibilityRole="radio" accessibilityLabel={option.label} accessibilityState={{ selected: entry === option.value }} onPress={() => selectEntry(entry === option.value ? null : option.value)} style={styles.workoutChoice}>
                <View style={[styles.workoutIcon, entry === option.value && styles.workoutChoiceSelected]}>
                  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
                    <Path
                      d={option.value === 1 ? 'M5 12.2l4.5 4.5L19 7' : option.value === 2 ? 'M7 7l10 10M17 7 7 17' : 'M14 3.5A8.6 8.6 0 1 0 20.5 15 7.5 7.5 0 0 1 14 3.5Z'}
                      stroke={entry === option.value ? '#FFFFFF' : '#D78345'}
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </Svg>
                </View>
                <Text style={[styles.workoutChoiceText, entry === option.value && styles.workoutChoiceTextSelected]}>{option.label}</Text>
              </Pressable>
            ))}
          </View>
        </>
      )}
      {kind === 'water' && section === 'wellbeing' && <WaterSlider key={selectedKey} value={entry ?? 0} goal={waterGoal} onChange={value => onChange?.(selectedKey, value)} />}
      {(kind === 'sleep' || kind === 'screenTime' || kind === 'studying') && (
        <>
          <Text style={styles.wellbeingPrompt}>{kind === 'sleep' ? 'How many hours did you sleep?' : extraCategories[kind].prompt}</Text>
          <DurationSlider key={selectedKey} kind={kind} value={entry} onChange={selectEntry} />
        </>
      )}
      {extra && kind !== 'sleep' && kind !== 'screenTime' && kind !== 'studying' && (
        <>
          <Text style={styles.wellbeingPrompt}>{extra.prompt}</Text>
          <View style={styles.workoutChoices}>
            {extra.options.map((option, index) => {
              const selected = entry === index;
              return (
                <Pressable key={option.label} accessibilityRole="radio" accessibilityLabel={option.label} accessibilityState={{ selected }} onPress={() => selectEntry(selected ? null : index)} style={styles.workoutChoice}>
                  <View style={[styles.workoutIcon, { borderColor: extra.color }, selected && { backgroundColor: extra.color }]}>
                    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
                      <Path d={option.icon} stroke={selected ? '#FFFFFF' : extra.color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                      {option.negated && <Path d="M4 20 20 4" stroke={selected ? '#FFFFFF' : extra.color} strokeWidth="2" strokeLinecap="round" />}
                    </Svg>
                  </View>
                  <Text style={[styles.workoutChoiceText, selected && { color: extra.color }]}>{option.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </>
      )}
      </ExpandableSection>
      <ExpandableSection open={!canEdit && kind !== 'water'}>
        {kind === 'mood' && (
          <Text style={styles.wellbeingPrompt}>{todayEntry === undefined ? 'No mood recorded today' : `Today: ${moodOptions[todayEntry].label}`}</Text>
        )}
        {kind === 'workout' && (
          <Text style={styles.wellbeingPrompt}>{todayEntry === undefined ? 'No workout recorded today' : `Today: ${todayEntry === 1 ? 'Yes' : todayEntry === 2 ? 'No' : 'Rest day'}`}</Text>
        )}
        {extra && (
          <Text style={styles.wellbeingPrompt}>{todayEntry === undefined ? `No ${extra.title.toLowerCase()} entry today` : `Today: ${kind === 'sleep' ? sleepLabel(todayEntry) : (kind === 'screenTime' || kind === 'studying') ? durationLabel(todayEntry) : extra.options[todayEntry]?.label ?? 'Recorded'}`}</Text>
        )}
      </ExpandableSection>
      {kind === 'water' && <Text style={styles.wellbeingPrompt}>Today: {Number(((todayEntry ?? 0) / (waterUnit === 'oz' ? 29.5735295625 : 1)).toFixed(waterUnit === 'oz' ? 2 : 0))} {waterUnit}</Text>}
      {section === 'wellbeing' && (
        <View style={styles.wellbeingHistory}>
          <View style={styles.wellbeingHistoryHeader}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Previous month for ${title}`} disabled={month.getFullYear() === 2027 && month.getMonth() === 0} onPress={() => { sound('tick'); setMonth(date => new Date(date.getFullYear(), date.getMonth() - 1, 1)); }} hitSlop={8}><Chevron left disabled={month.getFullYear() === 2027 && month.getMonth() === 0} color={'#777671'} /></Pressable>
            <Text style={styles.wellbeingMonth}>{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={`Next month for ${title}`} disabled={month.getFullYear() === today.getFullYear() && month.getMonth() === today.getMonth()} onPress={() => { sound('tick'); setMonth(date => new Date(date.getFullYear(), date.getMonth() + 1, 1)); }} hitSlop={8}><Chevron disabled={month.getFullYear() === today.getFullYear() && month.getMonth() === today.getMonth()} color={'#777671'} /></Pressable>
          </View>
          <View style={styles.calendarGrid}>
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => <Text key={index} style={styles.wellbeingWeekday}>{day}</Text>)}
            {Array.from({ length: month.getDay() }, (_, index) => <View key={`blank-${index}`} style={styles.wellbeingCalendarCell} />)}
            {Array.from({ length: new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate() }, (_, index) => {
              const date = new Date(month.getFullYear(), month.getMonth(), index + 1);
              const key = getDateKey(date);
              const value = entries[key];
              const future = key > todayKey;
              const recorded = value !== undefined;
              const waterProgress = Math.max(0, Math.min(1, (value ?? 0) / waterGoal));
              const waterColor = `rgb(${Math.round(221 - 142 * waterProgress)}, ${Math.round(239 - 89 * waterProgress)}, ${Math.round(250 - 45 * waterProgress)})`;
              const color = kind === 'water' ? waterColor : kind === 'mood' && value !== undefined ? moodOptions[value].color : kind === 'sleep' && value !== undefined ? sleepColor(value) : kind === 'screenTime' && value !== undefined ? screenTimeColor(value) : kind === 'workout' && value === 2 ? '#B56560' : kind === 'workout' && value === 0 ? '#8E8D88' : accent;
              const selected = editingDay && key === selectedKey;
              return (
                <Pressable key={key} accessibilityRole="button" accessibilityLabel={key} accessibilityHint={selected ? 'Close entry' : 'Edit entry'} accessibilityState={{ selected, disabled: future }} disabled={future} onPress={() => goToDay(date)} style={styles.wellbeingCalendarCell}>
                  <View style={styles.wellbeingCalendarDay}>
                    {(selected || recorded) && (
                      <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width={29} height={29} viewBox="0 0 29 29">
                        <Circle cx="14.5" cy="14.5" r="14.5" fill={recorded ? color : '#F0F0ED'} />
                      </Svg>
                    )}
                    <Text style={[styles.wellbeingCalendarText, future && styles.wellbeingFuture, recorded && styles.wellbeingRecordedText, kind === 'water' && waterProgress < 0.55 && styles.sleepLightCalendarText, kind === 'sleep' && value !== undefined && value <= 16 && Math.abs(value - 8) >= 4 && styles.sleepLightCalendarText, kind === 'screenTime' && value !== undefined && value < 18 && styles.screenTimeLightCalendarText]}>{index + 1}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}
    </Pressable>
  );
}

function BottomNavigation({
  activeTab,
  onSelect,
  onAddTask,
}: {
  activeTab: TabName;
  onSelect: (tab: TabName) => void;
  onAddTask: () => void;
}) {
  const items: { name: TabName; label: string }[] = [
    { name: 'home', label: 'Home' },
    { name: 'plan', label: 'Wellbeing' },
    { name: 'track', label: 'Water' },
    { name: 'progress', label: 'Personal' },
  ];
  const sliderPosition = useRef(new Animated.Value(0)).current;
  const tabCenters = useRef<Partial<Record<TabName, number>>>({});

  useEffect(() => {
    const target = tabCenters.current[activeTab];
    if (target === undefined) return;
    Animated.timing(sliderPosition, {
      toValue: target,
      duration: 380,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [activeTab, sliderPosition]);

  const renderItem = (item: { name: TabName; label: string }) => (
    <Pressable
      key={item.name}
      accessibilityRole="tab"
      accessibilityLabel={item.label}
      accessibilityState={{ selected: activeTab === item.name }}
      onPress={() => onSelect(item.name)}
      onLayout={({ nativeEvent: { layout } }) => {
        tabCenters.current[item.name] = layout.x + layout.width / 2 - 11;
        if (item.name === activeTab) {
          sliderPosition.setValue(tabCenters.current[item.name] ?? 0);
        }
      }}
      style={styles.navItem}
    >
      <AppIcon name={item.name} active={activeTab === item.name} size={29} />
    </Pressable>
  );

  return (
    <View style={styles.bottomNav}>
      {items.slice(0, 2).map(renderItem)}
      <View style={styles.addTaskSlot}>
        <AddTaskButton onPress={onAddTask} label={activeTab === 'track' ? 'Add drink' : activeTab === 'progress' ? 'Add event' : 'Add task'} />
      </View>
      {items.slice(2).map(renderItem)}
      <Animated.View
        pointerEvents="none"
        style={[styles.navSlider, { transform: [{ translateX: sliderPosition }] }]}
      />
    </View>
  );
}

export default function App() {
  const [generation, reset] = useState(0);
  return <ReVital key={generation} cleared={generation > 0} onClear={() => reset(n => n + 1)} />;
}

function ReVital({ cleared, onClear }: { cleared: boolean; onClear: () => void }) {
  const [busy, setBusy] = useState<'export' | 'clear' | null>(null);
  const { enabled, toggle, play: sound } = useAppSounds();
  const [activeTab, setActiveTab] = useState<TabName>('home');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsPage, setSettingsPage] = useState<'main' | 'wellbeing'>('main');
  const [homeSection, setHomeSection] = useState<'daily' | 'deadlines'>('daily');
  const [wellbeingSection, setWellbeingSection] = useState<'wellbeing' | 'tracker'>('wellbeing');
  const [tasks, setTasks] = useState<Task[]>(cleared ? [] : starterTasks);
  const [moodEntries, setMoodEntries] = useState<WellbeingEntry>({});
  const [workoutEntries, setWorkoutEntries] = useState<WellbeingEntry>({});
  const [extraEntries, setExtraEntries] = useState<Record<ExtraKind, WellbeingEntry>>({ sleep: {}, medication: {}, period: {}, sex: {}, screenTime: {}, studying: {} });
  const water = useWater();
  const [pickingDrink, setPickingDrink] = useState(false);
  const [addingPersonalEvent, setAddingPersonalEvent] = useState(false);
  const waterEntries = water.totals;
  const [enabledCategories, setEnabledCategories] = useState<CategoryKind[]>(defaultCategories);
  const [wellbeingStorage, setWellbeingStorage] = useState<'loading' | 'ready' | 'error'>('loading');
  const [wellbeingSaveError, setWellbeingSaveError] = useState(false);
  const [wellbeingToday, setWellbeingToday] = useState(getWellbeingToday);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function refreshDay() {
      clearTimeout(timer);
      const now = new Date();
      const midnight = addDays(now, 1);
      midnight.setHours(0, 0, 0, 0);
      setWellbeingToday(getWellbeingToday());
      timer = setTimeout(refreshDay, midnight.getTime() - now.getTime() + 100);
    }
    refreshDay();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') refreshDay();
    });
    return () => { subscription.remove(); clearTimeout(timer); };
  }, []);
  const taskScrollRef = useAnimatedRef<AnimatedView.ScrollView>();
  const viewport = useAnimatedRef<View>();
  const taskListRef = useAnimatedRef<View>();
  const scrollPosition = useSharedValue(0);
  const contentHeight = useSharedValue(0);
  const viewportHeight = useSharedValue(0);
  const maxScroll = useDerivedValue(() => Math.max(0, contentHeight.value - viewportHeight.value));
  const trackScroll = useAnimatedScrollHandler(event => {
    scrollPosition.value = event.contentOffset.y;
  });
  const [selectedDate, setSelectedDate] = useState(getWellbeingToday);
  const [taskModalMode, setTaskModalMode] = useState<'closed' | 'editor'>('closed');
  const screenRef = useRef<ComponentRef<typeof View>>(null);
  const [menu, setMenu] = useState<{ id: string; top: number; right: number } | null>(null);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editorKind, setEditorKind] = useState<'daily' | 'deadline'>('daily');
  const [taskEditorTitle, setTaskEditorTitle] = useState('');
  const [taskEditorDate, setTaskEditorDate] = useState<Date | null>(getWellbeingToday);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(getWellbeingToday);
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [hasTime, setHasTime] = useState(false);
  const [hour, setHour] = useState(9);
  const [minute, setMinute] = useState(0);
  const timeHasBeenSet = useRef(false);
  const selectedMenuTask = menu && tasks.find(task => task.id === menu.id);
  const visibleTasks = tasks.filter((task) => task.kind !== 'deadline' && task.date === getDateKey(selectedDate));
  const deadlines = tasks
    .filter(task => task.kind === 'deadline')
    .sort((a, b) => {
      const first = `${a.date}T${a.time ?? '23:59'}`;
      const second = `${b.date}T${b.time ?? '23:59'}`;
      return first < second ? -1 : first > second ? 1 : 0;
    });
  const taskCountLabel = `${visibleTasks.length} ${visibleTasks.length === 1 ? 'task' : 'tasks'}`;
  const [fontsLoaded] = useFonts({
    JosefinSans_300Light,
    JosefinSans_400Regular,
    JosefinSans_500Medium,
    JosefinSans_600SemiBold,
    JosefinSans_700Bold,
  });

  useEffect(() => {
    let active = true;
    readRecord(keys.wellbeing).then(raw => {
      if (!active) return;
      if (raw) {
        const saved = JSON.parse(raw) as { version?: number; mood?: WellbeingEntry; workout?: WellbeingEntry; extra?: Partial<Record<ExtraKind, WellbeingEntry>>; categories?: unknown };
        const oldMoodScale = [0, 1, 3, 5, 6];
        const mood = saved.mood ?? {};
        setMoodEntries((saved.version ?? 0) >= 2 ? mood : Object.fromEntries(
          Object.entries(mood).map(([date, value]) => [date, oldMoodScale[value] ?? 3]),
        ));
        setWorkoutEntries(saved.workout ?? {});
        setExtraEntries({
          sleep: (saved.version ?? 0) >= 3 ? saved.extra?.sleep ?? {} : Object.fromEntries(
            Object.entries(saved.extra?.sleep ?? {}).map(([date, value]) => [date, value + 17]),
          ),
          medication: saved.extra?.medication ?? {},
          period: saved.extra?.period ?? {},
          sex: saved.extra?.sex ?? {},
          screenTime: saved.extra?.screenTime ?? {},
          studying: saved.extra?.studying ?? {},
        });
        if (Array.isArray(saved.categories)) {
          const categories = saved.categories.filter((kind): kind is CategoryKind => allCategories.includes(kind));
          setEnabledCategories([...new Set(categories)]);
        }
      }
      setWellbeingStorage('ready');
    }).catch(() => {
      if (active) setWellbeingStorage('error');
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (wellbeingStorage !== 'ready') return;
    const value = JSON.stringify({ version: 3, mood: moodEntries, workout: workoutEntries, extra: extraEntries, categories: enabledCategories });
    saveRecord(keys.wellbeing, value)
      .then(() => setWellbeingSaveError(false))
      .catch(() => { setWellbeingSaveError(true); });
  }, [moodEntries, workoutEntries, extraEntries, enabledCategories, wellbeingStorage]);

  useEffect(() => {
    if (!settingsOpen) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (busy) return true;
      if (settingsPage === 'wellbeing') setSettingsPage('main');
      else setSettingsOpen(false);
      return true;
    });
    return () => subscription.remove();
  }, [settingsOpen, settingsPage, busy]);

  const exportData = async () => {
    if (busy || enabled === undefined) return;
    setBusy('export');
    try {
      const file = await exportRecords({
        tasks, soundEffects: enabled, water: water.data,
        wellbeing: { version: 3, mood: moodEntries, workout: workoutEntries, extra: extraEntries, categories: enabledCategories },
      });
      if (file) Alert.alert('Export complete', file + ' was saved in the folder you chose.');
    } catch {
      Alert.alert('Export failed', 'Check the folder permissions and available space, then try again.');
    } finally {
      setBusy(null);
    }
  };

  const confirmClear = () => Alert.alert(
    'Clear all user data?',
    'This deletes tasks, deadlines, tracker history, drinks, events and goals from ReVital and resets your preferences. Exported files stay on your device. This cannot be undone.',
    [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear all data', style: 'destructive', onPress: async () => {
        setBusy('clear');
        try {
          await clearRecords();
          onClear();
          Alert.alert('User data cleared', 'Your preferences have been reset.');
        } catch {
          setBusy(null);
          Alert.alert('Could not clear all data', 'Please try again.');
        }
      } },
    ],
  );

  const closeTaskModal = () => {
    setTaskModalMode('closed');
    setEditingTaskId(null);
    setTaskEditorTitle('');
    setTaskEditorDate(selectedDate);
  };

  const openNewTask = () => {
    setMenu(null);
    const kind = activeTab === 'home' && homeSection === 'deadlines' ? 'deadline' : 'daily';
    setEditorKind(kind);
    if (kind === 'daily') setHomeSection('daily');
    setEditingTaskId(null);
    setTaskEditorTitle('');
    setTaskEditorDate(kind === 'deadline' ? null : selectedDate);
    setCalendarMonth(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1));
    setCalendarOpen(false);
    setMonthPickerOpen(false);
    setHasTime(false);
    timeHasBeenSet.current = false;
    setHour((new Date().getHours() + 1) % 24);
    setMinute(0);
    setTaskModalMode('editor');
  };

  const openTaskMenu = (id: string, button: ComponentRef<typeof Pressable>) => {
    sound('tap');
    if (menu?.id === id) {
      setMenu(null);
      return;
    }
    button.measureInWindow((x, y, width, height) => {
      screenRef.current?.measureInWindow((left, top, screenWidth, screenHeight) => {
        const below = y - top + height;
        const menuHeight = 90;
        setMenu({
          id,
          top: below + menuHeight <= screenHeight ? below : Math.max(0, y - top - menuHeight),
          right: Math.max(0, screenWidth - (x - left + width)),
        });
      });
    });
  };

  const editSelectedTask = () => {
    if (!selectedMenuTask) return;
    sound('tap');
    setEditorKind(selectedMenuTask.kind === 'deadline' ? 'deadline' : 'daily');
    setEditingTaskId(selectedMenuTask.id);
    setTaskEditorTitle(selectedMenuTask.title);
    setTaskEditorDate(new Date(`${selectedMenuTask.date}T12:00:00`));
    const date = new Date(`${selectedMenuTask.date}T12:00:00`);
    setCalendarMonth(new Date(date.getFullYear(), date.getMonth(), 1));
    setCalendarOpen(false);
    setMonthPickerOpen(false);
    setHasTime(Boolean(selectedMenuTask.time));
    timeHasBeenSet.current = Boolean(selectedMenuTask.time);
    const [savedHour, savedMinute] = (selectedMenuTask.time ?? `${String((new Date().getHours() + 1) % 24).padStart(2, '0')}:00`).split(':').map(Number);
    setHour(savedHour);
    setMinute(savedMinute);
    setMenu(null);
    setTaskModalMode('editor');
  };

  const saveTask = () => {
    const title = taskEditorTitle.trim();
    if (!title || !taskEditorDate) return;
    sound('done');
    const time = hasTime ? `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}` : undefined;
    if (editingTaskId) {
      setTasks((currentTasks) => currentTasks.map((task) => task.id === editingTaskId ? { ...task, title, date: getDateKey(taskEditorDate), time } : task));
    } else {
      setTasks((currentTasks) => [
        { id: `${Date.now()}`, title, completed: false, date: getDateKey(taskEditorDate), time, kind: editorKind },
        ...currentTasks,
      ]);
    }
    setActiveTab('home');
    closeTaskModal();
  };

  const deleteTask = (taskId: string) => {
    sound('tap');
    setTasks((currentTasks) => currentTasks.filter((task) => task.id !== taskId));
    setMenu(null);
  };

  const toggleTaskCompleted = (taskId: string) => {
    sound(tasks.find(task => task.id === taskId)?.completed ? 'tap' : 'done');
    setTasks((currentTasks) => currentTasks.map((task) =>
      task.id === taskId ? { ...task, completed: !task.completed } : task,
    ));
  };

  const selectDate = useCallback((date: Date) => {
    setMenu(null);
    setSelectedDate(date);
  }, []);

  const beginTaskDrag = useCallback(() => {
    setMenu(null);
  }, []);

  const finishTaskDrop = useCallback((ids: string[] | null) => {
    if (!ids) return;
    sound('tap');
    setTasks(current => {
      const byId = new Map(current.map(task => [task.id, task]));
      if (ids.some(id => !byId.has(id))) return current;
      const moved = new Set(ids);
      let index = 0;
      return current.map(task => moved.has(task.id) ? byId.get(ids[index++])! : task);
    });
  }, [sound]);

  if (!fontsLoaded) {
    return <View style={styles.loadingScreen} />;
  }

  return (
    <GestureHandlerRootView style={styles.gestureRoot}>
    <SoundContext.Provider value={sound}>
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <View ref={screenRef} collapsable={false} style={styles.screen} onTouchStart={menu ? () => setMenu(null) : undefined}>
        <View style={styles.topBar}>
          <View style={styles.brandLockup}>
            {settingsOpen && (
              <Pressable accessibilityRole="button" accessibilityLabel="Back" disabled={!!busy} onPress={() => settingsPage === 'wellbeing' ? setSettingsPage('main') : setSettingsOpen(false)} style={styles.settingsBack}>
                <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                  <Path d="m14.5 5-7 7 7 7" stroke={ink} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </Svg>
              </Pressable>
            )}
            <Text style={styles.brandName}>{settingsOpen ? (settingsPage === 'wellbeing' ? 'Wellbeing' : 'Settings') : 'ReVital'}</Text>
          </View>
          {!settingsOpen && (
            <Pressable accessibilityRole="button" accessibilityLabel="Settings" onPress={() => { sound('tap'); setMenu(null); setSettingsPage('main'); setSettingsOpen(true); }} style={styles.settingsButton}>
              <AppIcon name="settings" size={23} />
            </Pressable>
          )}
        </View>

        {settingsOpen ? (
          <ScrollView pointerEvents={busy ? "none" : "auto"} contentContainerStyle={styles.settingsContent} showsVerticalScrollIndicator={false}>
            {settingsPage === 'main' ? (
              <>
                <Text style={styles.settingsGroup}>Preferences</Text>
                <View style={styles.settingsList}>
                  <Pressable accessibilityRole="button" onPress={() => { sound('tap'); setSettingsPage('wellbeing'); }} style={styles.settingsRow}>
                    <Text style={styles.settingsCategory}>Wellbeing</Text>
                    <Chevron color="#888782" />
                  </Pressable>
                  <View style={[styles.settingsRow, styles.settingsRowLast]}>
                    <Text style={styles.settingsCategory}>Sound effects</Text>
                    <Switch accessibilityLabel="Sound effects" disabled={enabled === undefined || !!busy} value={enabled ?? true}
                      trackColor={{ true: ink }} thumbColor="#fff" onValueChange={toggle} />
                  </View>
                </View>
                <Text style={[styles.settingsGroup, { marginTop: 28 }]}>Your data</Text>
                <View style={styles.settingsList}>
                  <Pressable accessibilityRole="button" disabled={!!busy || enabled === undefined || water.status !== 'ready' || wellbeingStorage !== 'ready'}
                    onPress={exportData} style={styles.settingsRow}>
                    <Text style={styles.settingsCategory}>{busy === 'export' ? 'Exporting...' : 'Export User Data'}</Text>
                    <Text style={styles.settingsFormat}>JSON</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" disabled={!!busy} onPress={confirmClear} style={[styles.settingsRow, styles.settingsRowLast]}>
                    <Text style={[styles.settingsCategory, { color: '#AB4949' }]}>{busy === 'clear' ? 'Clearing...' : 'Clear User Data'}</Text>
                  </Pressable>
                </View>
                {(water.status === 'error' || wellbeingStorage === 'error') && (
                  <Text style={styles.settingsDescription}>Reopen ReVital to load your data before exporting.</Text>
                )}
              </>
            ) : (
              <>
            <Text style={styles.settingsHeading}>Wellbeing categories</Text>
            <Text style={styles.settingsDescription}>Select the categories you want to see. They appear in the order you select them.</Text>
            {wellbeingStorage === 'ready' ? (
              <>
                {wellbeingSaveError && <Text style={styles.wellbeingError}>Couldn’t save your changes. Try updating a category again.</Text>}
                <View style={styles.settingsList}>
                  {allCategories.map((kind, index) => {
                    const details = categoryDetails(kind);
                    const checked = enabledCategories.includes(kind);
                    return (
                      <Pressable
                        key={kind}
                        accessibilityRole="checkbox"
                        accessibilityLabel={details.title}
                        accessibilityHint={checked ? 'Double tap to hide.' : 'Double tap to add to the end.'}
                        accessibilityState={{ checked }}
                        onPress={() => { sound('tap'); setEnabledCategories(current => current.includes(kind) ? current.filter(item => item !== kind) : [...current, kind]); }}
                        style={[styles.settingsRow, index === allCategories.length - 1 && styles.settingsRowLast]}
                      >
                        <Text style={styles.settingsCategory}>{details.title}</Text>
                        <Svg width={22} height={22} viewBox="0 0 22 22" fill="none">
                          <Circle cx="11" cy="11" r="9" fill={checked ? ink : 'transparent'} stroke={checked ? ink : '#BDBCB7'} strokeWidth="1.4" />
                          {checked && <Path d="m6.8 11.2 2.8 2.7 5.7-5.9" stroke="#FFFFFF" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />}
                        </Svg>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            ) : (
              <Text style={styles.wellbeingError}>{wellbeingStorage === 'loading' ? 'Loading your settings…' : 'Couldn’t load your settings. Restart the app to try again.'}</Text>
            )}
              </>
            )}
          </ScrollView>
        ) : activeTab === 'home' ? (
          <View ref={viewport} collapsable={false} style={{ flex: 1 }} onLayout={event => { viewportHeight.value = event.nativeEvent.layout.height; }}>
          <AnimatedView.ScrollView
            ref={taskScrollRef}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            removeClippedSubviews={false}
            scrollEventThrottle={16}
            onScrollBeginDrag={() => setMenu(null)}
            onScroll={trackScroll}
            onContentSizeChange={(_, height) => { contentHeight.value = height; }}
          >
            <View style={styles.homeSections} accessibilityRole="tablist">
              {([
                { id: 'daily', label: 'Daily Tasks' },
                { id: 'deadlines', label: 'Deadlines' },
              ] as const).map(section => (
                <Pressable
                  key={section.id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: homeSection === section.id }}
                  onPress={() => { if (homeSection !== section.id) sound('tap'); setMenu(null); setHomeSection(section.id); }}
                  style={[styles.homeSection, homeSection === section.id && styles.homeSectionSelected]}
                >
                  <Text style={[styles.homeSectionText, homeSection === section.id && styles.homeSectionTextSelected]}>{section.label}</Text>
                </Pressable>
              ))}
            </View>
            {homeSection === 'daily' ? (
            <>
            <DateSelector selectedDate={selectedDate} onSelect={selectDate} />
            <View style={styles.sectionHeading}>
              <View>
                <Text style={styles.sectionTitle}>Your tasks</Text>
              </View>
            </View>

            <View collapsable={false} ref={taskListRef} style={styles.taskList}>
              <View style={styles.taskListHeader}>
                <Text style={styles.countText}>{taskCountLabel}</Text>
              </View>
              <TaskRows key={JSON.stringify(visibleTasks.map(task => task.id).sort())}
                tasks={visibleTasks} scroll={scrollPosition} viewport={viewport} scrollRef={taskScrollRef} maxScroll={maxScroll}>
                {(task, state) => (
                <DraggableTaskRow
                  key={task.id}
                  taskId={task.id}
                  state={state}
                  card={taskListRef}
                  viewport={viewport}
                  onDragStart={beginTaskDrag}
                  onFinish={finishTaskDrop}
                >
                  {(dragGesture) => (
                    <>
                      <View style={styles.taskRow}>
                        <TaskCheck checked={task.completed} onToggle={() => toggleTaskCompleted(task.id)} />
                        <GestureDetector gesture={dragGesture}>
                          <View accessible accessibilityLabel={`${task.title}. Long press to reorder`} style={styles.taskCopy}>
                            <Text style={task.completed ? styles.taskTitleDone : styles.taskTitle}>{task.title}</Text>
                            {task.time && <Text style={styles.deadlineDate}>{task.time}</Text>}
                          </View>
                        </GestureDetector>
                        <View style={styles.taskActions} onTouchStart={event => event.stopPropagation()}>
                          <TaskMenu onPress={button => openTaskMenu(task.id, button)} />
                        </View>
                      </View>
                      <View style={[styles.taskDivider, task === visibleTasks[visibleTasks.length - 1] && { opacity: 0 }]} />
                    </>
                  )}
                </DraggableTaskRow>
                )}
              </TaskRows>
            </View>
            </>
            ) : (
              <>
                <View style={styles.sectionHeading}>
                  <Text style={styles.sectionTitle}>Your deadlines</Text>
                </View>
                <View style={styles.taskList}>
                  <View style={styles.taskListHeader}>
                    <Text style={styles.countText}>{deadlines.length} {deadlines.length === 1 ? 'deadline' : 'deadlines'}</Text>
                  </View>
                  {deadlines.map((task, index) => (
                    <View key={task.id}>
                      <View style={styles.taskRow}>
                        <TaskCheck checked={task.completed} onToggle={() => toggleTaskCompleted(task.id)} />
                        <View style={styles.taskCopy}>
                          <Text style={task.completed ? styles.taskTitleDone : styles.taskTitle}>{task.title}</Text>
                          <Text style={styles.deadlineDate}>
                            {new Date(`${task.date}T12:00:00`).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })}{task.time ? ` · ${task.time}` : ''}
                          </Text>
                        </View>
                        <View style={styles.taskActions} onTouchStart={event => event.stopPropagation()}>
                          <TaskMenu onPress={button => openTaskMenu(task.id, button)} />
                        </View>
                      </View>
                      <View style={[styles.taskDivider, index === deadlines.length - 1 && { opacity: 0 }]} />
                    </View>
                  ))}
                </View>
              </>
            )}
          </AnimatedView.ScrollView>
          </View>
        ) : activeTab === 'plan' ? (
          <ScrollView contentContainerStyle={styles.wellbeingContent} showsVerticalScrollIndicator={false}>
            <Text style={styles.wellbeingHeading}>{wellbeingSection === 'wellbeing' ? 'Wellbeing' : 'Tracker'}</Text>
            <View style={styles.homeSections} accessibilityRole="tablist">
              {([{ id: 'wellbeing', label: 'Wellbeing' }, { id: 'tracker', label: 'Tracker' }] as const).map(section => (
                <Pressable key={section.id} accessibilityRole="tab" accessibilityState={{ selected: wellbeingSection === section.id }} onPress={() => { if (wellbeingSection !== section.id) sound('tap'); setWellbeingSection(section.id); }} style={[styles.homeSection, wellbeingSection === section.id && styles.homeSectionSelected]}>
                  <Text style={[styles.homeSectionText, wellbeingSection === section.id && styles.homeSectionTextSelected]}>{section.label}</Text>
                </Pressable>
              ))}
            </View>
            {wellbeingStorage === 'ready' ? (
              <>
                {wellbeingSaveError && <Text style={styles.wellbeingError}>Couldn’t save your entries. Try updating one again.</Text>}
                {enabledCategories.length === 0 && <Text style={styles.settingsDescription}>Select categories in Settings to see them here.</Text>}
                {enabledCategories.map(kind => {
                  const entries = kind === 'mood' ? moodEntries : kind === 'workout' ? workoutEntries : kind === 'water' ? waterEntries : extraEntries[kind];
                  const onChange = (date: string, value: number | null) => {
                    sound('tap');
                    if (kind === 'water') { water.setManualTotal(date, value ?? 0); return; }
                    if (kind === 'mood') setMoodEntries(current => updateWellbeingEntry(current, date, value));
                    else if (kind === 'workout') setWorkoutEntries(current => updateWellbeingEntry(current, date, value));
                    else setExtraEntries(current => ({ ...current, [kind]: updateWellbeingEntry(current[kind], date, value) }));
                  };
                  return <WellbeingCard key={`${kind}-${wellbeingSection}`} section={wellbeingSection} kind={kind} entries={entries} today={wellbeingToday} onChange={onChange} waterGoal={water.data.goal} waterUnit={water.data.unit} openWater={() => { sound('tap'); setActiveTab('track'); }} />;
                })}
              </>
            ) : (
              <Text style={styles.wellbeingError}>{wellbeingStorage === 'loading' ? 'Loading your entries…' : 'Couldn’t load your entries. Restart the app to try again.'}</Text>
            )}
          </ScrollView>
        ) : activeTab === 'track' ? (
          <WaterPage water={water} day={getDateKey(wellbeingToday)} picking={pickingDrink} close={() => setPickingDrink(false)} />
        ) : (
          <PersonalPage today={wellbeingToday} addingEvent={addingPersonalEvent} closeEvent={() => setAddingPersonalEvent(false)} />
        )}
        {!settingsOpen && <BottomNavigation
          activeTab={activeTab}
          onSelect={tab => { if (tab !== activeTab) sound('tap'); setMenu(null); if (tab === 'home' && activeTab !== 'home') setSelectedDate(getWellbeingToday()); setActiveTab(tab); }}
          onAddTask={() => {
            sound('tap');
            if (activeTab === 'track') setPickingDrink(true);
            else if (activeTab === 'progress') setAddingPersonalEvent(true);
            else openNewTask();
          }}
        />}
        {menu && selectedMenuTask && (
          <View
            style={[styles.taskPopover, { top: menu.top, right: menu.right }]}
            onTouchStart={event => event.stopPropagation()}
          >
            <Pressable accessibilityRole="button" onPress={editSelectedTask} style={styles.taskPopoverItem}>
              <View style={styles.taskPopoverIcon}>
                <Svg width={16} height={16} viewBox="0 0 20 20" fill="none">
                  <Path d="m4 13.9-.7 3 3-.7L16.1 6.4a1.7 1.7 0 0 0-2.4-2.4L4 13.9Z" stroke="#383835" strokeWidth="1.45" strokeLinejoin="round" />
                  <Path d="m12.7 5 2.4 2.4" stroke="#383835" strokeWidth="1.45" />
                </Svg>
              </View>
              <Text style={styles.taskOptionText}>Edit</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => deleteTask(selectedMenuTask.id)} style={[styles.taskPopoverItem, styles.taskPopoverLastItem]}>
              <View style={[styles.taskPopoverIcon, styles.deletePopoverIcon]}>
                <Svg width={16} height={16} viewBox="0 0 20 20" fill="none">
                  <Path d="M4.7 6.2h10.6m-9.4 0 .6 10h7l.6-10M7.5 6.2V4.5h5v1.7m-4 2.4v5.4m3-5.4v5.4" stroke="#A64C49" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
                </Svg>
              </View>
              <Text style={styles.deleteTaskText}>Delete</Text>
            </Pressable>
          </View>
        )}
        <Modal
          transparent
          visible={taskModalMode !== 'closed'}
          animationType="slide"
          onRequestClose={closeTaskModal}
        >
          <KeyboardAvoidingView
            style={styles.modalRoot}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          >
            <View style={styles.modalBackdrop}>
              <Pressable style={StyleSheet.absoluteFill} onPress={closeTaskModal} />
              <ScrollView style={styles.modalCard} keyboardShouldPersistTaps="handled" nestedScrollEnabled>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>{editorKind === 'deadline' ? (editingTaskId ? 'Edit deadline' : 'New deadline') : (editingTaskId ? 'Edit task' : 'New task')}</Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Close"
                    onPress={closeTaskModal}
                    style={styles.modalClose}
                  >
                    <Text style={styles.modalCloseText}>×</Text>
                  </Pressable>
                </View>
                <>
                    <TextInput
                      autoFocus
                      value={taskEditorTitle}
                      onChangeText={setTaskEditorTitle}
                      onSubmitEditing={saveTask}
                      returnKeyType="done"
                      placeholder={editorKind === 'deadline' ? 'Enter a deadline...' : 'Enter a task...'}
                      placeholderTextColor="#A5A49F"
                      style={styles.taskInput}
                    />
                    <Pressable style={styles.taskDatePicker} onPress={() => { sound('tap'); Keyboard.dismiss(); setCalendarOpen(open => !open); }} accessibilityRole="button" accessibilityState={{ expanded: calendarOpen }}>
                      <Text style={styles.taskDateLabel}>Date</Text>
                      <Text style={styles.taskDateValue}>{taskEditorDate ? taskEditorDate.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' }) : 'Select a date'}  ▾</Text>
                    </Pressable>
                    <ExpandableSection open={calendarOpen}>
                      <View style={styles.calendar}>
                        <View style={styles.calendarHeader}>
                          <Pressable accessibilityRole="button" accessibilityLabel={monthPickerOpen ? 'Previous year' : 'Previous month'} disabled={calendarMonth.getFullYear() === 2027 && (monthPickerOpen || calendarMonth.getMonth() === 0)} onPress={() => { sound('tick'); setCalendarMonth(d => monthPickerOpen ? new Date(d.getFullYear() - 1, d.getMonth(), 1) : new Date(d.getFullYear(), d.getMonth() - 1, 1)); }}><Chevron left disabled={calendarMonth.getFullYear() === 2027 && (monthPickerOpen || calendarMonth.getMonth() === 0)} color={ink} /></Pressable>
                          <Pressable accessibilityRole="button" accessibilityLabel={monthPickerOpen ? 'Show days' : 'Choose month and year'} accessibilityState={{ expanded: monthPickerOpen }} onPress={() => { sound('tap'); if (!monthPickerOpen) setTaskEditorDate(null); setMonthPickerOpen(open => !open); }}>
                            <Text style={styles.calendarTitle}>{monthPickerOpen ? calendarMonth.getFullYear() : calendarMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}  ▾</Text>
                          </Pressable>
                          <Pressable accessibilityRole="button" accessibilityLabel={monthPickerOpen ? 'Next year' : 'Next month'} onPress={() => { sound('tick'); setCalendarMonth(d => monthPickerOpen ? new Date(d.getFullYear() + 1, d.getMonth(), 1) : new Date(d.getFullYear(), d.getMonth() + 1, 1)); }}><Chevron color={ink} /></Pressable>
                        </View>
                        {monthPickerOpen ? (
                          <View style={styles.monthGrid}>
                            {Array.from({ length: 12 }, (_, month) => {
                              const selected = month === calendarMonth.getMonth();
                              const label = new Date(calendarMonth.getFullYear(), month, 1).toLocaleDateString(undefined, { month: 'short' });
                              return (
                                <Pressable key={month} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }} style={styles.monthCell} onPress={() => { sound('tap'); setCalendarMonth(new Date(calendarMonth.getFullYear(), month, 1)); setMonthPickerOpen(false); }}>
                                  <View style={[styles.monthChoice, selected && styles.monthChoiceSelected]}>
                                    <Text style={[styles.monthText, selected && styles.monthTextSelected]}>{label}</Text>
                                  </View>
                                </Pressable>
                              );
                            })}
                          </View>
                        ) : (
                        <View style={styles.calendarGrid}>
                          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => <Text key={index} style={styles.calendarWeekday}>{day}</Text>)}
                          {Array.from({ length: calendarMonth.getDay() }, (_, index) => <View key={'blank' + index} style={styles.calendarCell} />)}
                          {Array.from({ length: new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0).getDate() }, (_, index) => {
                            const date = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), index + 1);
                            const selected = taskEditorDate !== null && getDateKey(date) === getDateKey(taskEditorDate);
                            return (
                              <Pressable key={index} accessibilityRole="button" accessibilityLabel={getDateKey(date)} accessibilityState={{ selected }} onPress={() => { sound('tick'); setTaskEditorDate(date); }} style={styles.calendarCell}>
                                <View style={styles.calendarDay}>
                                  {selected && (
                                    <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width={28} height={28} viewBox="0 0 28 28">
                                      <Circle cx="14" cy="14" r="14" fill={ink} />
                                    </Svg>
                                  )}
                                  <Text style={[styles.calendarDayText, selected && styles.calendarDayTextSelected]}>{index + 1}</Text>
                                </View>
                              </Pressable>
                            );
                          })}
                        </View>
                        )}
                        {!monthPickerOpen && taskEditorDate && <View style={styles.timeSection}>
                          <TimeCheck checked={hasTime} onToggle={() => {
                            sound('tap'); if (!hasTime && !timeHasBeenSet.current) {
                              setHour((new Date().getHours() + 1) % 24);
                              setMinute(0);
                              timeHasBeenSet.current = true;
                            }
                            setHasTime(value => !value);
                          }} />
                          <ExpandableSection open={hasTime}>
                            <View style={styles.timePicker}>
                              <View pointerEvents="none" style={styles.timeSelection} />
                              <TimeWheel value={hour} count={24} label="Hour" onChange={setHour} />
                              <Svg width={8} height={20}><Circle cx={4} cy={6} r={1.4} fill={ink} /><Circle cx={4} cy={14} r={1.4} fill={ink} /></Svg>
                              <TimeWheel value={minute} count={60} label="Minute" onChange={setMinute} />
                            </View>
                          </ExpandableSection>
                        </View>}
                      </View>
                    </ExpandableSection>
                    <View style={styles.modalActions}>
                      <Pressable
                        accessibilityRole="button"
                        disabled={!taskEditorTitle.trim() || !taskEditorDate}
                        onPress={saveTask}
                        style={[styles.saveTaskButton, (!taskEditorTitle.trim() || !taskEditorDate) && styles.saveTaskButtonDisabled]}
                      >
                        <Text style={styles.saveTaskButtonText}>{editingTaskId ? 'Save changes' : editorKind === 'deadline' ? 'Add deadline' : 'Add task'}</Text>
                      </Pressable>
                    </View>
                </>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </Modal>
      </View>
    </SafeAreaView>
    </SoundContext.Provider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: paper },
  gestureRoot: { flex: 1 },
  taskEntry: { position: 'relative', borderRadius: 12, shadowColor: ink, shadowRadius: 9, shadowOffset: { width: 0, height: 4 } },
  screen: { flex: 1, backgroundColor: paper },
  loadingScreen: { flex: 1, backgroundColor: paper },
  topBar: {
    height: 66,
    paddingHorizontal: 25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: line,
  },
  brandLockup: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandName: { color: ink, ...centeredText(21, 'brand'), fontFamily: 'JosefinSans_600SemiBold', letterSpacing: -0.5 },
  settingsButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsBack: { width: 32, height: 40, justifyContent: 'center', marginLeft: -4 },
  settingsGroup: { fontFamily: 'JosefinSans_600SemiBold', fontSize: 17, color: ink, marginBottom: 12 },
  settingsFormat: { ...centeredText(11), fontFamily: 'JosefinSans_500Medium', color: muted },
  settingsContent: { paddingHorizontal: 25, paddingTop: 28, paddingBottom: 36 },
  settingsHeading: { color: ink, fontSize: 20, fontFamily: 'JosefinSans_600SemiBold' },
  settingsDescription: { color: '#777671', fontSize: 13, lineHeight: 19, fontFamily: 'JosefinSans_400Regular', marginTop: 10, marginBottom: 20 },
  settingsList: { backgroundColor: '#FFFFFF', borderRadius: 18, borderWidth: 1, borderColor: '#EEEDE9', paddingHorizontal: 16 },
  settingsRow: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: '#F0EFEC' },
  settingsRowLast: { borderBottomWidth: 0 },
  settingsCategory: { flex: 1, color: ink, ...centeredText(14, 'label'), fontFamily: 'JosefinSans_500Medium' },
  content: { paddingHorizontal: 25, paddingTop: 12, paddingBottom: 24 },
  wellbeingContent: { paddingHorizontal: 25, paddingTop: 26, paddingBottom: 36 },
  wellbeingHeading: { color: ink, fontSize: 24, fontFamily: 'JosefinSans_600SemiBold', letterSpacing: -0.5, marginBottom: 20 },
  wellbeingError: { color: '#9A514B', fontSize: 12, lineHeight: 18, fontFamily: 'JosefinSans_400Regular', marginBottom: 14 },
  wellbeingCard: { backgroundColor: '#FFFFFF', borderRadius: 18, borderWidth: 1, borderColor: '#EEEDE9', padding: 16, marginBottom: 14 },
  wellbeingCardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  wellbeingTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  wellbeingCardTitle: { color: ink, ...centeredText(16, 'label'), fontFamily: 'JosefinSans_600SemiBold' },
  wellbeingEditingDate: { color: '#777671', fontSize: 11, fontFamily: 'JosefinSans_500Medium', marginTop: 10 },
  wellbeingPrompt: { color: '#777671', fontSize: 12, fontFamily: 'JosefinSans_400Regular', marginTop: 12, lineHeight: 18 },
  sleepSliderContainer: { marginTop: 12, paddingHorizontal: 8 },
  sleepSliderHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sleepSliderValue: { color: ink, fontSize: 14, fontFamily: 'JosefinSans_600SemiBold' },
  sleepClear: { color: '#8175A9', fontSize: 12, fontFamily: 'JosefinSans_500Medium', paddingVertical: 4 },
  sleepSliderTouch: { height: 42, justifyContent: 'center' },
  sleepTrack: { height: 5, borderRadius: 3, backgroundColor: '#EDEAF2', overflow: 'hidden' },
  sleepTrackFill: { height: 5, backgroundColor: '#8175A9', borderRadius: 3 },
  sleepThumb: { position: 'absolute', width: 20, height: 20, marginLeft: -10, borderRadius: 10, backgroundColor: '#8175A9', borderWidth: 3, borderColor: '#FFFFFF', elevation: 2 },
  sleepSliderEnds: { flexDirection: 'row', justifyContent: 'space-between' },
  sleepSliderEnd: { color: muted, fontSize: 10, fontFamily: 'JosefinSans_400Regular' },
  moodChoices: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 16, rowGap: 12 },
  moodChoice: { width: '25%', alignItems: 'center', gap: 6 },
  moodFace: { width: 41, height: 41, borderRadius: 20.5, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  moodFaceDrawing: { alignSelf: 'center' },
  moodLabel: { color: muted, fontSize: 9, fontFamily: 'JosefinSans_500Medium' },
  workoutChoices: { flexDirection: 'row', marginTop: 14 },
  workoutChoice: { flex: 1, alignItems: 'center', gap: 6 },
  workoutIcon: { width: 38, height: 38, borderRadius: 19, borderWidth: 1.5, borderColor: '#D78345', alignItems: 'center', justifyContent: 'center' },
  workoutChoiceSelected: { borderColor: '#D78345', backgroundColor: '#D78345' },
  workoutChoiceText: { color: '#777671', fontSize: 12, fontFamily: 'JosefinSans_500Medium' },
  workoutChoiceTextSelected: { color: '#D78345' },
  wellbeingHistory: { borderTopWidth: 1, borderTopColor: '#F0EFEC', marginTop: 16, paddingTop: 8 },
  wellbeingHistoryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4 },
  wellbeingMonth: { color: ink, ...centeredText(12, 'label'), fontFamily: 'JosefinSans_600SemiBold' },
  wellbeingWeekday: { width: '14.2857%', textAlign: 'center', color: muted, fontSize: 10, paddingVertical: 5, fontFamily: 'JosefinSans_400Regular' },
  wellbeingCalendarCell: { width: '14.2857%', height: 31, alignItems: 'center', justifyContent: 'center' },
  wellbeingCalendarDay: { width: 29, height: 29, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  wellbeingCalendarText: { color: ink, ...centeredText(11, 'number'), fontFamily: 'JosefinSans_500Medium' },
  wellbeingFuture: { color: '#D3D2CE' },
  wellbeingRecordedText: { color: '#FFFFFF' },
  sleepLightCalendarText: { color: '#3F3851' },
  screenTimeLightCalendarText: { color: '#542828' },
  homeSections: { flexDirection: 'row', backgroundColor: '#EFEEEB', borderRadius: 14, padding: 4, marginBottom: 18 },
  homeSection: { flex: 1, minHeight: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 11 },
  homeSectionSelected: { backgroundColor: '#FFFFFF' },
  homeSectionText: { color: muted, ...centeredText(13, 'label'), fontFamily: 'JosefinSans_500Medium' },
  homeSectionTextSelected: { color: ink, fontFamily: 'JosefinSans_600SemiBold' },
  blankPage: { flex: 1, backgroundColor: paper },
  dateSelector: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 8 },
  dateArrow: { width: 32, height: 40, alignItems: 'center', justifyContent: 'center' },
  dateArrowDisabled: { opacity: 0.25 },
  dateChoices: { position: 'relative' },
  dateTrack: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dateSelectionPill: { position: 'absolute', left: 0, top: 0, width: 38, height: 38, borderRadius: 19, backgroundColor: ink },
  dateButton: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  dateText: { color: '#777671', ...centeredText(14, 'number'), fontFamily: 'JosefinSans_500Medium' },
  dateTextSelected: { color: '#FFFFFF', fontFamily: 'JosefinSans_600SemiBold' },
  sectionHeading: { marginTop: 12, marginBottom: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { color: ink, fontSize: 21, letterSpacing: -0.4, fontFamily: 'JosefinSans_600SemiBold' },
  countText: { color: muted, ...centeredText(10, 'number'), letterSpacing: 0.2, fontFamily: 'JosefinSans_400Regular' },
  addTaskButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: ink,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    transform: [{ translateY: -11 }],
  },
  taskList: { backgroundColor: '#FFFFFF', borderRadius: 18, marginTop: 12, paddingHorizontal: 15, borderWidth: 1, borderColor: '#EEEDE9' },
  taskListHeader: { height: 36, alignItems: 'flex-end', justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: '#F0EFEC' },
  taskRow: { minHeight: 58, flexDirection: 'row', alignItems: 'center' },
  taskCheckButton: { width: 32, height: 42, alignItems: 'center', justifyContent: 'center' },
  taskCopy: { flex: 1, marginLeft: 12 },
  deadlineDate: { color: muted, fontSize: 11, marginTop: 5, fontFamily: 'JosefinSans_400Regular' },
  taskTitle: { ...centeredText(13, 'label'), color: '#292928', fontFamily: 'JosefinSans_500Medium' },
  taskTitleDone: { ...centeredText(13, 'label'), color: '#9B9A96', textDecorationLine: 'line-through', textDecorationColor: ink, fontFamily: 'JosefinSans_400Regular' },
  taskActions: { width: 24, height: 36, alignItems: 'center', justifyContent: 'center', zIndex: 2 },
  taskMore: { width: 24, height: 32, alignItems: 'center', justifyContent: 'center' },
  taskPopover: {
    position: 'absolute',
    width: 148,
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#EEEDE9',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 22,
    zIndex: 22,
  },
  taskPopoverItem: { minHeight: 44, flexDirection: 'row', alignItems: 'flex-end', gap: 4, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#F0EFEC' },
  taskPopoverLastItem: { borderBottomWidth: 0 },
  taskPopoverIcon: { width: 18, height: 18, alignItems: 'center', justifyContent: 'flex-end', marginBottom: 3 },
  deletePopoverIcon: { marginBottom: 3 },
  taskDivider: { height: 1, backgroundColor: '#F0EFEC', marginLeft: 31 },
  bottomNav: {
    height: 78,
    paddingHorizontal: 12,
    paddingTop: 6,
    paddingBottom: 6,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#ECEBE7',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  navItem: { flex: 1, height: 55, alignItems: 'center', justifyContent: 'flex-start', paddingTop: 2 },
  addTaskSlot: { flex: 1, height: 55, alignItems: 'center', justifyContent: 'center' },
  navSlider: {
    position: 'absolute',
    top: 46,
    left: 0,
    width: 22,
    height: 4,
    borderRadius: 3,
    backgroundColor: ink,
  },
  modalRoot: { flex: 1, justifyContent: 'flex-end' },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(23, 23, 23, 0.32)' },
  modalCard: {
    backgroundColor: paper,
    flexGrow: 0,
    maxHeight: '90%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 22,
    paddingBottom: 30,
  },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 },
  modalTitle: { color: ink, fontSize: 21, fontFamily: 'JosefinSans_600SemiBold' },
  modalClose: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  modalCloseText: { color: '#777671', fontSize: 27, lineHeight: 30, fontFamily: 'JosefinSans_300Light' },
  taskInput: {
    minHeight: 52,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E7E6E1',
    borderRadius: 14,
    paddingHorizontal: 15,
    color: ink,
    fontSize: 14,
    fontFamily: 'JosefinSans_400Regular',
  },
  taskDatePicker: { marginTop: 14, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  taskDateLabel: { color: muted, fontSize: 13, fontFamily: 'JosefinSans_500Medium' },
  taskDateControls: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  taskDateArrow: { width: 32, height: 36, alignItems: 'center', justifyContent: 'center' },
  taskDateArrowText: { color: ink, fontSize: 26, lineHeight: 30, fontFamily: 'JosefinSans_400Regular' },
  taskDateValue: { color: ink, minWidth: 122, textAlign: 'center', fontSize: 13, fontFamily: 'JosefinSans_500Medium' },
  calendar: { backgroundColor: '#FFFFFF', borderRadius: 14, padding: 10 },
  calendarHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' },
  calendarTitle: { color: ink, ...centeredText(14, 'label'), fontFamily: 'JosefinSans_600SemiBold', minWidth: 130, textAlign: 'center' },
  monthGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingVertical: 8 },
  monthCell: { width: '25%', height: 46, alignItems: 'center', justifyContent: 'center' },
  monthChoice: { minWidth: 54, paddingVertical: 8, paddingHorizontal: 8, borderRadius: 14, alignItems: 'center' },
  monthChoiceSelected: { backgroundColor: ink },
  monthText: { color: ink, ...centeredText(13, 'label'), fontFamily: 'JosefinSans_500Medium' },
  monthTextSelected: { color: '#FFFFFF' },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  calendarWeekday: { width: '14.2857%', textAlign: 'center', color: muted, fontSize: 11, paddingVertical: 4 },
  calendarCell: { width: '14.2857%', height: 30, alignItems: 'center', justifyContent: 'center' },
  calendarDay: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  calendarDayText: { color: ink, ...centeredText(12, 'number'), fontFamily: 'JosefinSans_500Medium' },
  calendarDayTextSelected: { color: '#FFFFFF' },
  timeSection: { marginTop: 8, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#F0EFEC', alignItems: 'center' },
  timeToggle: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', minHeight: 32 },
  timeLabel: { color: '#383835', ...centeredText(13, 'label'), fontFamily: 'JosefinSans_500Medium' },
  timeCheck: { width: 22, height: 22, alignItems: 'center', justifyContent: 'center' },
  timeCheckOverlay: { position: 'absolute' },
  timePicker: { height: 108, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  timeSelection: { position: 'absolute', top: 36, height: 36, width: 140, borderRadius: 10, backgroundColor: '#F3F3F1' },
  timeWheel: { width: 60, flexGrow: 0, height: 108 },
  timeWheelContent: { paddingVertical: 36 },
  timeWheelItem: { height: 36, alignItems: 'center', justifyContent: 'center' },
  timeValue: { color: ink, ...centeredText(22, 'number'), fontFamily: 'JosefinSans_600SemiBold' },
  modalActions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 10, marginTop: 16 },
  saveTaskButton: { minHeight: 46, minWidth: 112, paddingHorizontal: 18, borderRadius: 14, backgroundColor: ink, alignItems: 'center', justifyContent: 'center' },
  saveTaskButtonDisabled: { opacity: 0.45 },
  saveTaskButtonText: { color: '#FFFFFF', fontSize: 13, fontFamily: 'JosefinSans_600SemiBold' },
  taskOptionText: { color: ink, fontSize: 14, lineHeight: 18, fontFamily: 'JosefinSans_500Medium' },
  deleteTaskText: { color: '#A64C49', fontSize: 14, lineHeight: 18, fontFamily: 'JosefinSans_500Medium' },
});
