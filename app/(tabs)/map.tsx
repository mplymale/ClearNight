import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Keyboard, Linking, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import * as Location from 'expo-location';
import Svg, { Path } from 'react-native-svg';
import { WebView } from 'react-native-webview';
import { router, useLocalSearchParams } from 'expo-router';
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

interface SearchHit {
  key: string;
  name: string;
  region: string;
  lat: number;
  lon: number;
  /** Set for certified dark sky places, which carry their own Bortle class. */
  bortle?: number;
}

// Certified dark sky places match instantly, with no network call.
function searchDarkSkyPlaces(q: string): SearchHit[] {
  const lower = q.toLowerCase();
  return DARK_SKY_PLACES
    .filter((p) => p.name.toLowerCase().includes(lower) || p.state.toLowerCase().includes(lower))
    .slice(0, 3)
    .map((p) => ({ key: `dsp-${p.name}`, name: p.name, region: p.state, lat: p.lat, lon: p.lon, bortle: p.bortle }));
}

interface Selected {
  kind: 'place' | 'spot' | 'pin' | 'search';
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
// Go to a searched place or a saved spot. Counts as the person moving the map,
// so the centering-on-open above never pulls it away again.
window.goTo=function(lon,lat,pin){
  if(!ready)return;
  touched=true;
  map.getSource('pin').setData({type:'FeatureCollection',features:pin?[{type:'Feature',geometry:{type:'Point',coordinates:[lon,lat]},properties:{}}]:[]});
  map.flyTo({center:[lon,lat],zoom:Math.max(map.getZoom(),9),duration:900});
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
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchNote, setSearchNote] = useState<string | null>(null);
  const searchSeq = useRef(0);
  // A spot the Forecast page asked to see ("See on dark map"), held until the map is ready.
  const pendingFocus = useRef<Selected | null>(null);
  const params = useLocalSearchParams<{ focusLat?: string; focusLon?: string; focusName?: string; focusRegion?: string; focusBortle?: string; focusT?: string }>();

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

  // Show a point's card and swap the quick Bortle estimate for the measured value.
  const showPoint = (sel: Selected) => {
    setSelected(sel);
    skyAt(sel.lat, sel.lon).then((sky) => {
      if (!sky) return;
      setSelected((cur) => (cur && cur.lat === sel.lat && cur.lon === sel.lon ? { ...cur, bortle: sky.bortle, mag: sky.mag } : cur));
    });
  };

  const goTo = (sel: Selected) => {
    webRef.current?.injectJavaScript(`window.goTo&&window.goTo(${sel.lon},${sel.lat},${sel.kind === 'search' ? 'true' : 'false'});true;`);
    showPoint(sel);
  };

