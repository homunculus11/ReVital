import { useFonts } from 'expo-font';
import { useEffect, useRef, useState } from 'react';
import {
  JosefinSans_300Light,
  JosefinSans_400Regular,
  JosefinSans_500Medium,
  JosefinSans_600SemiBold,
  JosefinSans_700Bold,
} from '@expo-google-fonts/josefin-sans';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

const ink = '#171717';
const muted = '#8B8A87';
const paper = '#F8F8F6';
const line = '#E9E8E4';

type IconName = 'home' | 'plan' | 'track' | 'progress' | 'settings';
type TabName = 'home' | 'plan' | 'track' | 'progress';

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
        <>
          <Path d="m3.6 10.8 8.4-7 8.4 7" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M5.8 9.7v10.1h12.4V9.7M9.4 19.8v-6h5.2v6" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {name === 'plan' && (
        <>
          <Rect x="4.2" y="5.5" width="15.6" height="14.8" rx="2.8" stroke={color} strokeWidth={strokeWidth} />
          <Path d="M8 3.8v3.5M16 3.8v3.5M4.5 9.6h15" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
          <Circle cx="12" cy="14.2" r="1.15" fill={color} />
        </>
      )}
      {name === 'track' && (
        <>
          <Path d="M12 3.4C10.1 6.2 6 10.1 6 14.2a6 6 0 0 0 12 0c0-4.1-4.1-8-6-10.8Z" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" />
          <Path d="M9.2 15.2a2.9 2.9 0 0 0 2.8 2.1" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
        </>
      )}
      {name === 'progress' && (
        <>
          <Path d="M4.2 19.5h15.6" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
          <Path d="M6.5 16v-4.2M12 16V7.3M17.5 16V9.9" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
          <Circle cx="6.5" cy="10.2" r="1.1" fill={color} />
          <Circle cx="12" cy="5.4" r="1.1" fill={color} />
          <Circle cx="17.5" cy="8" r="1.1" fill={color} />
        </>
      )}
      {name === 'settings' && (
        <>
          <Path d="m9.6 3.3-.5 2a7.1 7.1 0 0 0-1.8 1l-2-.6-1.8 3.1 1.5 1.5a7.5 7.5 0 0 0 0 2l-1.5 1.5 1.8 3.1 2-.6a7.1 7.1 0 0 0 1.8 1l.5 2h4.8l.5-2a7.1 7.1 0 0 0 1.8-1l2 .6 1.8-3.1-1.5-1.5a7.5 7.5 0 0 0 0-2l1.5-1.5-1.8-3.1-2 .6a7.1 7.1 0 0 0-1.8-1l-.5-2H9.6Z" stroke={color} strokeWidth={1.5} strokeLinejoin="round" />
          <Circle cx="12" cy="11.8" r="3.1" stroke={color} strokeWidth={1.5} />
        </>
      )}
    </Svg>
  );
}

function TaskCheck({ checked = false }: { checked?: boolean }) {
  return (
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
  );
}

function AddTaskButton() {
  return (
    <View style={styles.addTaskButton}>
      <Svg width={34} height={34} viewBox="0 0 30 30" fill="none">
        <Path d="M15 6.5v17M6.5 15h17" stroke="#FFFFFF" strokeWidth="2.15" strokeLinecap="round" />
      </Svg>
    </View>
  );
}

function TaskMenu() {
  return (
    <View style={styles.taskMore}>
      <Svg width={20} height={20} viewBox="0 0 20 20" fill="none">
        <Circle cx="10" cy="4.5" r="1.15" fill="#888782" />
        <Circle cx="10" cy="10" r="1.15" fill="#888782" />
        <Circle cx="10" cy="15.5" r="1.15" fill="#888782" />
      </Svg>
    </View>
  );
}

function BottomNavigation({
  activeTab,
  onSelect,
}: {
  activeTab: TabName;
  onSelect: (tab: TabName) => void;
}) {
  const items: { name: TabName; label: string }[] = [
    { name: 'home', label: 'Home' },
    { name: 'plan', label: 'Plan' },
    { name: 'track', label: 'Track' },
    { name: 'progress', label: 'Progress' },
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
        <AddTaskButton />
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
  const [activeTab, setActiveTab] = useState<TabName>('home');
  const [fontsLoaded] = useFonts({
    JosefinSans_300Light,
    JosefinSans_400Regular,
    JosefinSans_500Medium,
    JosefinSans_600SemiBold,
    JosefinSans_700Bold,
  });

  if (!fontsLoaded) {
    return <View style={styles.loadingScreen} />;
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={paper} />
      <View style={styles.screen}>
        <View style={styles.topBar}>
          <View style={styles.brandLockup}>
            <Text style={styles.brandName}>ReVital</Text>
          </View>
          <View style={styles.settingsButton}>
            <AppIcon name="settings" size={21} />
          </View>
        </View>

        {activeTab === 'home' ? (
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <View style={styles.sectionHeading}>
              <View>
                <Text style={styles.sectionTitle}>Your tasks</Text>
              </View>
            </View>

            <View style={styles.taskList}>
              <View style={styles.taskListHeader}>
                <Text style={styles.countText}>03 tasks</Text>
              </View>
              <View style={styles.taskRow}>
                <TaskCheck />
                <View style={styles.taskCopy}>
                  <Text style={styles.taskTitle}>Plan the week ahead</Text>
                </View>
                <TaskMenu />
              </View>
              <View style={styles.taskDivider} />
              <View style={styles.taskRow}>
                <TaskCheck />
                <View style={styles.taskCopy}>
                  <Text style={styles.taskTitle}>Take a mindful walk</Text>
                </View>
                <TaskMenu />
              </View>
              <View style={styles.taskDivider} />
              <View style={styles.taskRow}>
                <TaskCheck checked />
                <View style={styles.taskCopy}>
                  <Text style={styles.taskTitleDone}>Drink a glass of water</Text>
                </View>
                <TaskMenu />
              </View>
            </View>
          </ScrollView>
        ) : (
          <View style={styles.blankPage} />
        )}
        <BottomNavigation activeTab={activeTab} onSelect={setActiveTab} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: paper },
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
  brandName: { color: ink, fontSize: 21, fontFamily: 'JosefinSans_600SemiBold', letterSpacing: -0.5, paddingTop: 3 },
  settingsButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { paddingHorizontal: 25, paddingTop: 12, paddingBottom: 24 },
  blankPage: { flex: 1, backgroundColor: paper },
  sectionHeading: { marginTop: 12, marginBottom: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { color: ink, fontSize: 21, letterSpacing: -0.4, fontFamily: 'JosefinSans_600SemiBold' },
  countText: { color: muted, fontSize: 10, letterSpacing: 0.2, fontFamily: 'JosefinSans_400Regular' },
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
  taskCopy: { flex: 1, marginLeft: 12 },
  taskTitle: { fontSize: 13, color: '#292928', fontFamily: 'JosefinSans_500Medium' },
  taskTitleDone: { fontSize: 13, color: '#9B9A96', textDecorationLine: 'line-through', fontFamily: 'JosefinSans_400Regular' },
  taskMore: { width: 24, height: 32, alignItems: 'center', justifyContent: 'center' },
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
});
