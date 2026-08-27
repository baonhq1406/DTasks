import { useCallback, useMemo, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { addHours, format, isBefore } from 'date-fns';
import DateTimePicker from '@react-native-community/datetimepicker';
import { vi } from 'date-fns/locale';
import { ActivityIndicator, Button, Checkbox, Chip, Divider, FAB, Icon, IconButton, Snackbar, Text, TextInput, useTheme } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTaskStore } from '../src/presentation/taskStore';
import { useTaskUseCases } from '../src/presentation/useTaskUseCases';
import { DateTimeField } from '../src/presentation/components/DateTimeField';

type RepeatMode = 'none' | 'daily' | 'monthly' | 'weekly';
const weekdayOptions = [
  { label: 'T2', value: 'MO' }, { label: 'T3', value: 'TU' }, { label: 'T4', value: 'WE' },
  { label: 'T5', value: 'TH' }, { label: 'T6', value: 'FR' }, { label: 'T7', value: 'SA' }, { label: 'CN', value: 'SU' },
];
const recurrenceLabel = (rule: string): string => {
  if (rule.includes('FREQ=DAILY')) return 'Hằng ngày';
  if (rule.includes('FREQ=MONTHLY')) return 'Hằng tháng';
  const days = rule.match(/BYDAY=([^;]+)/)?.[1];
  return days ? `Hằng tuần: ${days}` : 'Lặp lại';
};

