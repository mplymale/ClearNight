import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AlertNavData, cancelAllLocalAlerts, cancelLocalAlert, ensureNotificationPermission, getScheduledAlertIds, parseWindowEndDate, parseWindowStartDate, scheduleLocalAlert } from '../services/alertScheduling';
import { reclaimPushTokenIfPermitted, registerPushToken } from '../services/pushTokens';
import { useAuth } from './AuthContext';
import { supabase } from '../lib/supabase';
import { useLocations } from './LocationsContext';
import { isLegacyRef, parseTargetKey, resolveObjectIndex, targetKey } from '../services/targetKeys';
import { isNearPeak, meteorInfo, showerAlertNights } from '../services/meteorShowers';
import { brightnessWord, clock, compass, isPassClear, isStationName } from '../services/satellites';
import { formatKp } from '../services/aurora';

// Space station passes are a few minutes long, so the alert comes this far
// ahead of the pass, not at the start of a night-long window.
const STATION_LEAD_MS = 10 * 60000;
import { applyTimeFormat, usePreferences } from './PreferencesContext';
import { LAUNCH_ALERT_LABEL } from '../services/launches';

const STORAGE_KEY = 'clearnight:alerts';

interface ScheduledFire {
  notificationId: string;
  fireDateMs: number;
  title: string;
  body: string;
  // Which forecast day (0 = tonight) this fire was planned for. Lets a
  // later evaluation recognize "we already handled today" even though the
  // immediate-fire branch below would otherwise mint a brand new
  // timestamp every time it re-runs.
  dayIndex: number;
}

export interface AlertPreference {
  threshold: number;
  nightsMode: 'any' | 'weekends' | 'pick';
  pickedDays?: number[];
  timing: 'evening' | 'dayBefore';
}

export interface AlertRecord {
  label: string;
  alertType: 'location' | 'target';
  enabled: boolean;
  preference: AlertPreference;
  fires: ScheduledFire[];
  // Calendar date (device-local toDateString()) of the most recent
  // immediate "fire right now" notification for this alert. Persisted so
  // an immediate fire can happen at most once per calendar day even
  // across an app close/reopen -- closing the app shortly after a fire
  // can otherwise race the fire-and-forget persistence effect below,
  // losing the record of having already fired and causing a duplicate on
  // the next cold start.
  lastImmediateFireDate?: string;
}

interface AlertsCtx {
  alerts: Record<string, AlertRecord>;
  saveAlertPreference: (key: string, label: string, alertType: 'location' | 'target', preference: AlertPreference) => void;
  clearAlert: (key: string) => Promise<void>;
  clearAllAlerts: () => Promise<void>;
  toggleAlert: (key: string) => void;
  hasAlert: (key: string) => boolean;
  getAlert: (key: string) => AlertRecord | undefined;
}

const AlertsContext = createContext<AlertsCtx>({
  alerts: {},
  saveAlertPreference: () => {},
  clearAlert: async () => {},
  clearAllAlerts: async () => {},
  toggleAlert: () => {},
  hasAlert: () => false,
  getAlert: () => undefined,
});

async function getUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}

// What the server needs to word and time a launch alert the way this phone
// would: its time zone, 12/24-hour clock and quiet hours.
interface PhoneSettings { use24h: boolean; quietStart: number; quietEnd: number; pushEnabled: boolean }

function phoneTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
  } catch {
    return undefined;
  }
}

