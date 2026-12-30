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
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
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
type Task = { id: string; title: string; completed: boolean; date: string };

const minimumTaskDate = new Date(2027, 0, 1);
const starterTasks: Task[] = [
  { id: 'plan-week', title: 'Plan the week ahead', completed: false, date: '2027-01-01' },
  { id: 'mindful-walk', title: 'Take a mindful walk', completed: false, date: '2027-01-01' },
  { id: 'drink-water', title: 'Drink a glass of water', completed: true, date: '2027-01-01' },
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

function AddTaskButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Add task"
      onPress={onPress}
      style={styles.addTaskButton}
    >
      <Svg width={34} height={34} viewBox="0 0 30 30" fill="none">
        <Path d="M15 6.5v17M6.5 15h17" stroke="#FFFFFF" strokeWidth="2.15" strokeLinecap="round" />
      </Svg>
    </Pressable>
  );
}

function TaskMenu({ onPress, buttonRef }: { onPress: () => void; buttonRef?: (instance: View | null) => void }) {
  return (
    <Pressable ref={buttonRef} accessibilityRole="button" accessibilityLabel="Task options" onPress={onPress} style={styles.taskMore}>
      <Svg width={20} height={20} viewBox="0 0 20 20" fill="none">
        <Circle cx="10" cy="4.5" r="1.15" fill="#888782" />
        <Circle cx="10" cy="10" r="1.15" fill="#888782" />
        <Circle cx="10" cy="15.5" r="1.15" fill="#888782" />
      </Svg>
    </Pressable>
  );
}

