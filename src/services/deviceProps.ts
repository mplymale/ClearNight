// Device details attached to every analytics event, so PostHog can answer
// "iPhone or iPad, and which models". No imports on purpose: this file is
// pure logic, so it can be checked without a phone.
//
// The names starting with `$` are the ones PostHog's own mobile SDKs send,
// so PostHog's built-in device breakdowns work on them unchanged.

export type DeviceFacts = {
  /** Apple's hardware id, e.g. "iPhone17,1" or "iPad13,18". */
  modelId?: string | null;
  /** Readable name, e.g. "iPhone 16 Pro". Equals modelId for models newer than the lookup table. */
  modelName?: string | null;
  /** expo-device DeviceType: 1 phone, 2 tablet, 3 desktop, 4 TV. */
  deviceType?: number | null;
  manufacturer?: string | null;
  osName?: string | null;
  osVersion?: string | null;
  appVersion?: string | null;
  appBuild?: string | null;
  screenWidth?: number | null;
  screenHeight?: number | null;
};

const TYPE_BY_ENUM: Record<number, string> = { 1: 'Mobile', 2: 'Tablet', 3: 'Desktop', 4: 'TV' };

// The hardware id decides first. An iPad running the iPhone-only version of
// the app reports itself as a phone to the app, so asking the system "what
// kind of device is this" would hide exactly the iPad users we want to count.
export function deviceKind(modelId?: string | null, deviceType?: number | null): string | undefined {
  const id = (modelId ?? '').trim();
  if (/^iPad/i.test(id)) return 'Tablet';
  if (/^(iPhone|iPod)/i.test(id)) return 'Mobile';
  return deviceType != null ? TYPE_BY_ENUM[deviceType] : undefined;
}

export function buildDeviceProps(f: DeviceFacts): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  const put = (key: string, value: string | number | boolean | null | undefined) => {
    if (value === null || value === undefined) return;
    if (typeof value === 'string' && value.trim() === '') return;
    if (typeof value === 'number' && !Number.isFinite(value)) return;
    out[key] = typeof value === 'string' ? value.trim() : value;
  };

  const kind = deviceKind(f.modelId, f.deviceType);
  put('$device_type', kind);
  put('$device_name', f.modelName ?? f.modelId);
  put('device_model_id', f.modelId);
  put('$device_manufacturer', f.manufacturer);
  put('$os_name', f.osName);
  put('$os_version', f.osVersion);
  put('$app_version', f.appVersion);
  put('$app_build', f.appBuild);
  put('$screen_width', f.screenWidth != null ? Math.round(f.screenWidth) : null);
  put('$screen_height', f.screenHeight != null ? Math.round(f.screenHeight) : null);
  // True only for an iPad showing the iPhone layout (the app before iPad support).
  if (kind === 'Tablet' && f.deviceType != null) put('ipad_runs_iphone_layout', f.deviceType === 1);
  return out;
}
