import { useFonts } from 'expo-font';
import {
  JosefinSans_300Light,
  JosefinSans_400Regular,
  JosefinSans_500Medium,
  JosefinSans_600SemiBold,
  JosefinSans_700Bold,
} from '@expo-google-fonts/josefin-sans';
import {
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
          <Rect x="4.2" y="4" width="15.6" height="16" rx="3" stroke={color} strokeWidth={strokeWidth} />
          <Path d="m7.7 11.8 2.1 2.1 5-5.2M7.7 7.8h.1M14.4 16.1h1.9" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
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
          <Circle cx="12" cy="12" r="3" stroke={color} strokeWidth={strokeWidth} />
          <Path d="M19.2 13.7a7.6 7.6 0 0 0 0-3.4l1.2-.9-1.7-2.9-1.4.6a7.8 7.8 0 0 0-2.9-1.7L14.2 4h-3.4l-.3 1.4a7.8 7.8 0 0 0-2.9 1.7l-1.4-.6-1.7 2.9 1.2.9a7.6 7.6 0 0 0 0 3.4l-1.2.9 1.7 2.9 1.4-.6a7.8 7.8 0 0 0 2.9 1.7l.3 1.4h3.4l.3-1.4a7.8 7.8 0 0 0 2.9-1.7l1.4.6 1.7-2.9-1.3-.9Z" stroke={color} strokeWidth={1.45} strokeLinejoin="round" />
        </>
      )}
    </Svg>
  );
}

function BrandMark() {
  return (
    <View style={styles.brandMark}>
      <Svg width={25} height={25} viewBox="0 0 25 25" fill="none">
        <Path d="M7 20V5.5h5.6a3.6 3.6 0 0 1 0 7.2H7m5.3 0L18 20" stroke="#FFFFFF" strokeWidth={1.65} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </View>
  );
}

function BottomNavigation() {
  const items: { name: IconName; label: string; active?: boolean }[] = [
    { name: 'home', label: 'Home', active: true },
    { name: 'plan', label: 'Plan' },
    { name: 'track', label: 'Track' },
    { name: 'progress', label: 'Progress' },
  ];

  return (
    <View style={styles.bottomNav}>
      {items.map((item) => (
        <View key={item.name} style={styles.navItem}>
          <AppIcon name={item.name} active={item.active} size={21} />
          <Text style={[styles.navLabel, item.active && styles.navLabelActive]}>{item.label}</Text>
        </View>
      ))}
    </View>
  );
}