async function syncAlertsToSupabase(alerts: Record<string, AlertRecord>, phone: PhoneSettings) {
  const userId = await getUserId();
  if (!userId) return;
  const rows = Object.entries(alerts).map(([key, data]) => {
    // Targets that only qualify on some nights (meteor showers: peak ±1)
    // tell the server which nights, so its backup push doesn't fire on
    // the others. Recomputed on every sync, so it never goes stale.
    // Station passes are only known a few days ahead and are minutes long, so
    // the server can't time them: an empty list turns its backup push off.
    // Aurora depends on a forecast only the phone has; same treatment.
    // Launch alerts are sent by their own server function (launch-alerts),
    // so the general backup push must stay off for them too.
    const isLaunch = data.alertType === 'target' && data.label === LAUNCH_ALERT_LABEL;
    const nights = data.alertType !== 'target' ? null
      : isStationName(data.label) || data.label === 'Aurora' || isLaunch ? []
      : showerAlertNights(data.label);
    const { pushEnabled, ...clock } = phone;
    const extra = isLaunch ? { tz: phoneTimeZone(), ...clock } : null;
    const synced = nights ? { ...data, nights, ...extra } : data;
    return {
      user_id: userId,
      key,
      // Settings > Push notifications off: the servers skip an alert that is
      // not enabled, so it is stored as switched off, with what the person's
      // own switch said kept alongside (read back in loadAlertsFromSupabase).
      data: pushEnabled ? synced : { ...synced, enabled: false, fires: [], pushOff: true, enabledWhenOn: data.enabled },
    };
  });
  if (rows.length === 0) return;
  await supabase.from('alerts').upsert(rows, { onConflict: 'user_id,key' });
}

async function deleteAlertFromSupabase(key: string) {
  const userId = await getUserId();
  if (!userId) return;
  await supabase.from('alerts').delete().eq('user_id', userId).eq('key', key);
}

async function loadAlertsFromSupabase(): Promise<Record<string, AlertRecord>> {
  const userId = await getUserId();
  if (!userId) return {};
  const { data } = await supabase
    .from('alerts')
    .select('key, data')
    .eq('user_id', userId);
  if (!data) return {};
  return Object.fromEntries(data.map(row => {
    // Undo the push-off marking from syncAlertsToSupabase: on this phone the
    // alert keeps the person's own on/off choice.
    const { pushOff, enabledWhenOn, ...rec } = row.data as AlertRecord & { pushOff?: boolean; enabledWhenOn?: boolean };
    return [row.key, pushOff ? { ...rec, enabled: enabledWhenOn ?? true } : rec];
  }));
}