function DateSelector({
  selectedDate,
  onSelect,
}: {
  selectedDate: Date;
  onSelect: (date: Date) => void;
}) {
  const lastDateAtStart = addDays(minimumTaskDate, 2);
  const startDate = selectedDate <= lastDateAtStart ? minimumTaskDate : addDays(selectedDate, -2);
  const dates = [0, 1, 2, 3, 4].map((offset) => addDays(startDate, offset));
  const previousDisabled = selectedDate <= minimumTaskDate;
  const selectedIndex = Math.max(0, dates.findIndex((date) => getDateKey(date) === getDateKey(selectedDate)));
  const sliderPosition = useRef(new Animated.Value(selectedIndex * 46)).current;
  const dateDragOffset = useRef(new Animated.Value(0)).current;
  const dateScaleValues = useRef(new Map<string, Animated.Value>());
  const dateScaleForIndex = (index: number) => {
    const distance = Math.abs(index - selectedIndex);
    const targetScale = distance === 0 ? 1.16 : distance === 1 ? 1.06 : 0.9;
    const key = getDateKey(dates[index]);
    let scale = dateScaleValues.current.get(key);
    if (!scale) {
      scale = new Animated.Value(targetScale);
      dateScaleValues.current.set(key, scale);
    }
    return scale;
  };
  const gestureState = useRef({ selectedDate, onSelect });
  gestureState.current = { selectedDate, onSelect };
  const datePanResponder = useRef<ReturnType<typeof PanResponder.create> | null>(null);
  if (!datePanResponder.current) {
    datePanResponder.current = PanResponder.create({
      onMoveShouldSetPanResponder: (_event, gesture) =>
        Math.abs(gesture.dx) > 10 && Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.2,
      onPanResponderGrant: () => {
        dateDragOffset.stopAnimation();
        dateDragOffset.setValue(0);
      },
      onPanResponderMove: (_event, gesture) => {
        dateDragOffset.setValue(Math.max(-230, Math.min(230, gesture.dx)));
      },
      onPanResponderRelease: (_event, gesture) => {
        if (Math.abs(gesture.dx) < 12) {
          Animated.spring(dateDragOffset, { toValue: 0, useNativeDriver: true, speed: 22, bounciness: 5 }).start();
          return;
        }
        const distanceSteps = Math.round(Math.abs(gesture.dx) / 42);
        const speedSteps = Math.floor(Math.abs(gesture.vx) * 1.5);
        const steps = Math.min(31, Math.max(1, distanceSteps + speedSteps));
        const direction = gesture.dx < 0 ? 1 : -1;
        const nextDate = addDays(gestureState.current.selectedDate, direction * steps);
        const boundedDate = nextDate < minimumTaskDate ? minimumTaskDate : nextDate;
        const previousDate = gestureState.current.selectedDate;
        const actualSteps = Math.round((Date.UTC(boundedDate.getFullYear(), boundedDate.getMonth(), boundedDate.getDate())
          - Date.UTC(previousDate.getFullYear(), previousDate.getMonth(), previousDate.getDate())) / 86400000);
        Animated.timing(dateDragOffset, {
          toValue: Math.max(-230, Math.min(230, -actualSteps * 46)),
          duration: 180,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }).start(({ finished }) => {
          if (!finished || actualSteps === 0) {
            dateDragOffset.setValue(0);
            return;
          }
          gestureState.current.onSelect(boundedDate);
          requestAnimationFrame(() => dateDragOffset.setValue(0));
        });
      },
      onPanResponderTerminate: () => {
        Animated.spring(dateDragOffset, { toValue: 0, useNativeDriver: true, speed: 22, bounciness: 5 }).start();
      },
    });
  }

  useEffect(() => {
    Animated.timing(sliderPosition, {
      toValue: selectedIndex * 46,
      duration: 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [selectedIndex, sliderPosition]);

  useEffect(() => {
    Animated.parallel(dates.map((date, index) => {
      const scale = dateScaleForIndex(index);
      const distance = Math.abs(index - selectedIndex);
      return Animated.spring(scale, {
        toValue: distance === 0 ? 1.16 : distance === 1 ? 1.06 : 0.9,
        useNativeDriver: true,
        speed: 18,
        bounciness: 4,
      });
    })).start();
    const currentKeys = new Set(dates.map(getDateKey));
    for (const key of dateScaleValues.current.keys()) {
      if (!currentKeys.has(key)) dateScaleValues.current.delete(key);
    }
  }, [selectedIndex, startDate.getTime()]);

  return (
    <View style={styles.dateSelector}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Previous day"
        disabled={previousDisabled}
        onPress={() => onSelect(addDays(selectedDate, -1))}
        style={[styles.dateArrow, previousDisabled && styles.dateArrowDisabled]}
      >
        <Svg width={18} height={18} viewBox="0 0 20 20" fill="none">
          <Path d="m12.5 4.5-5.5 5.5 5.5 5.5" stroke={ink} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </Pressable>
      <View style={styles.dateChoices} {...datePanResponder.current!.panHandlers}>
        <Animated.View style={[styles.dateTrack, { transform: [{ translateX: dateDragOffset }] }]}>
          <Animated.View
            pointerEvents="none"
            style={[styles.dateSelectionPill, { transform: [{ translateX: sliderPosition }] }]}
          />
          {dates.map((date, index) => {
            const selected = getDateKey(date) === getDateKey(selectedDate);
            const dateScale = dateScaleForIndex(index);
            return (
              <Pressable
                key={getDateKey(date)}
                accessibilityRole="button"
                accessibilityLabel={`Select day ${String(date.getDate()).padStart(2, '0')}`}
                accessibilityState={{ selected }}
                onPress={() => onSelect(date)}
                style={styles.dateButton}
              >
                <Animated.Text style={[styles.dateText, selected && styles.dateTextSelected, { transform: [{ scale: dateScale }] }]}>
                  {String(date.getDate()).padStart(2, '0')}
                </Animated.Text>
              </Pressable>
            );
          })}
        </Animated.View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Next day"
        onPress={() => onSelect(addDays(selectedDate, 1))}
        style={styles.dateArrow}
      >
        <Svg width={18} height={18} viewBox="0 0 20 20" fill="none">
          <Path d="m7.5 4.5 5.5 5.5-5.5 5.5" stroke={ink} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </Pressable>
    </View>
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
        <AddTaskButton onPress={onAddTask} />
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
  const [tasks, setTasks] = useState<Task[]>(starterTasks);
  const [selectedDate, setSelectedDate] = useState(minimumTaskDate);
  const [taskModalMode, setTaskModalMode] = useState<'closed' | 'editor'>('closed');
  const [taskModalTaskId, setTaskModalTaskId] = useState<string | null>(null);
  const [openTaskMenuId, setOpenTaskMenuId] = useState<string | null>(null);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [taskEditorTitle, setTaskEditorTitle] = useState('');
  const taskMenuButtonRef = useRef<View | null>(null);
  const taskPopoverRef = useRef<View | null>(null);
  const [taskMenuBounds, setTaskMenuBounds] = useState<{
    button: { x: number; y: number; width: number; height: number };
    popover: { x: number; y: number; width: number; height: number };
  } | null>(null);
  const selectedMenuTask = tasks.find((task) => task.id === taskModalTaskId);
  const visibleTasks = tasks.filter((task) => task.date === getDateKey(selectedDate));
  const taskCountLabel = `${visibleTasks.length} ${visibleTasks.length === 1 ? 'task' : 'tasks'}`;
  const [fontsLoaded] = useFonts({
    JosefinSans_300Light,
    JosefinSans_400Regular,
    JosefinSans_500Medium,
    JosefinSans_600SemiBold,
    JosefinSans_700Bold,
  });

  useEffect(() => {
    if (!openTaskMenuId) {
      setTaskMenuBounds(null);
      return;
    }
    const frame = requestAnimationFrame(() => {
      taskMenuButtonRef.current?.measureInWindow((x, y, width, height) => {
        const button = { x, y, width, height };
        taskPopoverRef.current?.measureInWindow((popoverX, popoverY, popoverWidth, popoverHeight) => {
          setTaskMenuBounds({
            button,
            popover: { x: popoverX, y: popoverY, width: popoverWidth, height: popoverHeight },
          });
        });
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [openTaskMenuId]);

  if (!fontsLoaded) {
    return <View style={styles.loadingScreen} />;
  }

  const closeTaskModal = () => {
    setTaskModalMode('closed');
    setTaskModalTaskId(null);
    setEditingTaskId(null);
    setTaskEditorTitle('');
  };

  const openNewTask = () => {
    setTaskModalTaskId(null);
    setEditingTaskId(null);
    setTaskEditorTitle('');
    setTaskModalMode('editor');
  };

  const openTaskMenu = (task: Task) => {
    const isAlreadyOpen = openTaskMenuId === task.id;
    setTaskModalTaskId(isAlreadyOpen ? null : task.id);
    setOpenTaskMenuId(isAlreadyOpen ? null : task.id);
  };

  const dismissTaskMenuOutside = (event: { nativeEvent: { pageX: number; pageY: number } }) => {
    if (!openTaskMenuId || !taskMenuBounds) return;
    const { pageX, pageY } = event.nativeEvent;
    const isInside = (bounds: { x: number; y: number; width: number; height: number }) =>
      pageX >= bounds.x && pageX <= bounds.x + bounds.width && pageY >= bounds.y && pageY <= bounds.y + bounds.height;
    if (!isInside(taskMenuBounds.button) && !isInside(taskMenuBounds.popover)) {
      setOpenTaskMenuId(null);
      setTaskModalTaskId(null);
    }
  };

  const editSelectedTask = () => {
    if (!selectedMenuTask) return;
    setEditingTaskId(selectedMenuTask.id);
    setTaskEditorTitle(selectedMenuTask.title);
    setOpenTaskMenuId(null);
    setTaskModalMode('editor');
  };

  const saveTask = () => {
    const title = taskEditorTitle.trim();
    if (!title) return;
    if (editingTaskId) {
      setTasks((currentTasks) => currentTasks.map((task) => task.id === editingTaskId ? { ...task, title } : task));
    } else {
      setTasks((currentTasks) => [
        { id: `${Date.now()}`, title, completed: false, date: getDateKey(selectedDate) },
        ...currentTasks,
      ]);
    }
    setActiveTab('home');
    closeTaskModal();
  };

  const deleteSelectedTask = () => {
    if (!taskModalTaskId) return;
    setTasks((currentTasks) => currentTasks.filter((task) => task.id !== taskModalTaskId));
    setTaskModalTaskId(null);
    setOpenTaskMenuId(null);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={paper} />
      <View style={styles.screen} onTouchStartCapture={dismissTaskMenuOutside}>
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
            <DateSelector selectedDate={selectedDate} onSelect={setSelectedDate} />
            <View style={styles.sectionHeading}>
              <View>
                <Text style={styles.sectionTitle}>Your tasks</Text>
              </View>
            </View>

            <View style={styles.taskList}>
              <View style={styles.taskListHeader}>
                <Text style={styles.countText}>{taskCountLabel}</Text>
              </View>
              {visibleTasks.map((task, index) => (
                <View key={task.id}>
                  <View style={[styles.taskRow, openTaskMenuId === task.id && styles.taskRowOpen]}>
                    <TaskCheck checked={task.completed} />
                    <View style={styles.taskCopy}>
                      <Text style={task.completed ? styles.taskTitleDone : styles.taskTitle}>{task.title}</Text>
                    </View>
                    <View style={styles.taskActions}>
                      <TaskMenu
                        buttonRef={openTaskMenuId === task.id ? (instance) => { taskMenuButtonRef.current = instance; } : undefined}
                        onPress={() => openTaskMenu(task)}
                      />
                      {openTaskMenuId === task.id && (
                        <View ref={taskPopoverRef} style={styles.taskPopover}>
                          <Pressable accessibilityRole="button" onPress={editSelectedTask} style={styles.taskPopoverItem}>
                            <View style={styles.taskPopoverIcon}>
                              <Svg width={16} height={16} viewBox="0 0 20 20" fill="none">
                                <Path d="m4 13.9-.7 3 3-.7L16.1 6.4a1.7 1.7 0 0 0-2.4-2.4L4 13.9Z" stroke="#383835" strokeWidth="1.45" strokeLinejoin="round" />
                                <Path d="m12.7 5 2.4 2.4" stroke="#383835" strokeWidth="1.45" />
                              </Svg>
                            </View>
                            <Text style={styles.taskOptionText}>Edit</Text>
                          </Pressable>
                          <Pressable accessibilityRole="button" onPress={deleteSelectedTask} style={[styles.taskPopoverItem, styles.taskPopoverLastItem]}>
                            <View style={[styles.taskPopoverIcon, styles.deletePopoverIcon]}>
                              <Svg width={16} height={16} viewBox="0 0 20 20" fill="none">
                                <Path d="M4.7 6.2h10.6m-9.4 0 .6 10h7l.6-10M7.5 6.2V4.5h5v1.7m-4 2.4v5.4m3-5.4v5.4" stroke="#A64C49" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
                              </Svg>
                            </View>
                            <Text style={styles.deleteTaskText}>Delete</Text>
                          </Pressable>
                        </View>
                      )}
                    </View>
                  </View>
                  {index < visibleTasks.length - 1 && <View style={styles.taskDivider} />}
                </View>
              ))}
            </View>
          </ScrollView>
        ) : (
          <View style={styles.blankPage} />
        )}
        <BottomNavigation
          activeTab={activeTab}
          onSelect={setActiveTab}
          onAddTask={openNewTask}
        />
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
              <View style={styles.modalCard}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>{editingTaskId ? 'Edit task' : 'New task'}</Text>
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
                      placeholder="Enter a task..."
                      placeholderTextColor="#A5A49F"
                      style={styles.taskInput}
                    />
                    <View style={styles.modalActions}>
                      <Pressable onPress={closeTaskModal} style={styles.cancelButton}>
                        <Text style={styles.cancelButtonText}>Cancel</Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        disabled={!taskEditorTitle.trim()}
                        onPress={saveTask}
                        style={[styles.saveTaskButton, !taskEditorTitle.trim() && styles.saveTaskButtonDisabled]}
                      >
                        <Text style={styles.saveTaskButtonText}>{editingTaskId ? 'Save changes' : 'Add task'}</Text>
                      </Pressable>
                    </View>
                </>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>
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
  dateSelector: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 8 },
  dateArrow: { width: 32, height: 40, alignItems: 'center', justifyContent: 'center' },
  dateArrowDisabled: { opacity: 0.25 },
  dateChoices: { position: 'relative' },
  dateTrack: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dateSelectionPill: { position: 'absolute', left: 0, top: 0, width: 38, height: 38, borderRadius: 19, backgroundColor: ink },
  dateButton: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  dateText: { color: '#777671', fontSize: 14, fontFamily: 'JosefinSans_500Medium' },
  dateTextSelected: { color: '#FFFFFF', fontFamily: 'JosefinSans_600SemiBold' },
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
  taskRowOpen: { zIndex: 20, elevation: 20 },
  taskCopy: { flex: 1, marginLeft: 12 },
  taskTitle: { fontSize: 13, color: '#292928', fontFamily: 'JosefinSans_500Medium' },
  taskTitleDone: { fontSize: 13, color: '#9B9A96', textDecorationLine: 'line-through', fontFamily: 'JosefinSans_400Regular' },
  taskActions: { width: 24, height: 36, alignItems: 'center', justifyContent: 'center', zIndex: 2 },
  taskMore: { width: 24, height: 32, alignItems: 'center', justifyContent: 'center' },
  taskPopover: {
    position: 'absolute',
    top: 34,
    right: 0,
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
  modalActions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 10, marginTop: 16 },
  cancelButton: { minHeight: 46, paddingHorizontal: 15, alignItems: 'center', justifyContent: 'center' },
  cancelButtonText: { color: '#777671', fontSize: 13, fontFamily: 'JosefinSans_500Medium' },
  saveTaskButton: { minHeight: 46, minWidth: 112, paddingHorizontal: 18, borderRadius: 14, backgroundColor: ink, alignItems: 'center', justifyContent: 'center' },
  saveTaskButtonDisabled: { opacity: 0.45 },
  saveTaskButtonText: { color: '#FFFFFF', fontSize: 13, fontFamily: 'JosefinSans_600SemiBold' },
  taskOptionText: { color: ink, fontSize: 14, lineHeight: 18, fontFamily: 'JosefinSans_500Medium' },
  deleteTaskText: { color: '#A64C49', fontSize: 14, lineHeight: 18, fontFamily: 'JosefinSans_500Medium' },
});