export default function App() {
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
            <BrandMark />
            <Text style={styles.brandName}>ReVital</Text>
          </View>
          <View style={styles.settingsButton}>
            <AppIcon name="settings" size={21} />
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Text style={styles.eyebrow}>YOUR SPACE TO RESET & GROW</Text>
          <Text style={styles.pageTitle}>Today</Text>
          <Text style={styles.dateLine}>YOUR DAY, AT A GLANCE</Text>

          <View style={styles.heroCard}>
            <View style={styles.heroTopLine}>
              <Text style={styles.heroEyebrow}>A CLEAR MIND STARTS HERE</Text>
              <View style={styles.heroSparkle}><Text style={styles.sparkle}>✳</Text></View>
            </View>
            <Text style={styles.heroTitle}>Make room for{ '\n' }what matters.</Text>
            <Text style={styles.heroCaption}>Small steps, steady days.</Text>
            <View style={styles.heroProgressRow}>
              <View style={styles.progressTrack}><View style={styles.progressFill} /></View>
              <Text style={styles.progressText}>1 OF 3</Text>
            </View>
          </View>

          <View style={styles.sectionHeading}>
            <View>
              <Text style={styles.sectionTitle}>Your tasks</Text>
              <Text style={styles.sectionSubtitle}>A little progress goes a long way</Text>
            </View>
            <View style={styles.countPill}><Text style={styles.countText}>03</Text></View>
          </View>

          <View style={styles.addTaskCard}>
            <View style={styles.addIcon}><Text style={styles.plus}>+</Text></View>
            <Text style={styles.addTaskPlaceholder}>What needs your attention?</Text>
            <View style={styles.addAction}><Text style={styles.addArrow}>↗</Text></View>
          </View>

          <View style={styles.taskList}>
            <View style={styles.taskRow}>
              <View style={styles.taskCheck} />
              <View style={styles.taskCopy}>
                <Text style={styles.taskTitle}>Plan the week ahead</Text>
                <Text style={styles.taskMeta}>PERSONAL · HIGH PRIORITY</Text>
              </View>
              <View style={styles.priorityDot} />
            </View>
            <View style={styles.taskDivider} />
            <View style={styles.taskRow}>
              <View style={styles.taskCheck} />
              <View style={styles.taskCopy}>
                <Text style={styles.taskTitle}>Take a mindful walk</Text>
                <Text style={styles.taskMeta}>WELLBEING · 20 MIN</Text>
              </View>
              <View style={styles.taskMore}><Text style={styles.moreDots}>···</Text></View>
            </View>
            <View style={styles.taskDivider} />
            <View style={styles.taskRow}>
              <View style={styles.taskCheckDone}><Text style={styles.checkTick}>✓</Text></View>
              <View style={styles.taskCopy}>
                <Text style={styles.taskTitleDone}>Drink a glass of water</Text>
                <Text style={styles.taskMeta}>HEALTH · COMPLETED</Text>
              </View>
              <View style={styles.taskMore}><Text style={styles.moreDots}>···</Text></View>
            </View>
          </View>

          <View style={styles.bottomNote}>
            <View style={styles.noteLine} />
            <Text style={styles.noteText}>ONE THING AT A TIME</Text>
            <View style={styles.noteLine} />
          </View>
        </ScrollView>
        <BottomNavigation />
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
  },
  brandLockup: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandMark: {
    width: 36,
    height: 36,
    borderRadius: 13,
    backgroundColor: ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: { color: ink, fontSize: 21, fontFamily: 'JosefinSans_600SemiBold', letterSpacing: -0.5, paddingTop: 3 },
  settingsButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: '#F0F0ED',
  },
  content: { paddingHorizontal: 25, paddingTop: 22, paddingBottom: 32 },
  eyebrow: { fontSize: 9, letterSpacing: 2.05, color: muted, fontFamily: 'JosefinSans_600SemiBold', marginBottom: 13 },
  pageTitle: { color: ink, fontSize: 38, lineHeight: 44, letterSpacing: -1.2, fontFamily: 'JosefinSans_600SemiBold' },
  dateLine: { color: '#989793', fontSize: 10, letterSpacing: 1.5, fontFamily: 'JosefinSans_600SemiBold', marginTop: 5 },
  heroCard: {
    backgroundColor: '#20201F',
    borderRadius: 23,
    marginTop: 25,
    paddingHorizontal: 22,
    paddingTop: 20,
    paddingBottom: 18,
    minHeight: 198,
    overflow: 'hidden',
  },
  heroTopLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroEyebrow: { fontSize: 8, letterSpacing: 1.55, fontFamily: 'JosefinSans_600SemiBold', color: '#B8B7B3' },
  heroSparkle: { width: 27, height: 27, borderRadius: 10, backgroundColor: '#353533', alignItems: 'center', justifyContent: 'center' },
  sparkle: { color: '#EAE9E5', fontSize: 16 },
  heroTitle: { fontSize: 28, lineHeight: 32, letterSpacing: -0.6, fontFamily: 'JosefinSans_500Medium', color: '#F8F8F6', marginTop: 12 },
  heroCaption: { fontSize: 12, color: '#B4B3AF', fontFamily: 'JosefinSans_300Light', marginTop: 5 },
  heroProgressRow: { flexDirection: 'row', alignItems: 'center', gap: 11, marginTop: 17 },
  progressTrack: { flex: 1, height: 3, borderRadius: 2, backgroundColor: '#484846' },
  progressFill: { width: '34%', height: 3, borderRadius: 2, backgroundColor: '#F4F3EF' },
  progressText: { color: '#D0CFCA', fontFamily: 'JosefinSans_600SemiBold', fontSize: 8, letterSpacing: 1.1 },
  sectionHeading: { marginTop: 29, marginBottom: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { color: ink, fontSize: 21, letterSpacing: -0.4, fontFamily: 'JosefinSans_600SemiBold' },
  sectionSubtitle: { color: muted, fontSize: 11, fontFamily: 'JosefinSans_300Light', marginTop: 4 },
  countPill: { width: 32, height: 28, borderRadius: 10, backgroundColor: '#EFEFEB', alignItems: 'center', justifyContent: 'center' },
  countText: { color: '#555451', fontSize: 10, letterSpacing: 0.7, fontFamily: 'JosefinSans_600SemiBold' },
  addTaskCard: {
    height: 58,
    borderWidth: 1,
    borderColor: '#E7E6E1',
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 11,
  },
  addIcon: { width: 34, height: 34, borderRadius: 12, backgroundColor: ink, alignItems: 'center', justifyContent: 'center' },
  plus: { color: '#FFFFFF', fontSize: 23, lineHeight: 25, fontFamily: 'JosefinSans_300Light' },
  addTaskPlaceholder: { flex: 1, color: '#A5A49F', fontSize: 12, fontFamily: 'JosefinSans_300Light', marginLeft: 11 },
  addAction: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  addArrow: { color: '#8A8985', fontSize: 17 },
  taskList: { backgroundColor: '#FFFFFF', borderRadius: 18, marginTop: 12, paddingHorizontal: 15, borderWidth: 1, borderColor: '#EEEDE9' },
  taskRow: { minHeight: 67, flexDirection: 'row', alignItems: 'center' },
  taskCheck: { width: 19, height: 19, borderWidth: 1.2, borderColor: '#C7C6C1', borderRadius: 7 },
  taskCheckDone: { width: 19, height: 19, backgroundColor: ink, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  checkTick: { color: '#FFFFFF', fontSize: 12, lineHeight: 14, fontFamily: 'JosefinSans_600SemiBold' },
  taskCopy: { flex: 1, marginLeft: 12 },
  taskTitle: { fontSize: 13, color: '#292928', fontFamily: 'JosefinSans_500Medium' },
  taskTitleDone: { fontSize: 13, color: '#9B9A96', textDecorationLine: 'line-through', fontFamily: 'JosefinSans_400Regular' },
  taskMeta: { fontSize: 8, letterSpacing: 1, color: '#A1A09B', fontFamily: 'JosefinSans_600SemiBold', marginTop: 6 },
  priorityDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: ink, marginRight: 4 },
  taskMore: { width: 23, alignItems: 'flex-end' },
  moreDots: { color: '#A4A39F', fontSize: 18, lineHeight: 19, letterSpacing: 1 },
  taskDivider: { height: 1, backgroundColor: '#F0EFEC', marginLeft: 31 },
  bottomNote: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 11, marginTop: 24 },
  noteLine: { width: 25, height: 1, backgroundColor: '#DDDCD7' },
  noteText: { color: '#AAA9A4', fontSize: 8, letterSpacing: 1.7, fontFamily: 'JosefinSans_600SemiBold' },
  bottomNav: {
    height: 72,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 6,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#ECEBE7',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  navItem: { width: 68, height: 53, alignItems: 'center', justifyContent: 'center', gap: 4 },
  navLabel: { color: '#969590', fontSize: 9, letterSpacing: 0.2, fontFamily: 'JosefinSans_400Regular' },
  navLabelActive: { color: ink, fontFamily: 'JosefinSans_600SemiBold' },
});