export function AlertsProvider({ children }: { children: React.ReactNode }) {
  const [alerts, setAlerts] = useState<Record<string, AlertRecord>>({});
  const [hydrated, setHydrated] = useState(false);
  const { locations } = useLocations();
  const { quietStart, quietEnd, use24h, pushEnabled } = usePreferences();
  // Read through a ref inside evaluateAndSchedule, which can be mid-run when
  // the switch is flipped.
  const pushEnabledRef = useRef(pushEnabled);
  pushEnabledRef.current = pushEnabled;

  // evaluateAndSchedule runs once per `locations`/`alerts` change, and each
  // of a user's locations resolves its own forecast independently — so
  // several overlapping runs are normal. Without this, whichever run
  // happens to *finish* last wins (via setAlerts), even if it started
  // earliest and computed its fires from stale/placeholder location data.
  // The guard below ensures only the most recently *started* run's result
  // ever lands.
  const evalSeqRef = useRef(0);

  // Runs are also SERIALIZED (one at a time; see runEvaluate below). Before
  // 1.1.1 two runs could overlap: both read the same old `fires`, both
  // queued a full set of notifications, and the guard above then dropped
  // the older run's record, so its notifications stayed queued, untracked,
  // and arrived as duplicates. Now a run that is asked for while another is
  // going is held, and done once after it, with the newest state.
  const runningRef = useRef(false);
  const rerunPendingRef = useRef(false);
  const [rerunTick, setRerunTick] = useState(0);

  // Synchronous, in-memory guard against *multiple overlapping*
  // evaluateAndSchedule() calls -- normal during cold-start, where
  // locations/alerts hydrate in several stages -- each independently
  // deciding to mint an immediate "fire now" notification before any of
  // their state updates have landed. Checked/claimed synchronously,
  // before any `await`, the moment an immediate fire is decided, so a
  // second concurrent run sees the claim even though React state hasn't
  // re-rendered (and AsyncStorage hasn't been written) yet.
  const firedTodayRef = useRef<Record<string, string>>({});

  // Reclaim this device's push token for the current user as soon as there
  // is one, independent of whether any alert exists yet. See
  // reclaimPushTokenIfPermitted for why: it is what stops a reinstalled
  // phone receiving the previous install's alerts.
  const { user } = useAuth();
  useEffect(() => {
    if (!user?.id) return;
    reclaimPushTokenIfPermitted();
  }, [user?.id]);

  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved) setAlerts(JSON.parse(saved));

        // Merge in any alerts from Supabase not in local cache
        const remote = await loadAlertsFromSupabase();
        if (Object.keys(remote).length > 0) {
          setAlerts(prev => ({ ...remote, ...prev }));
        }
      } catch {
        // Corrupt storage — start fresh.
      } finally {
        setHydrated(true);
      }
    })();
  }, []);

  // Convert legacy position keys ("alert-0-object-3") to name keys using the
  // alert's own label (the object's name, saved when it was set), so the
  // conversion is exact. The old Supabase row is deleted; the sync effect
  // below upserts the new one. Idempotent.
  useEffect(() => {
    if (!hydrated) return;
    const renames: [string, string][] = [];
    for (const [k, rec] of Object.entries(alerts)) {
      const p = parseTargetKey(k);
      if (!p || !k.startsWith('alert-') || p.type !== 'object' || !isLegacyRef(p.ref) || !rec.label) continue;
      renames.push([k, `alert-${targetKey(p.locIndex, 'object', { name: rec.label })}`]);
    }
    if (renames.length === 0) return;
    setAlerts(prev => {
      const next = { ...prev };
      for (const [oldKey, newKey] of renames) {
        if (!next[oldKey]) continue;
        if (!next[newKey]) next[newKey] = next[oldKey];
        delete next[oldKey];
        if (firedTodayRef.current[oldKey]) {
          firedTodayRef.current[newKey] = firedTodayRef.current[oldKey];
          delete firedTodayRef.current[oldKey];
        }
      }
      return next;
    });
    for (const [oldKey] of renames) deleteAlertFromSupabase(oldKey).catch(() => {});
  }, [hydrated, alerts]);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(alerts)).catch(() => {});
    syncAlertsToSupabase(alerts, { use24h, quietStart, quietEnd, pushEnabled }).catch(() => {});
  }, [alerts, hydrated, use24h, quietStart, quietEnd, pushEnabled]);

  const saveAlertPreference = (
    key: string,
    label: string,
    alertType: 'location' | 'target',
    preference: AlertPreference,
  ) => {
    // The user just explicitly opted into an alert — this is the correct,
    // contextual moment to request notification permission.
    ensureNotificationPermission().then((granted) => {
      if (granted) registerPushToken().catch(() => {});
    });
    setAlerts(prev => ({
      ...prev,
      [key]: {
        label,
        alertType,
        enabled: true,
        preference,
        fires: prev[key]?.fires ?? [],
      },
    }));
  };

  const evaluateAndSchedule = async () => {
    // First, anything that must NOT be scheduled: an alert whose own switch
    // is off, and every alert when Settings > Push notifications is off.
    // (Neither used to cancel what was already scheduled, so "off" alerts
    // kept arriving for up to a week.)
    const pushOn = pushEnabledRef.current;
    const silenced = Object.entries(alerts).filter(([, rec]) => (!pushOn || !rec.enabled) && rec.fires.length > 0);
    if (!pushOn) {
      // Drop the result of any run still in flight, and sweep everything the
      // phone has queued, including anything such a run scheduled meanwhile.
      evalSeqRef.current++;
      await cancelAllLocalAlerts();
    } else if (silenced.length > 0) {
      await Promise.all(silenced.flatMap(([, rec]) => rec.fires.map(f => cancelLocalAlert(f.notificationId))));
    }
    if (silenced.length > 0) {
      setAlerts(prev => {
        const next = { ...prev };
        for (const [key] of silenced) {
          if (next[key] && (!pushEnabledRef.current || !next[key].enabled)) next[key] = { ...next[key], fires: [] };
        }
        return next;
      });
      // That state change re-runs this function; let that run do any
      // scheduling instead of overlapping with it.
      return;
    }
    if (!pushOn) return;

    // Only touch notification permission if there's actually an enabled
    // alert to schedule — this runs on every locations refresh (including
    // plain app launch), so it must stay silent until the user opts in.
    if (!Object.values(alerts).some(rec => rec.enabled)) return;

    const granted = await ensureNotificationPermission();
    if (!granted) return;
    registerPushToken().catch(() => {});

    const mySeq = ++evalSeqRef.current;

    // Cancel any notification the phone has queued that no alert tracks:
    // leftovers from overlapping runs in earlier versions, or from an alert
    // removed while a run was going. Every local notification this app
    // queues is an alert fire, and runs are serialized, so anything not in
    // `fires` is a duplicate or stale.
    const queued = await getScheduledAlertIds();
    if (queued) {
      const tracked = new Set(Object.values(alerts).flatMap(rec => rec.fires.map(f => f.notificationId)));
      const orphans = queued.filter(id => !tracked.has(id));
      if (orphans.length > 0) await Promise.all(orphans.map(id => cancelLocalAlert(id)));
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStr = new Date().toDateString();

    // Only fires get committed below — never the rest of the record. This
    // run captures `rec` at the start of a (possibly long) async pass; if
    // the user toggles/edits/clears this same alert while it's in flight,
    // spreading the stale captured `rec` back in would silently undo that
    // change (e.g. a toggle-off flipping back to enabled).
    const updates: Record<string, ScheduledFire[]> = {};
    // Keyed the same as `updates` -- records that THIS run decided to
    // mint a brand-new immediate fire for that alert key, so it can be
    // persisted (both to state and, awaited, to AsyncStorage) alongside
    // the schedule itself.
    const dateUpdates: Record<string, string> = {};

    for (const [key, rec] of Object.entries(alerts)) {
      if (!rec.enabled) continue;

      const locMatch = key.match(/^alert-loc-(\d+)$/);
      const targetMatch = key.match(/^alert-(\d+)-(prime|object)-(.*)$/);
      const locIndex = locMatch
        ? parseInt(locMatch[1], 10)
        : targetMatch
        ? parseInt(targetMatch[1], 10)
        : -1;

      const loc = locations[locIndex];
      if (!loc) continue;
      // Sent by the server, never scheduled on the phone (see launches.ts).
      if (rec.label === LAUNCH_ALERT_LABEL) continue;

      const { threshold, nightsMode, pickedDays, timing } = rec.preference;

      const ownCriteria = !!targetMatch && targetMatch[2] === 'object'
        && (rec.label === 'Aurora' || isStationName(rec.label));
      const qualifyingDays = loc.days
        .map((d, i) => ({ d, i }))
        .filter(({ d, i }) => {
          // The night score (moon, darkness, haze) is the wrong test for a
          // station pass or the aurora: those have their own checks below
          // (a clear enough pass; a possible aurora). Gating them on the
          // score too meant a clear ISS pass on a bright-moon night never
          // alerted.
          if (!ownCriteria && d.score < threshold) return false;
          if (nightsMode === 'pick') return pickedDays?.includes(i) ?? false;
          if (nightsMode === 'weekends') {
            const dow = new Date(today.getTime() + i * 86400000).getDay();
            return dow === 0 || dow === 6;
          }
          return true;
        });

      // Keyed by day index so the immediate-fire branch below can tell
      // "already planned/fired for this day" apart from "this is new" —
      // without this, re-deriving a fresh Date.now() on every re-run would
      // look like a changed plan forever and spam a new duplicate
      // notification on every locations/alerts refresh.
      const existingByDay = new Map(rec.fires.map(f => [f.dayIndex, f]));

      // True if this alert already sent an immediate "fire now"
      // notification today -- either recorded in persisted state (from a
      // previous app session) or claimed moments ago by another
      // evaluateAndSchedule() run racing this one during cold-start
      // hydration. Checked once per key since only "today" (dayIndex 0)
      // can ever hit the immediate-fire branches below.
      //
      // A SCHEDULED fire from earlier today that has already gone off counts
      // too. Without this, the first run after it fires (e.g. opening the
      // app after dusk) drops the elapsed fire from `fires`, that state
      // change re-runs this function, the next run no longer sees a fire
      // for tonight, and the "fire now" branches below send a second alert
      // for the same night. Recorded as the day's marker so it survives
      // the elapsed fire leaving `fires` (and an app restart).
      const nowMs = Date.now();
      const scheduledFiredToday = rec.fires.some(
        f => f.fireDateMs <= nowMs && new Date(f.fireDateMs).toDateString() === todayStr,
      );
      if (scheduledFiredToday && rec.lastImmediateFireDate !== todayStr) {
        firedTodayRef.current[key] = todayStr;
        dateUpdates[key] = todayStr;
      }
      const alreadyFiredToday = scheduledFiredToday
        || rec.lastImmediateFireDate === todayStr
        || firedTodayRef.current[key] === todayStr;

      // Plan the target fires first, without actually scheduling anything —
      // scheduleLocalAlert has a side effect (it creates a real OS
      // notification), so we don't want to run it until we know the plan
      // actually differs from what's already scheduled. This function
      // reruns on every `alerts` change (including the state update it
      // itself makes at the end), so recomputing an identical plan every
      // time and rescheduling anyway would both spam cancel/reschedule
      // calls and loop forever re-triggering that same `alerts` change.
      const plan: { fireDateMs: number; title: string; body: string; navData: AlertNavData; dayIndex: number }[] = [];

      for (const { i } of qualifyingDays) {
        const dayBase = new Date(today.getTime() + i * 86400000);
        let fireDate: Date;
        let title: string;
        let body: string;
        let navData: AlertNavData;

        if (locMatch) {
          if (timing === 'dayBefore') {
            fireDate = new Date(dayBase.getTime() - 86400000);
            fireDate.setHours(18, 0, 0, 0);
          } else {
            const duskMs = loc.days[i].duskMs;
            const dawnMs = loc.days[i].dawnMs;
            const rightNow = Date.now();
            if (duskMs && duskMs <= rightNow && (!dawnMs || rightNow < dawnMs)) {
              // Dusk already passed but we're still inside tonight's
              // window and conditions qualify right now — notify
              // immediately instead of silently dropping a fire time
              // that's already in the past. Reuse the day's existing fire
              // time (if already planned/fired) rather than minting a
              // fresh Date.now() — otherwise every re-run of this effect
              // (app foreground, locations refresh, etc.) looks like a
              // brand new plan and fires a duplicate notification.
              const existing = existingByDay.get(i);
              if (existing) {
                fireDate = new Date(existing.fireDateMs);
              } else if (alreadyFiredToday) {
                // Already fired immediately today for this alert -- don't
                // mint a second one. A past fireDate gets dropped from the
                // plan by the check below, same as any other elapsed fire.
                fireDate = new Date(0);
              } else {
                fireDate = new Date(rightNow + 2000);
                firedTodayRef.current[key] = todayStr;
                dateUpdates[key] = todayStr;
              }
            } else {
              fireDate = duskMs ? new Date(duskMs) : new Date(dayBase.getTime());
              if (!duskMs) fireDate.setHours(18, 0, 0, 0);
            }
          }
          const verdict = loc.days[i].verdict.toUpperCase();
          title = timing === 'dayBefore'
            ? `${verdict} night ahead at ${loc.name}`
            : `${verdict} — skies are open at ${loc.name}`;
          body = timing === 'dayBefore'
            ? `Tomorrow night is looking ${verdict} — score ${loc.days[i].score}. Plan your session.`
            : `Score ${loc.days[i].score} tonight at ${loc.name}. Time to head out.`;
          navData = { kind: 'location', locationName: loc.name };
        } else if (targetMatch && targetMatch[2] === 'object' && rec.label === 'Aurora') {
          // Aurora: only nights NOAA's Kp forecast covers, and only when
          // it's at least possible from this spot. Fires at dark (dusk).
          const n = loc.aurora?.nights.find((x) => x.night === i);
          if (!loc.aurora || !n || n.chance === 'unlikely') continue;
          const duskMs = loc.days[i].duskMs;
          const dawnMs = loc.days[i].dawnMs;
          const rightNow = Date.now();
          if (timing === 'dayBefore') {
            fireDate = new Date(dayBase.getTime() - 86400000);
            fireDate.setHours(18, 0, 0, 0);
          } else if (duskMs && duskMs <= rightNow && (!dawnMs || rightNow < dawnMs)) {
            const existing = existingByDay.get(i);
            if (existing) {
              fireDate = new Date(existing.fireDateMs);
            } else if (alreadyFiredToday) {
              fireDate = new Date(0);
            } else {
              fireDate = new Date(rightNow + 2000);
              firedTodayRef.current[key] = todayStr;
              dateUpdates[key] = todayStr;
            }
          } else {
            fireDate = duskMs ? new Date(duskMs) : new Date(dayBase.getTime());
            if (!duskMs) fireDate.setHours(18, 0, 0, 0);
          }
          const where = loc.aurora.hemisphere === 'north' ? 'north' : 'south';
          const word = n.chance === 'likely' ? 'likely' : 'possible';
          title = timing === 'dayBefore'
            ? `Aurora ${word} tomorrow night at ${loc.name}`
            : `Aurora ${word} tonight at ${loc.name}`;
          body = `Kp ${formatKp(n.maxKp)} forecast. ${n.chance === 'likely' ? `Look ${where} after dark.` : `Look low in the ${where}; a phone camera often sees it first.`} Clouds ${loc.days[i].cloud}%.`;
          const auroraIdx = resolveObjectIndex(loc, targetMatch[3]);
          navData = {
            kind: 'target',
            locationName: loc.name,
            targetType: 'object',
            objIndex: auroraIdx >= 0 ? auroraIdx : undefined,
            objectName: rec.label,
          };
        } else if (targetMatch && targetMatch[2] === 'object' && isStationName(rec.label)) {
          // Each night has its own passes (or none), so this doesn't use
          // tonight's target row the way fixed-sky targets do below.
          const station = loc.satellites?.find((s) => s.name === rec.label);
          const rightNow = Date.now();
          const pass = (station?.passes ?? [])
            .filter((p) => p.night === i && isPassClear(p) && p.endMs > rightNow)
            .sort((a, b) => a.startMs - b.startMs)[0];
          if (!pass) continue;

          if (timing === 'dayBefore') {
            fireDate = new Date(dayBase.getTime() - 86400000);
            fireDate.setHours(18, 0, 0, 0);
          } else if (pass.startMs - STATION_LEAD_MS <= rightNow) {
            // Lead time already passed but the pass hasn't ended: notify now,
            // once (same guards as the window-already-open case below).
            const existing = existingByDay.get(i);
            if (existing) {
              fireDate = new Date(existing.fireDateMs);
            } else if (alreadyFiredToday) {
              fireDate = new Date(0);
            } else {
              fireDate = new Date(rightNow + 2000);
              firedTodayRef.current[key] = todayStr;
              dateUpdates[key] = todayStr;
            }
          } else {
            fireDate = new Date(pass.startMs - STATION_LEAD_MS);
          }
          const look = `Look ${compass(pass.startAz)}; it climbs to ${pass.maxAlt}° and heads ${compass(pass.endAz)}.`;
          const clouds = pass.cloud != null ? ` Clouds ${pass.cloud}%.` : '';
          // The pass time follows the Time format setting, like every screen.
          const passAt = applyTimeFormat(clock(pass.startMs), use24h);
          title = timing === 'dayBefore'
            ? `${rec.label} passes over tomorrow at ${passAt}`
            : `${rec.label} passes over at ${passAt}`;
          body = `${brightnessWord(pass.mag)} pass. ${look}${clouds}`;
          const stationIdx = resolveObjectIndex(loc, targetMatch[3]);
          navData = {
            kind: 'target',
            locationName: loc.name,
            targetType: 'object',
            objIndex: stationIdx >= 0 ? stationIdx : undefined,
            objectName: rec.label,
          };
        } else if (targetMatch) {
          const type = targetMatch[2] as 'prime' | 'object';
          // Name ref (or a not-yet-migrated legacy index) -> tonight's index.
          const objIdx = type === 'object' ? resolveObjectIndex(loc, targetMatch[3]) : -1;
          const obj = type === 'prime' ? loc.prime : objIdx >= 0 ? loc.objects[objIdx] : undefined;
          if (!obj) continue; // not up tonight
          const windowLabel = type === 'prime'
            ? (loc.prime as typeof loc.prime).visible
            : (obj as typeof loc.objects[0]).window;
          const windowStart = windowLabel ? parseWindowStartDate(windowLabel, dayBase) : null;
          if (!windowStart) continue;
          // Meteor showers are active for weeks; alert only on the peak night
          // and the night either side, not every clear night of the window.
          const shower = type === 'object' ? meteorInfo(obj as typeof loc.objects[0]) : null;
          if (shower && !isNearPeak(shower, i)) continue;

          if (timing === 'dayBefore') {
            fireDate = new Date(dayBase.getTime() - 86400000);
            fireDate.setHours(18, 0, 0, 0);
          } else {
            const windowEnd = windowLabel ? parseWindowEndDate(windowLabel, dayBase) : null;
            const rightNow = Date.now();
            if (windowStart.getTime() <= rightNow && (!windowEnd || rightNow < windowEnd.getTime())) {
              // Window already started but we're still inside it and
              // conditions qualify right now — notify immediately instead
              // of silently dropping a fire time already past. Reuse the
              // day's existing fire time (if already planned/fired)
              // instead of minting a fresh Date.now() — see the matching
              // comment in the location branch above.
              const existing = existingByDay.get(i);
              if (existing) {
                fireDate = new Date(existing.fireDateMs);
              } else if (alreadyFiredToday) {
                fireDate = new Date(0);
              } else {
                fireDate = new Date(rightNow + 2000);
                firedTodayRef.current[key] = todayStr;
                dateUpdates[key] = todayStr;
              }
            } else {
              fireDate = windowStart;
            }
          }
          const targetVerdict = loc.days[i].verdict.toUpperCase();
          if (shower) {
            // Phrase relative to the night the alert is about (day i).
            const n = shower.nightsToPeak - i;
            title = timing === 'dayBefore'
              ? `${shower.shower.name} ${n === 0 ? 'peak tomorrow night' : 'near peak tomorrow night'}`
              : `${shower.shower.name} ${n === 0 ? 'peak tonight' : 'near peak tonight'}`;
            body = `${targetVerdict} skies, score ${loc.days[i].score}. Up to ${shower.shower.zhr} meteors an hour at the peak under dark skies${shower.moonPctAtPeak >= 60 ? '; a bright Moon will hide the fainter ones' : ''}.`;
          } else {
            title = timing === 'dayBefore'
              ? `${rec.label} is up tomorrow night`
              : `${rec.label} window is open now`;
            body = timing === 'dayBefore'
              ? `${targetVerdict} conditions tomorrow — score ${loc.days[i].score}. Good night for ${rec.label}.`
              : `${targetVerdict} skies — score ${loc.days[i].score}. ${rec.label} is visible now.`;
          }
          navData = {
            kind: 'target',
            locationName: loc.name,
            targetType: type,
            objIndex: type === 'object' ? objIdx : undefined,
            // Carried so `alert_opened` can say which object was tapped
            // without a lookup that breaks if the location was edited.
            objectName: rec.label,
          };
        } else {
          continue;
        }

        if (fireDate.getTime() <= Date.now()) continue;
        plan.push({ fireDateMs: fireDate.getTime(), title, body, navData, dayIndex: i });
      }

      const plannedMs = plan.map(p => p.fireDateMs).sort().join(',');
      const existingMs = rec.fires.map(f => f.fireDateMs).sort().join(',');
      if (plannedMs === existingMs) continue;

      await Promise.all(rec.fires.map(f => cancelLocalAlert(f.notificationId)));

      const scheduled: ScheduledFire[] = [];
      for (const { fireDateMs, title, body, navData, dayIndex } of plan) {
        if (!pushEnabledRef.current) break; // switched off while this run was going
        const notificationId = await scheduleLocalAlert({ title, body, fireDate: new Date(fireDateMs), quietStart, quietEnd, navData });
        if (notificationId) scheduled.push({ notificationId, fireDateMs, title, body, dayIndex });
      }

      updates[key] = scheduled;
    }

    if (Object.keys(updates).length === 0 && Object.keys(dateUpdates).length === 0) return;

    // A newer evaluateAndSchedule call started (and may already have
    // finished) after this one -- its result is fresher, so don't let this
    // stale pass clobber it.
    if (mySeq !== evalSeqRef.current) return;

    setAlerts(prev => {
      const next = { ...prev };
      for (const [key, fires] of Object.entries(updates)) {
        if (!next[key]) continue; // cleared while this run was in flight
        next[key] = { ...next[key], fires };
      }
      for (const [key, dateStr] of Object.entries(dateUpdates)) {
        if (!next[key]) continue;
        next[key] = { ...next[key], lastImmediateFireDate: dateStr };
      }
      return next;
    });

    // Persist the "already fired today" marker immediately (awaited)
    // rather than relying solely on the separate reactive persistence
    // effect above -- that effect is fire-and-forget, so if the app is
    // closed quickly after an immediate fire, its write can lose the race
    // and the marker never reaches disk, causing a duplicate fire on the
    // next cold start.
    if (Object.keys(dateUpdates).length > 0) {
      try {
        const rawCurrent = await AsyncStorage.getItem(STORAGE_KEY);
        const parsed: Record<string, AlertRecord> = rawCurrent ? JSON.parse(rawCurrent) : {};
        for (const [key, dateStr] of Object.entries(dateUpdates)) {
          const base = parsed[key] ?? alerts[key];
          if (!base) continue;
          parsed[key] = {
            ...base,
            fires: updates[key] ?? base.fires,
            lastImmediateFireDate: dateStr,
          };
        }
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
      } catch {
        // Best effort -- the in-memory firedTodayRef guard still prevents
        // a duplicate within this session either way.
      }
    }
  };

  // Trigger re-evaluation here, at the provider root, rather than from a
  // screen's effect — a screen sitting behind another one in the stack
  // (e.g. Home behind Settings) gets frozen by react-native-screens, so an
  // effect living there silently stops firing while it's not focused. This
  // provider is always mounted above the navigator, so it isn't subject to
  // that freeze and reacts immediately regardless of which screen is up.
  const runEvaluate = async () => {
    if (runningRef.current) {
      rerunPendingRef.current = true;
      return;
    }
    runningRef.current = true;
    try {
      await evaluateAndSchedule();
    } catch {
      // A failed pass schedules nothing new; the next change re-runs it.
    } finally {
      runningRef.current = false;
      if (rerunPendingRef.current) {
        rerunPendingRef.current = false;
        // Re-run through the effect, after React has applied this run's
        // state, so the next pass sees the fires this one recorded.
        setRerunTick(t => t + 1);
      }
    }
  };

  useEffect(() => {
    // Not before saved alerts are loaded: the orphan clean-up in
    // evaluateAndSchedule must see every alert's fires.
    if (!hydrated) return;
    if (locations.length > 0) {
      runEvaluate();
    }
  }, [locations, alerts, quietStart, quietEnd, pushEnabled, hydrated, rerunTick]);

  const clearAlert = async (key: string) => {
    const existing = alerts[key];
    if (existing) await Promise.all(existing.fires.map(f => cancelLocalAlert(f.notificationId)));
    deleteAlertFromSupabase(key).catch(() => {});
    setAlerts(prev => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const toggleAlert = (key: string) => {
    setAlerts(prev => {
      if (!prev[key]) return prev;
      const nowEnabled = !prev[key].enabled;
      if (nowEnabled) {
        ensureNotificationPermission().then((granted) => {
          if (granted) registerPushToken().catch(() => {});
        });
      }
      return { ...prev, [key]: { ...prev[key], enabled: nowEnabled } };
    });
  };

  const hasAlert = (key: string) => !!alerts[key];
  const getAlert = (key: string) => alerts[key];

  const clearAllAlerts = async () => {
    await Promise.all(
      Object.values(alerts).flatMap(rec => rec.fires.map(f => cancelLocalAlert(f.notificationId)))
    );
    setAlerts({});
  };

  return (
    <AlertsContext.Provider value={{ alerts, saveAlertPreference, clearAlert, clearAllAlerts, toggleAlert, hasAlert, getAlert }}>
      {children}
    </AlertsContext.Provider>
  );
}

export const useAlerts = () => useContext(AlertsContext);
