import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import SunCalc from 'https://esm.sh/suncalc@1.9.0';
import {
  bearingCompass, buildMessage, cloudAt, decide, FINAL_MIN, haversineMiles, HEADS_UP_MAX, judge, Kind,
  Launch, LAUNCH_ALERT_KEY, LAUNCH_ALERT_LABEL, localTime, parseLaunches, RADIUS_MI,
} from './logic.ts';

// Rocket launch alerts (app 1.1.0+). Runs every 15 minutes from pg_cron.
//
// Why the server and not the phone: launch times move, often the same day,
// and a phone can only re-check while the app is open. This function
// re-reads the schedule on every run, so an alert is only ever sent for the
// time the launch is CURRENTLY set for.
//
// Separate from send-alerts on purpose: that function serves every app
// version in the field and is not touched by this. The app syncs an empty
// `nights` list for launch alerts, which makes send-alerts skip them.
//
// Each user gets, per launch they can see from the alert's spot:
//   - a heads-up 6-18 hours ahead (never overnight), and
//   - a final alert 25-60 minutes before T-0.
// Rules and wording live in logic.ts.

const LL2_URL = 'https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=40&mode=normal&hide_recent_previous=true';
const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
// Launch Library allows 15 anonymous calls an hour per IP; this is 4.
const REFETCH_AFTER_MIN = 10;

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

interface LaunchAlertData {
  label: string;
  enabled: boolean;
  /** Phone settings synced with the alert (app 1.1.0+). All optional. */
  tz?: string;
  use24h?: boolean;
  quietStart?: number;
  quietEnd?: number;
}

interface Planned {
  user_id: string;
  alert_key: string;
  launch_id: string;
  kind: Kind;
  net_ms: number;
  tokens: string[];
  title: string;
  body: string;
  locationName: string;
}

