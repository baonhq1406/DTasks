import { Platform } from 'react-native';
import type { ReminderScheduler } from '../../domain/reminderScheduler';

export class ExpoReminderScheduler implements ReminderScheduler {
  async schedule(taskId: string, title: string, reminderAt: string): Promise<string> {
    if (Platform.OS === 'web') return 'web-notification-unavailable';

    // Expo Go Android throws while evaluating expo-notifications. Loading it only
    // when a reminder is requested keeps the rest of the offline app available.
    const Notifications = await import('expo-notifications');
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });

    const permission = await Notifications.getPermissionsAsync();
    const granted = permission.granted ? permission : await Notifications.requestPermissionsAsync();
    if (!granted.granted) throw new Error('notification-permission-denied');

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('task-reminders', {
        name: 'Nhắc công việc',
        importance: Notifications.AndroidImportance.HIGH,
        sound: 'default',
      });
    }

    return Notifications.scheduleNotificationAsync({
      content: { title: 'Đến giờ làm việc', body: title, sound: 'default', data: { taskId } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(reminderAt),
        channelId: 'task-reminders',
      },
    });
  }
}
