import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Location from 'expo-location';
import Svg, { Path } from 'react-native-svg';
import { WebView } from 'react-native-webview';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocations } from '../../src/context/LocationsContext';
import { useSubscription } from '../../src/context/SubscriptionContext';
import { useNightVision, NV_ACCENT, NV_BORDER, NV_TEXT, NV_TEXT_DIM, NV_TEXT_FAINT } from '../../src/context/NightVisionContext';
import { DARK_SKY_PLACES } from '../../src/data/darkSkyPlaces';
import { mkLocFromPlace } from '../../src/data/mockForecast';
import { estimateBortle } from '../../src/services/bortleEstimate';
import { SKYGLOW_TILES } from '../../src/config/skyglow';
import { skyAt } from '../../src/services/skyglow';
import { formatMiles, haversineMiles } from '../../src/services/geo';
import { track } from '../../src/services/analytics';
import { useAuth } from '../../src/context/AuthContext';

// Dark sky map v1: certified dark sky places and your spots on a dark
// basemap; tap anything (or anywhere) for its Bortle class, distance from
// your spot, "Save as spot" and "Open in Maps".
//
// Rendered with MapLibre GL JS inside the existing react-native-webview, so
// no new native code. Basemap: OpenFreeMap (free, no key, commercial use
// allowed; attribution shown by MapLibre). A light-pollution overlay comes
// is ClearNight's own sky-glow data (tools/skyglow), drawn under the labels.

const MAPLIBRE = 'https://unpkg.com/maplibre-gl@5.24.1/dist';
const STYLE = 'https://tiles.openfreemap.org/styles/dark';


// Bortle 1 (darkest) .. 9 (city) colors, dark blue to orange.
export const BORTLE_COLORS = ['#1b2a6b', '#1b2a6b', '#2c5aa0', '#3f8fb0', '#5fb58a', '#c9c85a', '#e0a040', '#e07a30', '#e05a30', '#d03a30'];

interface Selected {
  kind: 'place' | 'spot' | 'pin';
  name: string;
  region: string;
  bortle: number;
  lat: number;
  lon: number;
  /** Zenith brightness from the sky-glow data, once it has loaded. */
  mag?: number;
}