  // "See on dark map" from the Forecast page: focusT changes on every tap.
  useEffect(() => {
    if (!params.focusT) return;
    const lat = Number(params.focusLat);
    const lon = Number(params.focusLon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
    const b = Number(params.focusBortle);
    const sel: Selected = {
      kind: 'spot',
      name: String(params.focusName ?? 'Your spot'),
      region: String(params.focusRegion ?? ''),
      bortle: Number.isFinite(b) && b >= 1 && b <= 9 ? b : estimateBortle(lat, lon),
      lat,
      lon,
    };
    setQuery('');
    setHits([]);
    if (mapReady) goTo(sel); else pendingFocus.current = sel;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.focusT]);

  // Debounced place search: dark sky places first (instant), then the phone's
  // geocoder, the same approach as Add a Spot.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setHits([]);
      setSearching(false);
      setSearchNote(null);
      return;
    }
    setSearching(true);
    setSearchNote(null);
    const mySeq = ++searchSeq.current;
    const timer = setTimeout(async () => {
      try {
        const places = searchDarkSkyPlaces(q);
        const matches = await Location.geocodeAsync(q);
        if (searchSeq.current !== mySeq) return;
        const resolved = await Promise.all(
          matches.slice(0, 4).map(async (m): Promise<SearchHit | null> => {
            try {
              const [geo] = await Location.reverseGeocodeAsync({ latitude: m.latitude, longitude: m.longitude });
              const name = geo?.city ?? geo?.subregion ?? geo?.name ?? q;
              const region = geo?.region ?? geo?.country ?? '';
              return { key: `${m.latitude},${m.longitude}`, name, region, lat: m.latitude, lon: m.longitude };
            } catch {
              return null;
            }
          })
        );
        if (searchSeq.current !== mySeq) return;
        const seen = new Set<string>(places.map((r) => `${r.name}|${r.region}`));
        const cities = resolved.filter((r): r is SearchHit => {
          if (!r) return false;
          const k = `${r.name}|${r.region}`;
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        });
        const combined = [...places, ...cities];
        setHits(combined);
        if (combined.length === 0) setSearchNote('No matches found.');
      } catch {
        if (searchSeq.current === mySeq) {
          // The geocoder failed (often: offline). Dark sky places still work.
          const places = searchDarkSkyPlaces(q);
          setHits(places);
          if (places.length === 0) setSearchNote('Search failed. Check your connection.');
        }
      } finally {
        if (searchSeq.current === mySeq) setSearching(false);
      }
    }, 550);
    return () => clearTimeout(timer);
  }, [query]);

  const pickHit = (h: SearchHit) => {
    Keyboard.dismiss();
    setQuery('');
    setHits([]);
    setSearchNote(null);
    if (!mapReady) return;
    track('map_search_picked', user?.id ?? null, { darkSkyPlace: h.bortle != null });
    goTo({ kind: 'search', name: h.name, region: h.region, bortle: h.bortle ?? estimateBortle(h.lat, h.lon), lat: h.lat, lon: h.lon });
  };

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
    if (m.type === 'ready') {
      setMapReady(true);
      setFailed(false);
      const focus = pendingFocus.current;
      pendingFocus.current = null;
      if (focus) goTo(focus); else centerOnOpen();
      return;
    }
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
    Keyboard.dismiss();
    if (m.kind === 'pin') {
      showPoint({ kind: 'pin', name: 'Dropped pin', region: `${lat.toFixed(3)}, ${lon.toFixed(3)}`, bortle: estimateBortle(lat, lon), lat, lon });
    } else {
      showPoint({ kind: m.kind, name: String(m.name), region: String(m.region ?? ''), bortle: Number(m.bortle), lat, lon });
    }
    track('map_point_selected', user?.id, { kind: m.kind });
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

      <View style={[styles.top, { top: insets.top + 8 }]} pointerEvents="box-none">
        {!failed && (
          <View style={[styles.searchBox, { backgroundColor: cardBg, borderColor: cardBorder }]}>
            <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
              <Path d="M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3" stroke={textFaint} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
            <TextInput
              style={[styles.searchInput, { color: textPrimary }]}
              placeholder="Search a place or park..."
              placeholderTextColor={textFaint}
              value={query}
              onChangeText={setQuery}
              returnKeyType="search"
              autoCorrect={false}
              autoCapitalize="words"
              accessibilityLabel="Search the map"
            />
            {searching && <ActivityIndicator size="small" color={accent} />}
            {!searching && query.length > 0 && (
              <TouchableOpacity onPress={() => { setQuery(''); setHits([]); setSearchNote(null); }} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} accessibilityLabel="Clear search">
                <Text style={[styles.close, { color: textFaint, paddingTop: 0 }]}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
        {!failed && (hits.length > 0 || searchNote) && (
          <View style={[styles.results, { backgroundColor: cardBg, borderColor: cardBorder }]}>
            {hits.slice(0, 6).map((h, i) => (
              <TouchableOpacity key={h.key} style={[styles.resultRow, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: cardBorder }]} onPress={() => pickHit(h)} activeOpacity={0.7} accessibilityRole="button">
                <View style={{ flex: 1 }}>
                  <Text style={[styles.resultName, { color: textPrimary }]} numberOfLines={1}>{h.name}</Text>
                  {!!h.region && <Text style={[styles.cardLine, { color: textDim }]} numberOfLines={1}>{h.region}</Text>}
                </View>
                {h.bortle != null && <Text style={[styles.resultTag, { color: accent, borderColor: accent }]}>Dark Sky</Text>}
              </TouchableOpacity>
            ))}
            {hits.length === 0 && !!searchNote && <Text style={[styles.cardLine, { color: textDim, padding: 14 }]}>{searchNote}</Text>}
          </View>
        )}
        <View style={styles.header} pointerEvents="box-none">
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
              <Svg width={25} height={25} viewBox="0 0 24 24" fill="none">
                <Path d="M20.5 3.5 L3.5 10.6 L10.6 13.4 L13.4 20.5 Z" stroke={accent} strokeWidth={1.7} strokeLinejoin="round" />
              </Svg>
            )}
          </TouchableOpacity>
        )}
        </View>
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
  top: { position: 'absolute', left: 12, right: 12, gap: 8 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 46, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1 },
  searchInput: { flex: 1, fontFamily: 'HankenGrotesk_400Regular', fontSize: 16, paddingVertical: 0 },
  results: { borderRadius: 14, borderWidth: 1, overflow: 'hidden' },
  resultRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 11 },
  resultName: { fontFamily: 'SpaceGrotesk_600SemiBold', fontSize: 15, fontWeight: '600' },
  resultTag: { fontFamily: 'HankenGrotesk_500Medium', fontSize: 11, borderWidth: 1, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2, overflow: 'hidden' },
  legend: { flexShrink: 1, borderRadius: 14, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10, gap: 6 },
  legendTitle: { fontFamily: 'SpaceGrotesk_600SemiBold', fontSize: 15, fontWeight: '600' },
  ramp: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  rampCell: { width: 14, height: 8, borderRadius: 2 },
  rampLabel: { fontFamily: 'HankenGrotesk_400Regular', fontSize: 11, marginHorizontal: 3 },
  legendHint: { fontFamily: 'HankenGrotesk_400Regular', fontSize: 11.5 },
  locate: { width: 50, height: 50, borderRadius: 25, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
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