export default function TodayScreen() {
  const api = useTaskUseCases();
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const { tasks, loading, error, loadToday, toggle, toggleImportant } = useTaskStore();
  const [quickAddVisible, setQuickAddVisible] = useState(false);
  const [quickTitle, setQuickTitle] = useState('');
  const [quickDate, setQuickDate] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('none');
  const [weekdays, setWeekdays] = useState<string[]>([]);
  const [showRepeatOptions, setShowRepeatOptions] = useState(false);
  const [quickReminder, setQuickReminder] = useState<Date | null>(null);
  const [showReminderOptions, setShowReminderOptions] = useState(false);
  const [quickImportant, setQuickImportant] = useState(false);
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useFocusEffect(useCallback(() => { void loadToday(api); }, [api, loadToday]));
  const orderedTasks = useMemo(() => [...tasks].sort((a, b) => Number(a.status === 'completed') - Number(b.status === 'completed')), [tasks]);
  const completed = useMemo(() => tasks.filter((task) => task.status === 'completed').length, [tasks]);
  const closeQuickAdd = () => {
    setQuickAddVisible(false);
    setQuickTitle('');
    setQuickDate(null);
    setShowDatePicker(false);
    setRepeatMode('none');
    setWeekdays([]);
    setShowRepeatOptions(false);
    setQuickReminder(null);
    setShowReminderOptions(false);
    setQuickImportant(false);
  };
  const saveQuickTask = async () => {
    if (!quickTitle.trim() || saving) return;
    const now = new Date();
    const recurrenceRule = repeatMode === 'daily' ? 'FREQ=DAILY'
      : repeatMode === 'monthly' ? 'FREQ=MONTHLY'
      : repeatMode === 'weekly' && weekdays.length ? `FREQ=WEEKLY;BYDAY=${weekdays.join(',')}` : null;
    if (repeatMode === 'weekly' && weekdays.length === 0) {
      useTaskStore.setState({ error: 'Hãy chọn ít nhất một ngày trong tuần.' });
      return;
    }
    if (quickReminder && quickReminder <= now) {
      useTaskStore.setState({ error: 'Thời gian nhắc phải ở tương lai.' });
      return;
    }
    setSaving(true);
    try {
      await api.create({
        title: quickTitle,
        description: null,
        priority: quickImportant ? 4 : 2,
        scheduledStart: (quickDate ?? (recurrenceRule ? now : null))?.toISOString() ?? null,
        scheduledEnd: null,
        deadline: null,
        recurrenceRule,
      }, quickReminder?.toISOString() ?? null);
      closeQuickAdd();
      await loadToday(api);
      setSuccessMessage('Đã thêm công việc.');
    } catch {
      useTaskStore.setState({ error: 'Không thể thêm công việc.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.colors.background }]} edges={['top', 'bottom']}> 
      <View style={[styles.shell, width >= 720 && styles.wideShell]}>
        <View style={styles.topBar}>
          <IconButton icon="menu" accessibilityLabel="Mở trình đơn" />
          <Text variant="titleLarge" style={styles.appTitle}>DTasks</Text>
          <View style={[styles.avatar, { backgroundColor: theme.colors.primaryContainer }]}><Text style={{ color: theme.colors.onPrimaryContainer }}>D</Text></View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabScroller} contentContainerStyle={styles.tabs}>
          <View style={styles.activeTab}>
            <Icon source="format-list-bulleted" size={18} color={theme.colors.primary} />
            <Text variant="labelLarge" style={{ color: theme.colors.primary }}>Công việc của tôi</Text>
            <Icon source="chevron-down" size={16} color={theme.colors.primary} />
          </View>
        </ScrollView>

        <View style={styles.heading}>
          <Text variant="headlineSmall" style={styles.headingTitle}>Việc hôm nay</Text>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            {format(new Date(), "EEEE, d 'tháng' M", { locale: vi })}
          </Text>
        </View>

        {loading ? <ActivityIndicator style={styles.loading} /> : (
          <FlatList
            data={orderedTasks}
            keyExtractor={(item) => item.id}
            style={[styles.listSurface, orderedTasks.length === 0 && styles.emptySurface, { backgroundColor: theme.colors.surfaceVariant }]}
            contentContainerStyle={[styles.listContent, orderedTasks.length === 0 && styles.emptyList]}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={(
              <View style={styles.empty}>
                <Icon source="check" size={36} color={theme.colors.outline} />
                <Text variant="titleMedium" style={styles.emptyTitle}>Bạn đã hoàn tất mọi việc</Text>
                <Text variant="bodyMedium" style={[styles.emptyCopy, { color: theme.colors.onSurfaceVariant }]}>Thêm công việc để bắt đầu ngày mới.</Text>
              </View>
            )}
            ListFooterComponent={completed > 0 ? (
              <View style={styles.completedFooter}>
                <Icon source="chevron-down" size={18} color={theme.colors.onSurfaceVariant} />
                <Text variant="labelLarge" style={{ color: theme.colors.onSurfaceVariant }}>Đã hoàn thành ({completed})</Text>
              </View>
            ) : null}
            renderItem={({ item, index }) => {
              const overdue = Boolean(item.deadline && item.status !== 'completed' && isBefore(new Date(item.deadline), new Date()));
              const beginsCompleted = item.status === 'completed' && orderedTasks[index - 1]?.status !== 'completed';
              return (
                <View>
                  {beginsCompleted && <View style={styles.completedLabel}><Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>ĐÃ HOÀN THÀNH</Text></View>}
                  <View style={styles.task} accessible accessibilityLabel={`${item.title}, ${item.status === 'completed' ? 'đã hoàn thành' : 'chưa hoàn thành'}`}>
                    <Checkbox status={item.status === 'completed' ? 'checked' : 'unchecked'} onPress={() => void toggle(api, item)} />
                    <View style={styles.taskText}>
                      <Text variant="bodyLarge" style={[styles.taskTitle, item.status === 'completed' && styles.done]}>{item.title}</Text>
                      <View style={styles.metaRow}>
                        {item.scheduledStart && <Text variant="bodySmall" style={{ color: theme.colors.primary }}>{format(new Date(item.scheduledStart), 'HH:mm')}</Text>}
                        {item.deadline && <Text variant="bodySmall" style={{ color: overdue ? theme.colors.error : theme.colors.onSurfaceVariant }}>
                          {overdue ? 'Quá hạn' : `Hạn ${format(new Date(item.deadline), 'dd/MM')}`}
                        </Text>}
                        {item.recurrenceRule && <View style={styles.repeatMeta}>
                          <Icon source="repeat" size={13} color={theme.colors.onSurfaceVariant} />
                          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>{recurrenceLabel(item.recurrenceRule)}</Text>
                        </View>}
                      </View>
                    </View>
                    <IconButton
                      icon={item.priority === 4 ? 'star' : 'star-outline'}
                      size={20}
                      iconColor={item.priority === 4 ? theme.colors.primary : theme.colors.outline}
                      accessibilityLabel={item.priority === 4 ? 'Bỏ đánh dấu quan trọng' : 'Đánh dấu quan trọng'}
                      onPress={() => void toggleImportant(api, item)}
                    />
                  </View>
                  {index < orderedTasks.length - 1 && <Divider style={styles.divider} />}
                </View>
              );
            }}
          />
        )}

        <FAB
          icon="plus"
          size="medium"
          color={theme.colors.onPrimary}
          style={[styles.fab, { backgroundColor: theme.colors.primary }]}
          onPress={() => setQuickAddVisible(true)}
          accessibilityLabel="Thêm công việc mới"
        />
      </View>
      <Snackbar visible={Boolean(error)} onDismiss={() => useTaskStore.setState({ error: null })}
        action={{ label: 'Thử lại', onPress: () => void loadToday(api) }}>{error}</Snackbar>
      <Snackbar visible={Boolean(successMessage)} duration={2200} onDismiss={() => setSuccessMessage(null)}>
        {successMessage}
      </Snackbar>
      <Modal visible={quickAddVisible} transparent animationType="fade" statusBarTranslucent onRequestClose={closeQuickAdd}>
        <KeyboardAvoidingView style={styles.modalRoot} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <Pressable style={styles.backdrop} onPress={closeQuickAdd} />
          <View style={[styles.quickSheet, { backgroundColor: theme.colors.surface }]}> 
            <TextInput
              autoFocus
              mode="flat"
              placeholder="Công việc mới"
              value={quickTitle}
              onChangeText={setQuickTitle}
              maxLength={160}
              underlineColor="transparent"
              activeUnderlineColor="transparent"
              style={[styles.quickInput, { backgroundColor: theme.colors.surface }]}
              returnKeyType="done"
              onSubmitEditing={() => void saveQuickTask()}
            />
            <View style={styles.quickChips}>
              {quickDate && <Chip compact icon="calendar" onClose={() => setQuickDate(null)}>{format(quickDate, 'dd/MM/yyyy')}</Chip>}
              {repeatMode !== 'none' && <Chip compact icon="repeat" onClose={() => { setRepeatMode('none'); setWeekdays([]); }}>
                {repeatMode === 'daily' ? 'Hằng ngày' : repeatMode === 'monthly' ? 'Hằng tháng' : weekdays.join(', ')}
              </Chip>}
              {quickReminder && <Chip compact icon="bell-outline" onClose={() => setQuickReminder(null)}>Nhắc {format(quickReminder, 'dd/MM HH:mm')}</Chip>}
              {quickImportant && <Chip compact icon="star" onClose={() => setQuickImportant(false)}>Quan trọng</Chip>}
            </View>
            {showDatePicker && <DateTimePicker value={quickDate ?? new Date()} mode="date" onValueChange={(_event, value) => {
              setShowDatePicker(Platform.OS === 'ios');
              setQuickDate(value);
            }} onDismiss={() => setShowDatePicker(false)} />}
            {showRepeatOptions && <View style={styles.optionPanel}>
              <Text variant="labelLarge">Lặp lại</Text>
              <View style={styles.optionChips}>
                <Chip selected={repeatMode === 'none'} onPress={() => { setRepeatMode('none'); setWeekdays([]); }}>Không lặp</Chip>
                <Chip selected={repeatMode === 'daily'} onPress={() => setRepeatMode('daily')}>Hằng ngày</Chip>
                <Chip selected={repeatMode === 'monthly'} onPress={() => setRepeatMode('monthly')}>Hằng tháng</Chip>
                <Chip selected={repeatMode === 'weekly'} onPress={() => setRepeatMode('weekly')}>Theo thứ</Chip>
              </View>
              {repeatMode === 'weekly' && <View style={styles.weekdays}>
                {weekdayOptions.map((day) => <Chip key={day.value} compact selected={weekdays.includes(day.value)} onPress={() => {
                  setWeekdays((current) => current.includes(day.value) ? current.filter((value) => value !== day.value) : [...current, day.value]);
                }}>{day.label}</Chip>)}
              </View>}
            </View>}
            {showReminderOptions && <View style={styles.optionPanel}>
              <DateTimeField label="Thời gian nhắc" value={quickReminder ?? addHours(new Date(), 1)} onChange={setQuickReminder} />
            </View>}
            <View style={styles.quickActions}>
              <View style={styles.quickTools}>
                <IconButton icon="calendar-outline" selected={Boolean(quickDate)} accessibilityLabel="Chọn ngày"
                  onPress={() => { setShowDatePicker(true); setShowRepeatOptions(false); setShowReminderOptions(false); }} />
                <IconButton icon="repeat" selected={repeatMode !== 'none'} accessibilityLabel="Chọn lặp lại"
                  onPress={() => { setShowRepeatOptions((value) => !value); setShowReminderOptions(false); setShowDatePicker(false); }} />
                <IconButton icon={quickReminder ? 'bell' : 'bell-outline'} selected={Boolean(quickReminder)} accessibilityLabel="Chọn thời gian nhắc"
                  onPress={() => { setQuickReminder((value) => value ?? addHours(new Date(), 1)); setShowReminderOptions((value) => !value); setShowRepeatOptions(false); setShowDatePicker(false); }} />
                <IconButton icon={quickImportant ? 'star' : 'star-outline'} selected={quickImportant} accessibilityLabel="Đánh dấu quan trọng"
                  onPress={() => setQuickImportant((value) => !value)} />
              </View>
              <Button mode="text" loading={saving} disabled={!quickTitle.trim() || saving} onPress={() => void saveQuickTask()}>Lưu</Button>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 }, shell: { flex: 1, width: '100%', alignSelf: 'center', paddingBottom: 76 }, wideShell: { maxWidth: 760 },
  topBar: { minHeight: 64, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  appTitle: { fontWeight: '600' }, avatar: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  tabScroller: { flexGrow: 0, flexShrink: 0, height: 52 },
  tabs: { height: 52, paddingHorizontal: 16, alignItems: 'center' },
  activeTab: { height: 40, paddingHorizontal: 14, borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 7, borderWidth: 1, borderColor: '#A8C7FA' },
  heading: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 14 }, headingTitle: { fontWeight: '600', marginBottom: 3 }, loading: { flex: 1 },
  listSurface: { flex: 1, marginHorizontal: 12, borderRadius: 20 }, emptySurface: { flex: 0, height: 250 },
  listContent: { paddingVertical: 6 }, emptyList: { flexGrow: 1, justifyContent: 'center' },
  empty: { alignItems: 'center', paddingHorizontal: 28, paddingBottom: 22 }, emptyTitle: { fontWeight: '600', marginTop: 14 },
  emptyCopy: { textAlign: 'center', marginTop: 6 }, task: { minHeight: 72, flexDirection: 'row', alignItems: 'center', paddingLeft: 8, paddingRight: 2, paddingVertical: 7 },
  taskText: { flex: 1, gap: 5 }, taskTitle: { fontWeight: '500' }, metaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10 },
  repeatMeta: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  divider: { marginLeft: 48 }, done: { textDecorationLine: 'line-through', opacity: 0.55 }, completedLabel: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 4 },
  completedFooter: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 14 },
  fab: { position: 'absolute', right: 20, bottom: 16, width: 56, height: 56, borderRadius: 16 },
  modalRoot: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(15,23,42,0.18)' },
  quickSheet: {
    marginHorizontal: 12,
    marginBottom: 12,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
  },
  quickInput: { fontSize: 18, minHeight: 64 }, quickChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 4 },
  optionPanel: { gap: 10, paddingHorizontal: 6, paddingVertical: 10 }, optionChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  weekdays: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  quickActions: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  quickTools: { flexDirection: 'row', alignItems: 'center' },
});