function buildHtml(features: object, center: [number, number], zoom: number): string {
  return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<link rel="stylesheet" href="${MAPLIBRE}/maplibre-gl.css">
<style>html,body,#map{margin:0;height:100%;background:#080b12}.maplibregl-ctrl-attrib{font-size:10px}</style>
<script>
var ready=false;
function post(m){if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify(m));}
// Only a failure to start counts (library or style didn't load). Once the map
// is up, a missing tile here and there is normal and must not look like one.
window.onerror=function(m){if(!ready)post({type:'error',message:String(m)});};
</script>
<script src="${MAPLIBRE}/maplibre-gl.js"></script></head><body><div id="map"></div><script>
var data=${JSON.stringify(features)};
var colors=${JSON.stringify(BORTLE_COLORS)};
var map=new maplibregl.Map({container:'map',style:'${STYLE}',center:[${center[0]},${center[1]}],zoom:${zoom},attributionControl:false});
// Credit top-right: the bottom is where the place card opens.
map.addControl(new maplibregl.AttributionControl({compact:true}),'top-right');
map.on('error',function(e){if(ready||(e&&(e.sourceId||e.tile)))return;post({type:'error',message:String(e&&e.error&&e.error.message||e)});});
map.on('load',function(){
  var glow=${JSON.stringify(SKYGLOW_TILES)};
  if(glow){
    // Under the basemap's labels, so place names stay readable.
    var firstLabel=(map.getStyle().layers.find(function(l){return l.type==='symbol';})||{}).id;
    map.addSource('skyglow',{type:'raster',tiles:[glow],tileSize:512,minzoom:0,maxzoom:7,
      attribution:'Sky glow: ClearNight, from VIIRS nighttime lights (EOG, Payne Institute)'});
    map.addLayer({id:'skyglow',type:'raster',source:'skyglow',paint:{'raster-opacity':0.8,'raster-fade-duration':150}},firstLabel);
    // The dark basemap draws roads near-black; fade them so they don't cut up the glow.
    map.getStyle().layers.forEach(function(l){
      if(l.type==='line'&&l['source-layer']==='transportation'){try{map.setPaintProperty(l.id,'line-opacity',0.22);}catch(e){}}
    });
  }
  map.addSource('pts',{type:'geojson',data:data});
  var col=['match',['get','bortle']];for(var i=1;i<=9;i++){col.push(i,colors[i]);}col.push('#888');
  map.addLayer({id:'places',type:'circle',source:'pts',filter:['==',['get','kind'],'place'],
    paint:{'circle-radius':['interpolate',['linear'],['zoom'],2,3.5,8,7],'circle-color':col,'circle-stroke-color':'#ffffff','circle-stroke-width':1,'circle-stroke-opacity':0.6}});
  map.addLayer({id:'spots',type:'circle',source:'pts',filter:['==',['get','kind'],'spot'],
    paint:{'circle-radius':8,'circle-color':'#7ef0d2','circle-stroke-color':'#04130f','circle-stroke-width':2}});
  map.addSource('pin',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
  map.addLayer({id:'pin',type:'circle',source:'pin',paint:{'circle-radius':7,'circle-color':'#ffffff','circle-stroke-color':'#080b12','circle-stroke-width':2}});
  // Start the credit collapsed to its (i) button so it doesn't cover the legend.
  var at=document.querySelector('.maplibregl-ctrl-attrib');if(at){at.classList.remove('maplibregl-compact-show');at.removeAttribute('open');}
  // "You are here" dot, filled in by the locate button.
  map.addSource('me',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
  map.addLayer({id:'me-halo',type:'circle',source:'me',paint:{'circle-radius':16,'circle-color':'#4da3ff','circle-opacity':0.22}});
  map.addLayer({id:'me',type:'circle',source:'me',paint:{'circle-radius':6.5,'circle-color':'#4da3ff','circle-stroke-color':'#ffffff','circle-stroke-width':2}});
  ready=true;
  post({type:'ready'});
});
var touched=false;
map.on('dragstart',function(){touched=true;});map.on('zoomstart',function(e){if(e&&e.originalEvent)touched=true;});map.on('click',function(){touched=true;});
// auto = centering on open: gentler zoom, and never yank the map once the person has moved it.
window.showMe=function(lon,lat,auto){
  if(!ready)return;
  map.getSource('me').setData({type:'FeatureCollection',features:[{type:'Feature',geometry:{type:'Point',coordinates:[lon,lat]},properties:{}}]});
  if(auto&&touched)return;
  map.flyTo({center:[lon,lat],zoom:auto?7:Math.max(map.getZoom(),8),duration:auto?600:900});
};
map.on('click',function(e){
  var hits=map.queryRenderedFeatures([[e.point.x-12,e.point.y-12],[e.point.x+12,e.point.y+12]],{layers:['spots','places']});
  if(hits.length){var p=hits[0].properties;var c=hits[0].geometry.coordinates;
    map.getSource('pin').setData({type:'FeatureCollection',features:[]});
    post({type:'select',kind:p.kind,name:p.name,region:p.region,bortle:Number(p.bortle),lat:c[1],lon:c[0]});return;}
  map.getSource('pin').setData({type:'FeatureCollection',features:[{type:'Feature',geometry:{type:'Point',coordinates:[e.lngLat.lng,e.lngLat.lat]},properties:{}}]});
  post({type:'select',kind:'pin',lat:e.lngLat.lat,lon:e.lngLat.lng});
});
</script></body></html>`;
}

export default function MapScreen() {
  const insets = useSafeAreaInsets();
  const { locations, activeLocIndex, addLocation } = useLocations();
  const { status } = useSubscription();
  const { nightVision } = useNightVision();
  const { user } = useAuth();
  const [selected, setSelected] = useState<Selected | null>(null);
  const [failed, setFailed] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [locating, setLocating] = useState(false);
  const webRef = useRef<WebView>(null);

  // No "ready" from the page after a while = it really didn't load.
  useEffect(() => {
    if (mapReady) return;
    const t = setTimeout(() => setFailed(true), 25000);
    return () => clearTimeout(t);
  }, [mapReady]);

  // When the map opens, center on where the person is, but only if they have
  // already allowed location: opening a tab should never trigger the prompt.
  // Without permission the map stays on the active spot, as before.
  const centerOnOpen = async () => {
    try {
      const { status: perm } = await Location.getForegroundPermissionsAsync();
      if (perm !== 'granted') return;
      const pos = (await Location.getLastKnownPositionAsync({ maxAge: 600000 }))
        ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }));
      const { latitude, longitude } = pos.coords;
      webRef.current?.injectJavaScript(`window.showMe&&window.showMe(${longitude},${latitude},true);true;`);
    } catch {
      // No fix available: stay on the active spot.
    }
  };

  const locateMe = async () => {
    if (locating || !mapReady) return;
    setLocating(true);
    try {
      const { status: perm } = await Location.requestForegroundPermissionsAsync();
      if (perm !== 'granted') {
        track('map_locate_me', user?.id ?? null, { result: 'denied' });
        Alert.alert('Location is off', 'Turn on location for ClearNight in Settings to center the map on where you are.', [
          { text: 'Not now', style: 'cancel' },
          { text: 'Open Settings', onPress: () => { Linking.openSettings().catch(() => {}); } },
        ]);
        return;
      }
      const pos = (await Location.getLastKnownPositionAsync({ maxAge: 120000 }))
        ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
      const { latitude, longitude } = pos.coords;
      webRef.current?.injectJavaScript(`window.showMe&&window.showMe(${longitude},${latitude});true;`);
      track('map_locate_me', user?.id ?? null, { result: 'ok' });
    } catch {
      track('map_locate_me', user?.id ?? null, { result: 'failed' });
      Alert.alert("Couldn't find you", 'Your location isn’t available right now. Try again in a moment.');
    } finally {
      setLocating(false);
    }
  };
  const isFree = status === 'free';

  const active = locations[Math.min(activeLocIndex, Math.max(0, locations.length - 1))];

  // Built once per set of spots, so selecting things doesn't reload the map.
  const spotKey = locations.map((l) => `${l.name}:${l.latitude}:${l.longitude}`).join('|');
  const html = useMemo(() => {
    const features = {
      type: 'FeatureCollection',
      features: [
        ...DARK_SKY_PLACES.map((p) => ({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [p.lon, p.lat] },
          properties: { kind: 'place', name: p.name, region: p.state, bortle: p.bortle },
        })),
        ...locations.map((l) => ({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [l.longitude, l.latitude] },
          properties: { kind: 'spot', name: l.name, region: l.region, bortle: l.bortle },
        })),
      ],
    };
    const center: [number, number] = active ? [active.longitude, active.latitude] : [-98.5, 39.5];
    return buildHtml(features, center, active ? 5.5 : 3);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spotKey]);

  const textPrimary = nightVision ? NV_TEXT : '#fff';
  const textDim = nightVision ? NV_TEXT_DIM : 'rgba(255,255,255,0.6)';
  const textFaint = nightVision ? NV_TEXT_FAINT : 'rgba(255,255,255,0.4)';
  const accent = nightVision ? NV_ACCENT : '#7ef0d2';
  const cardBg = nightVision ? '#1c0500' : '#0e121c';
  const cardBorder = nightVision ? NV_BORDER : 'rgba(255,255,255,0.12)';

  const onMessage = (raw: string) => {
    let m: any;
    try { m = JSON.parse(raw); } catch { return; }
    if (m.type === 'ready') { setMapReady(true); setFailed(false); centerOnOpen(); return; }
    if (m.type === 'error') {
      if (mapReady) return;
      setFailed(true);
      track('map_load_failed', user?.id ?? null, { message: String(m.message ?? '').slice(0, 120) });
      return;
    }
    if (m.type !== 'select') return;
    const lat = Number(m.lat);
    const lon = Number(m.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
    if (m.kind === 'pin') {
      setSelected({ kind: 'pin', name: 'Dropped pin', region: `${lat.toFixed(3)}, ${lon.toFixed(3)}`, bortle: estimateBortle(lat, lon), lat, lon });
    } else {
      setSelected({ kind: m.kind, name: String(m.name), region: String(m.region ?? ''), bortle: Number(m.bortle), lat, lon });
    }
    track('map_point_selected', user?.id, { kind: m.kind });
    // Swap the quick estimate for the real value from the sky-glow data.
    skyAt(lat, lon).then((sky) => {
      if (!sky) return;
      setSelected((cur) => (cur && cur.lat === lat && cur.lon === lon ? { ...cur, bortle: sky.bortle, mag: sky.mag } : cur));
    });
  };

  const alreadySaved = !!selected && locations.some((l) => l.name === selected.name || (Math.abs(l.latitude - selected.lat) < 1e-4 && Math.abs(l.longitude - selected.lon) < 1e-4));

  const save = () => {
    if (!selected) return;
    if (isFree && locations.length > 0) { router.push('/paywall'); return; }
    const name = selected.kind === 'pin' ? `Spot ${selected.lat.toFixed(2)}, ${selected.lon.toFixed(2)}` : selected.name;
    addLocation(mkLocFromPlace(name, selected.region, selected.bortle, selected.lat, selected.lon));
    track('map_spot_saved', user?.id, { kind: selected.kind, bortle: selected.bortle });
    router.navigate('/');
  };

  const openInMaps = () => {
    if (!selected) return;
    const q = encodeURIComponent(selected.name);
    const url = Platform.OS === 'ios'
      ? `http://maps.apple.com/?ll=${selected.lat},${selected.lon}&q=${q}`
      : `geo:${selected.lat},${selected.lon}?q=${selected.lat},${selected.lon}(${q})`;
    track('map_open_in_maps', user?.id ?? null, { kind: selected.kind, bortle: selected.bortle });
    Linking.openURL(url).catch(() => {});
  };

  return (
    <View style={[styles.container, { backgroundColor: '#080b12' }]}>
      <WebView
        ref={webRef}
        source={{ html, baseUrl: 'https://clearnight.app/' }}
        originWhitelist={['*']}
        onMessage={(e) => onMessage(e.nativeEvent.data)}
        onError={() => { if (!mapReady) setFailed(true); }}
        style={[styles.map, nightVision && styles.mapNv]}
        javaScriptEnabled
        setSupportMultipleWindows={false}
      />
      {/* Red wash over the map in night vision, so the basemap's whites
          don't break dark adaptation. Doesn't take touches. */}
      {nightVision && <View pointerEvents="none" style={styles.nvWash} />}

      <View style={[styles.header, { top: insets.top + 8 }]} pointerEvents="box-none">
        <View style={[styles.legend, { backgroundColor: cardBg, borderColor: cardBorder }]}>
          <Text style={[styles.legendTitle, { color: textPrimary }]}>Dark sky map</Text>
          <View style={styles.ramp}>
            <Text style={[styles.rampLabel, { color: textFaint }]}>Darkest</Text>
            {BORTLE_COLORS.slice(1).map((c, i) => <View key={i} style={[styles.rampCell, { backgroundColor: c }]} />)}
            <Text style={[styles.rampLabel, { color: textFaint }]}>City</Text>
          </View>
          <Text style={[styles.legendHint, { color: textFaint }]}>Tap a dot or anywhere on the map</Text>
        </View>
        {!failed && (
          <TouchableOpacity
            style={[styles.locate, { backgroundColor: cardBg, borderColor: cardBorder }]}
            onPress={locateMe}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Center the map on my location"
          >
            {locating ? <ActivityIndicator size="small" color={accent} /> : (
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                <Path d="M20.5 3.5 L3.5 10.6 L10.6 13.4 L13.4 20.5 Z" stroke={accent} strokeWidth={1.7} strokeLinejoin="round" />
              </Svg>
            )}
          </TouchableOpacity>
        )}
      </View>

      {failed && (
        <View style={[styles.card, { backgroundColor: cardBg, borderColor: cardBorder, bottom: 12 }]}>
          <Text style={[styles.cardTitle, { color: textPrimary }]}>Map couldn't load</Text>
          <Text style={[styles.cardLine, { color: textDim }]}>Check your connection and come back to this tab.</Text>
        </View>
      )}

      {selected && !failed && (
        <View style={[styles.card, { backgroundColor: cardBg, borderColor: cardBorder, bottom: 12 }]}>
          <View style={styles.cardTop}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: textPrimary }]} numberOfLines={1}>{selected.name}</Text>
              <Text style={[styles.cardLine, { color: textDim }]} numberOfLines={1}>{selected.region}</Text>
            </View>
            <TouchableOpacity onPress={() => setSelected(null)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} accessibilityLabel="Close">
              <Text style={[styles.close, { color: textFaint }]}>✕</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text style={[styles.statLabel, { color: textFaint }]}>BORTLE</Text>
              <View style={styles.bortleRow}>
                <View style={[styles.bortleDot, { backgroundColor: BORTLE_COLORS[selected.bortle] ?? '#888' }]} />
                <Text style={[styles.statValue, { color: textPrimary }]}>{selected.bortle}</Text>
              </View>
              <Text style={[styles.statSub, { color: textDim }]}>{selected.mag != null ? `${selected.mag.toFixed(1)} mag/arcsec²` : 'Estimated'}</Text>
            </View>
            {active && selected.kind !== 'spot' && (
              <View style={styles.stat}>
                <Text style={[styles.statLabel, { color: textFaint }]}>FROM {active.name.toUpperCase()}</Text>
                <Text style={[styles.statValue, { color: textPrimary }]}>{formatMiles(haversineMiles(active.latitude, active.longitude, selected.lat, selected.lon))}</Text>
                <Text style={[styles.statSub, { color: textDim }]}>straight line</Text>
              </View>
            )}
          </View>
          <View style={styles.buttons}>
            {!alreadySaved && selected.kind !== 'spot' && (
              <TouchableOpacity style={[styles.btn, { backgroundColor: accent }]} onPress={save} activeOpacity={0.85}>
                <Text style={styles.btnTextOn}>{isFree && locations.length > 0 ? 'Save as spot · Premium' : 'Save as spot'}</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={[styles.btn, styles.btnGhost, { borderColor: cardBorder }]} onPress={openInMaps} activeOpacity={0.85}>
              <Text style={[styles.btnText, { color: textPrimary }]}>Open in Maps</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1, backgroundColor: '#080b12' },
  mapNv: { opacity: 0.85 },
  nvWash: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(150,20,0,0.45)' },
  header: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  legend: { flexShrink: 1, borderRadius: 14, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10, gap: 6 },
  legendTitle: { fontFamily: 'SpaceGrotesk_600SemiBold', fontSize: 15, fontWeight: '600' },
  ramp: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  rampCell: { width: 14, height: 8, borderRadius: 2 },
  rampLabel: { fontFamily: 'HankenGrotesk_400Regular', fontSize: 11, marginHorizontal: 3 },
  legendHint: { fontFamily: 'HankenGrotesk_400Regular', fontSize: 11.5 },
  locate: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  card: { position: 'absolute', left: 12, right: 12, borderRadius: 18, borderWidth: 1, padding: 16, gap: 12 },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  cardTitle: { fontFamily: 'SpaceGrotesk_600SemiBold', fontSize: 18, fontWeight: '600' },
  cardLine: { fontFamily: 'HankenGrotesk_400Regular', fontSize: 13 },
  close: { fontSize: 16, paddingTop: 2 },
  statsRow: { flexDirection: 'row', gap: 12 },
  stat: { flex: 1, gap: 2 },
  statLabel: { fontFamily: 'HankenGrotesk_400Regular', fontSize: 10, letterSpacing: 0.9 },
  statValue: { fontFamily: 'SpaceGrotesk_600SemiBold', fontSize: 22, fontWeight: '600' },
  statSub: { fontFamily: 'HankenGrotesk_400Regular', fontSize: 11.5 },
  bortleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bortleDot: { width: 12, height: 12, borderRadius: 6 },
  buttons: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  btnGhost: { borderWidth: 1, backgroundColor: 'transparent' },
  btnTextOn: { fontFamily: 'HankenGrotesk_600SemiBold', fontSize: 14, fontWeight: '600', color: '#04130f' },
  btnText: { fontFamily: 'HankenGrotesk_500Medium', fontSize: 14 },
});