async function fetchJson(url: string, timeoutMs: number): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal, headers: { 'Accept': 'application/json' } });
    if (!res.ok) throw new Error(`${new URL(url).host} ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/** The schedule, refreshed when the stored copy is older than 10 minutes. */
async function loadLaunches(nowMs: number): Promise<{ launches: Launch[]; ageMin: number; source: string }> {
  const { data: row } = await supabase.from('launch_cache').select('fetched_at, launches').eq('id', 1).maybeSingle();
  const cachedAge = row ? (nowMs - Date.parse(row.fetched_at)) / 60000 : Infinity;
  if (row && cachedAge < REFETCH_AFTER_MIN) {
    return { launches: row.launches as Launch[], ageMin: cachedAge, source: 'cache' };
  }
  try {
    const launches = parseLaunches(await fetchJson(LL2_URL, 15000));
    // An empty list from a 200 reply is far more likely a format change than
    // "no launches anywhere"; keep the stored copy in that case.
    if (launches.length === 0) throw new Error('no usable launches in reply');
    await supabase.from('launch_cache').upsert({ id: 1, fetched_at: new Date(nowMs).toISOString(), launches });
    return { launches, ageMin: 0, source: 'fresh' };
  } catch (e) {
    console.error('launch schedule fetch failed:', String(e));
    // The age gates in logic.ts decide what may still be sent on old data.
    return { launches: (row?.launches as Launch[]) ?? [], ageMin: cachedAge, source: 'stale-cache' };
  }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });

  try {
    // { "dryRun": true } sends nothing and writes what it would have sent to
    // the function log. `now` (ms) is honoured only together with dryRun, for
    // testing. Anyone holding the app's public key can call this endpoint, so
    // the reply only ever carries counts, never who or where.
    const opts = await req.json().catch(() => ({})) as { dryRun?: boolean; now?: number };
    const dryRun = opts.dryRun === true;
    const realNow = Date.now();
    const nowMs = dryRun && typeof opts.now === 'number' ? opts.now : realNow;

    const { launches, ageMin, source } = await loadLaunches(realNow);
    // With a simulated clock the schedule counts as fresh, so timing can be tested.
    const dataAgeMin = nowMs === realNow ? ageMin : 0;

    const soon = launches.filter((l) => {
      const mins = (l.netMs - nowMs) / 60000;
      return l.status === 'Go' && mins >= FINAL_MIN && mins <= HEADS_UP_MAX;
    });

    const summary = { dryRun, source, scheduleAgeMin: Math.round(ageMin), launches: launches.length, candidates: soon.length, alerts: 0, planned: 0, sent: 0 };
    if (soon.length === 0) return json(summary);

    const { data: alertRows, error: alertErr } = await supabase
      .from('alerts').select('user_id, key, data').like('key', 'alert-%-object-Rocket_launches');
    if (alertErr) throw alertErr;
    const alerts = (alertRows ?? []).filter((r) => {
      const d = r.data as LaunchAlertData;
      return LAUNCH_ALERT_KEY.test(r.key) && d?.label === LAUNCH_ALERT_LABEL && d.enabled !== false;
    });
    summary.alerts = alerts.length;
    if (alerts.length === 0) return json(summary);

    const userIds = Array.from(new Set(alerts.map((a) => a.user_id)));
    const [{ data: tokenRows, error: tokenErr }, { data: locRows, error: locErr }, { data: sendRows, error: sendErr }] = await Promise.all([
      supabase.from('push_tokens').select('user_id, token').in('user_id', userIds),
      // sort_order matches the app's own list, which the key's index refers to.
      supabase.from('locations').select('user_id, name, latitude, longitude, sort_order').in('user_id', userIds).order('sort_order'),
      supabase.from('launch_alert_sends').select('user_id, alert_key, launch_id, kind, net_ms').in('user_id', userIds),
    ]);
    if (tokenErr) throw tokenErr;
    if (locErr) throw locErr;
    if (sendErr) throw sendErr;

    const tokensByUser = new Map<string, string[]>();
    for (const t of tokenRows ?? []) tokensByUser.set(t.user_id, [...(tokensByUser.get(t.user_id) ?? []), t.token]);
    const locsByUser = new Map<string, NonNullable<typeof locRows>>();
    for (const l of locRows ?? []) locsByUser.set(l.user_id, [...(locsByUser.get(l.user_id) ?? []), l]);
    const prior = new Map<string, number>();
    for (const s of sendRows ?? []) prior.set(`${s.user_id}|${s.alert_key}|${s.launch_id}|${s.kind}`, Number(s.net_ms));

    // One forecast request per spot per run, and only for spots that already
    // pass every other test. A failed request means "clouds unknown", which
    // the rules treat the same way the app does.
    const cloudCache = new Map<string, Promise<unknown>>();
    const cloudsFor = (lat: number, lon: number, ms: number): Promise<number | undefined> => {
      const k = `${lat.toFixed(2)},${lon.toFixed(2)}`;
      if (!cloudCache.has(k)) {
        cloudCache.set(k, fetchJson(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&hourly=cloud_cover&forecast_days=3&timezone=GMT`,
          10000,
        ).catch((e) => { console.error('cloud forecast failed:', String(e)); return null; }));
      }
      return cloudCache.get(k)!.then((j) => (j ? cloudAt(j, ms) : undefined));
    };

    const planned: Planned[] = [];
    for (const a of alerts) {
      const tokens = tokensByUser.get(a.user_id);
      if (!tokens?.length) continue;
      const d = a.data as LaunchAlertData;
      const locIndex = parseInt(a.key.match(LAUNCH_ALERT_KEY)![1], 10);
      const loc = (locsByUser.get(a.user_id) ?? [])[locIndex];
      if (!loc) continue;
      const hourNow = localTime(nowMs, d.tz, loc.longitude).hour;

      for (const l of soon) {
        const miles = haversineMiles(loc.latitude, loc.longitude, l.padLat, l.padLon);
        if (miles > RADIUS_MI[l.size]) continue;
        const sunAlt = (SunCalc.getPosition(new Date(l.netMs), loc.latitude, loc.longitude).altitude * 180) / Math.PI;
        const base = {
          nowMs, launch: l, hourNow, quietStart: d.quietStart, quietEnd: d.quietEnd, dataAgeMin,
          prior: {
            heads_up: prior.get(`${a.user_id}|${a.key}|${l.id}|heads_up`),
            final: prior.get(`${a.user_id}|${a.key}|${l.id}|final`),
          },
        };
        // Everything except clouds first, so the forecast is only fetched when it can matter.
        if (!decide({ ...base, visibility: judge(l, miles, sunAlt).visibility })) continue;
        const cloud = await cloudsFor(loc.latitude, loc.longitude, l.netMs);
        const verdict = judge(l, miles, sunAlt, cloud);
        const kind = decide({ ...base, visibility: verdict.visibility });
        if (!kind) continue;
        const look = bearingCompass(loc.latitude, loc.longitude, l.padLat, l.padLon);
        const { title, body } = buildMessage({
          kind, nowMs, launch: l, locName: loc.name, miles, look, visibility: verdict.visibility, reason: verdict.reason,
          cloud, tz: d.tz, use24h: d.use24h === true, longitude: loc.longitude, quietStart: d.quietStart, quietEnd: d.quietEnd,
        });
        planned.push({ user_id: a.user_id, alert_key: a.key, launch_id: l.id, kind, net_ms: l.netMs, tokens, title, body, locationName: loc.name });
      }
    }

    summary.planned = planned.length;
    for (const p of planned) {
      console.log(`${dryRun ? 'DRY RUN ' : ''}${p.kind} ${p.launch_id} user ${p.user_id} tokens ${p.tokens.length}: ${p.title} | ${p.body}`);
    }
    if (dryRun || planned.length === 0) return json(summary);

    // A device reachable through several accounts (old duplicate anonymous
    // sign-ins) still gets one message per launch per kind.
    const messages = new Map<string, { to: string; title: string; body: string; sound: 'default'; data: Record<string, unknown> }>();
    for (const p of planned) {
      for (const token of p.tokens) {
        const k = `${token}|${p.launch_id}|${p.kind}`;
        if (!messages.has(k)) {
          messages.set(k, {
            to: token, title: p.title, body: p.body, sound: 'default',
            // Shaped like a target alert so the app's notification routing
            // (and its alert_opened event) handles it; 1.1.0 opens Tonight.
            data: { kind: 'target', locationName: p.locationName, targetType: 'object', objectName: LAUNCH_ALERT_LABEL, launchKind: p.kind },
          });
        }
      }
    }

    // Record first, then send: if the run dies in between, a missed alert is
    // better than the same alert again every 15 minutes.
    const { error: recErr } = await supabase.from('launch_alert_sends').upsert(
      planned.map(({ user_id, alert_key, launch_id, kind, net_ms }) => ({ user_id, alert_key, launch_id, kind, net_ms, sent_at: new Date(realNow).toISOString() })),
      { onConflict: 'user_id,alert_key,launch_id,kind' },
    );
    if (recErr) throw recErr;

    const batch = Array.from(messages.values());
    for (let i = 0; i < batch.length; i += 100) {
      const part = batch.slice(i, i + 100);
      const res = await fetch(EXPO_PUSH_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(part),
      });
      const out = await res.json().catch(() => null);
      const tickets: { status: string; id?: string }[] = out?.data ?? [];
      // send-alerts settles these receipts on its next run and prunes the
      // tokens of uninstalled devices.
      const pending = tickets.flatMap((t, idx) => (t?.status === 'ok' && t.id ? [{ ticket_id: t.id, token: part[idx].to }] : []));
      if (pending.length > 0) await supabase.from('push_tickets').upsert(pending, { onConflict: 'ticket_id' });
      summary.sent += pending.length;
    }

    // The log only needs to outlive the launch it is about.
    await supabase.from('launch_alert_sends').delete().lt('sent_at', new Date(realNow - 30 * 86400000).toISOString());

    return json(summary);
  } catch (err) {
    console.error('launch-alerts error:', err);
    return new Response(JSON.stringify({ error: 'launch-alerts failed; see the function log' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
});

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } });
}
