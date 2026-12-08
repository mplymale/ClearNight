import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// Window labels look like "11:10pm – 4:20am" or "12:40 – 4:30am" (the start
// segment can omit am/pm when it matches the end's period). This pulls out
// a real Date for the start, assuming "pm" belongs to tonight and "am"
// belongs to the following morning — true for every window in this app
// since they always represent a single overnight span.
export function parseWindowStartDate(label: string, now: Date = new Date()): Date | null {
  const [startPart, endPart] = label.split('–').map((s) => s.trim());
  if (!startPart) return null;

  const startPeriod = startPart.match(/am|pm/i)?.[0]?.toLowerCase();
  const endPeriod = endPart?.match(/am|pm/i)?.[0]?.toLowerCase();
  const period = startPeriod ?? endPeriod;
  if (!period) return null;

  const timeOnly = startPart.replace(/am|pm/i, '').trim();
  const [hStr, mStr] = timeOnly.split(':');
  let hour = parseInt(hStr, 10);
  const minute = parseInt(mStr ?? '0', 10);
  if (Number.isNaN(hour) || Number.isNaN(minute)) return null;

  if (period === 'pm' && hour !== 12) hour += 12;
  if (period === 'am' && hour === 12) hour = 0;

  const result = new Date(now);
  result.setHours(hour, minute, 0, 0);
  if (period === 'am') {
    result.setDate(result.getDate() + 1); // after-midnight start belongs to "tomorrow" relative to tonight
  }
  return result;
}

// Same idea as parseWindowStartDate, but for the end of the window. Useful
// as a tiebreaker when two windows start at the same time.
export function parseWindowEndDate(label: string, now: Date = new Date()): Date | null {
  const [startPart, endPart] = label.split('–').map((s) => s.trim());
  if (!endPart) return null;

  const endPeriod = endPart.match(/am|pm/i)?.[0]?.toLowerCase();
  const startPeriod = startPart?.match(/am|pm/i)?.[0]?.toLowerCase();
  const period = endPeriod ?? startPeriod;
  if (!period) return null;

  const timeOnly = endPart.replace(/am|pm/i, '').trim();
  const [hStr, mStr] = timeOnly.split(':');
  let hour = parseInt(hStr, 10);
  const minute = parseInt(mStr ?? '0', 10);
  if (Number.isNaN(hour) || Number.isNaN(minute)) return null;

  if (period === 'pm' && hour !== 12) hour += 12;
  if (period === 'am' && hour === 12) hour = 0;

  const result = new Date(now);
  result.setHours(hour, minute, 0, 0);
  if (period === 'am') {
    result.setDate(result.getDate() + 1); // after-midnight end belongs to "tomorrow" relative to tonight
  }
  return result;
}

// One request at a time. Setting the first alert asks from two places at
// once (saving the alert, and the scheduler); a second request made while
// iOS is still showing the prompt could come back "not granted", which left
// that first alert unscheduled until the app next refreshed. Every caller
// now waits for the same answer.
let permissionInFlight: Promise<boolean> | null = null;

export function ensureNotificationPermission(): Promise<boolean> {
  if (permissionInFlight) return permissionInFlight;
  permissionInFlight = (async () => {
    const current: any = await Notifications.getPermissionsAsync();
    if (current.granted || current.status === 'granted') return true;
    const requested: any = await Notifications.requestPermissionsAsync();
    return requested.granted || requested.status === 'granted';
  })().finally(() => {
    permissionInFlight = null;
  });
  return permissionInFlight;
}

if (Platform.OS === 'android') {
  Notifications.setNotificationChannelAsync('default', {
    name: 'default',
    importance: Notifications.AndroidImportance.HIGH,
  });
}

// Carried in the notification's data payload so tapping it can route to the
// right place (a location's home screen, or a target's detail page) instead
// of just opening the app to wherever it last was.
export type AlertNavData =
  | { kind: 'location'; locationName: string }
  | { kind: 'target'; locationName: string; targetType: 'prime' | 'object'; objIndex?: number; objectName?: string };

interface ScheduleParams {
  title: string;
  body: string;
  fireDate: Date;
  quietStart?: number;
  quietEnd?: number;
  navData?: AlertNavData;
}

// Returns the scheduled notification id, or null if the fire time has
// already passed or falls inside quiet hours.
/** Cancels every notification this app has queued on the phone (they are all alerts). */
export async function cancelAllLocalAlerts(): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    // Nothing queued, or notifications unavailable (web): nothing to cancel.
  }
}

export async function scheduleLocalAlert({ title, body, fireDate, quietStart, quietEnd, navData }: ScheduleParams): Promise<string | null> {
  if (fireDate.getTime() <= Date.now()) return null;

  if (quietStart !== undefined && quietEnd !== undefined) {
    const { isInQuietHours } = require('../context/PreferencesContext');
    if (isInQuietHours(fireDate, quietStart, quietEnd)) return null;
  }

  const id = await Notifications.scheduleNotificationAsync({
    content: { title, body, sound: true, data: navData ?? {} },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: fireDate },
  });
  return id;
}

/** Ids of every notification this app currently has queued on the phone. */
export async function getScheduledAlertIds(): Promise<string[] | null> {
  try {
    const all = await Notifications.getAllScheduledNotificationsAsync();
    return all.map((n: any) => n.identifier);
  } catch {
    return null; // Unknown (e.g. web): callers must not treat this as "none".
  }
}

export async function cancelLocalAlert(id: string): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {
    // Already fired/cancelled — fine to ignore.
  }
}
