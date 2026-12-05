# ClearNight: notes for the next big update

_Last updated Dec 5, 2026, 5:50 PM: version 1.1.0 (37). Built, runs on Mike's phone, and Mike reports everything he tried works. Launch alerts are live and proven on his phone. Added since that build: device details in analytics (needs a new archive). iPad: Mike chose the stretched layout; not switched on yet. Nothing is uploaded to Apple as far as Claude knows. Next: Mike confirms iPad goes in 1.1.0, then archives and uploads to TestFlight (step 8). **Start with "Where we are" just below.**_

_Copy in the Claude project ("ClearNight next release plan"): last synced at commit 4c0fe2a. On Dec 5, 5:55 PM the sync was refused because this file has grown past what Claude can load in one read there. This file on the Mac is the current one. Fix proposed to Mike: move the finished history (sections 0 to 4) into a second file so both parts sync again._

## WHERE WE ARE (Dec 5, 1:10 PM): what is left, and what comes after launch

Mike asked for this walk-through at 12:58 PM. Detail for every line is further down.

**Left before 1.1.0 can be submitted**

Mike, on the Mac and phone:
1. [x] Xcode: reload the project and Run on the phone. **Done Dec 5, 1:35 PM: it built and
       launched first try, widget code included.** The red lines Mike sent were run-time log
       chatter from iOS, not build errors. One is worth knowing: Apple's "UIScene life cycle is
       now required with the latest SDKs" notice, which is the same April 2027 deadline as the
       Expo upgrade in "After 1.1.0 is live"; it does not block this release.
2. [x] Walk through on the phone (full checklist in section A below, plus these new ones).
       **Mike, 5:09 PM: "yep all is working as intended so far"** (asked specifically about the
       Push notifications switch, the Forecast scroll cut-off and image-only sharing). Earlier,
       1:53 PM: "ok i tried all". Not seen by Claude: screenshots of these. What
       the server shows: launch alert on at Cape Canaveral; push is on; his Acworth location
       alert has 1 notification scheduled (consistent with switching push off and back on).
   - Tonight: the "Alert me..." links under Aurora, Satellites and Rocket Launches; set each.
   - Launch alerts end to end: add a temporary spot near Cape Canaveral (for example
     Titusville, FL) and turn launch alerts on there. Georgia is too far for most Florida
     launches (Falcon 9 reach is about 400 miles), so without that spot no launch alert will
     ever reach Mike's phone. Tell Claude when it is on.
   - Settings: shows "Version 1.1.0"; saved alerts show their spot; Push notifications off and
     on (steps under "Push notifications switch" below); one alert's own switch.
   - [x] Widget: **"widget is working well" (Mike, 1:41 PM).** Not individually confirmed:
     Edit Widget spot picker, tap opens that spot, background per verdict.
   - What's new did not show again on Mike's phone: correct, he dismissed it for 1.1.0 already.
     Its text has changed since (widget item, launch alerts); real users see it once on
     updating. Claude can make it show once more for Mike to proofread if he wants.
   - Free user view: the alert links on Tonight open the paywall.

Claude:
3. [ ] Fix whatever steps 1-2 turn up (widget compile errors are the likely ones).
4. [x] Every control in Settings checked against the code, Dec 5, 5:20 PM. Wired and read
       somewhere real: Push notifications (fixed today), Quiet hours, each alert's switch
       (fixed today) and remove, Night vision, Temperature, Time format, Wind speed, Share an
       idea, Feedback, Privacy, Ads privacy, Terms, About, Delete Account Data. Findings:
       (a) FIXED: ISS alert notifications always showed 12-hour time ("6:52pm") even with
       Time format set to 24-hour; they now follow the setting. (b) NOT changed, for Mike to
       decide later: "Delete Account Data" removes spots, alerts and the phone's push address,
       as its text says, but leaves the person's submitted ideas, their profile row and the
       sign-in record on the server. (c) "Reset onboarding" only exists in development builds.
5. [x] Server dry run through the whole path, **done Dec 5, 1:55 PM.** Mike turned launch
       alerts on at a new spot "Cape Canaveral" (1:53 PM: "ok i tried all"); the server has it
       with his time zone, quiet hours 11 PM-7 AM and one phone. No real Florida launch is
       confirmed right now, so a made-up one was put in the stored schedule for under a minute,
       dry runs only, timed so the live 15-minute job could not send it; then removed (stored
       schedule emptied and marked stale so the next run refetches; 0 rows in the sent log).
       Results on Supabase: with 98% cloud forecast it correctly planned nothing; with 58% it
       planned both alerts: "Falcon 9 launch tonight at 6:00 PM / May be visible (partly cloudy)
       from Cape Canaveral, about 10 mi to the N. Launch times often change. We will alert you
       again shortly before." and "Falcon 9 launches in about 45 min / May be visible (partly
       cloudy) from Cape Canaveral. Look N at 6:00 PM. Clouds 58%. Launch times can change at
       the last minute." **Delivery proven, Dec 5, 2:09 PM (Mike: "ok send the test alert").** One real
       send through the live function with a made-up launch labelled TEST: planned 1, sent 1,
       accepted by the push service. Mike, 2:09-2:10 PM: "ok got it" and "when clicked it went
       to cape canaveral page". It read: "TEST Falcon 9 launch tonight at 8:45 PM / Likely
       visible from Cape Canaveral, about 10 mi to the N. Launch times often change. We will
       alert you again shortly before." The made-up launch and its sent-log row were removed
       right after, so no second alert will follow. **Tab confirmed, Dec 5, 5:06 PM:** a second TEST alert was sent at Mike's request
       (planned 1, sent 1) and he reported "ok yes it went to the tonight tab". Test launch and
       its sent-log row removed again; the live job reloads the real schedule on its next run.
       **Launch alerts are now proven end to end on a real phone:** turn on, server decision,
       wording, delivery, tap opens Tonight on that spot.
6. [x] Clean up, Dec 5, 5:35 PM (Mike, 5:28 PM: "yes go ahead and cleanup"): Claude's web test
       account rows deleted from Supabase (3 alerts, 1 spot; no other account touched). Left
       for Mike: the `_to_delete/` folder in the project folder (test builds, safe to delete)
       and the uncommitted AGENTS.md edit.
7. [ ] Checks. **Open-Meteo, checked Dec 5 on their terms page: the free weather service is
       for non-commercial use only; commercial use needs one of their paid API plans.**
       ClearNight has ads and a paid tier and takes all its cloud, wind, humidity and
       temperature data from the free service (the store version too), and launch alerts now
       call it from the server as well. Options: subscribe to their paid plan (then Claude switches the
       app and the server to the paid address with its key), or change weather source.
       **DEFERRED by Mike (5:28 PM): "I'll figure out open meteo later. I'm not making anything
       on the app yet." Not a blocker for submitting 1.1.0 by his call.** Claude's note for when
       he returns to it: their terms go by what the service is used for (an app with ads and a
       paid tier), not by whether it has earned money yet; Claude is not a lawyer. Still to check: Supabase bandwidth allowance for
       map tiles; PostHog country split.

**Device details in analytics (Mike asked Dec 5, 5:40 PM: "what people are using the app on
the most. iphone or ipad and what models too"). DONE in code, 5:50 PM; needs a new archive.**
Finding: PostHog had NO device information at all (the app sends events with a plain web
call, not PostHog's kit, so nothing was added automatically; checked the live project: only
path and location-by-IP properties existed). Now every event carries: `$device_type`
(Mobile or Tablet), `$device_name` (e.g. "iPhone 16 Pro"), `device_model_id` (Apple's code,
e.g. "iPhone17,1"; covers models newer than the name list), `$device_manufacturer`,
`$os_name`, `$os_version`, `$app_version`, `$app_build`, `$screen_width`, `$screen_height`,
and `ipad_runs_iphone_layout` (true for an iPad showing the iPhone layout, i.e. iPad users
before iPad support). The `$` names are the ones PostHog's own mobile kits use. Phone or
tablet is decided from the hardware code first, because an iPad running the iPhone-only app
tells the app it is a phone. Files: new `src/services/deviceProps.ts` (pure logic),
`src/services/analytics.ts` (adds it to every event; an event's own properties win; can
never block an event). Uses `expo-device` and `expo-constants`, both already in the build,
so no new native parts. In-app privacy policy text now names these device details and is
dated December 5, 2026. Checked: 11 logic checks pass, type-check clean, iOS bundle builds,
and in the web build all 7 captured events carried the device details with their own
properties intact. NOT checkable off a phone: the real model values; confirm on the first
TestFlight events. Only builds from this one on report it; older versions never will.
Still for Mike: the website privacy page (`marketing-site/privacy.html`, its own repository)
has the same PostHog sentence and should get the same wording; Claude has not changed it.
Meanwhile App Store Connect Analytics already has a Device filter (iPhone, iPad, ...) for
downloads and usage, but no models.

Release (Mike uploads; Claude does not):
8. [ ] Archive in Xcode with test ads off, upload to TestFlight.
9. [ ] TestFlight build on the phone: real ads load (do not tap), purchase and restore, each
       alert arrives exactly once.
10. [ ] Confirm the new events arrive in PostHog; Claude builds the dashboard.
        Include the device charts (see "Device details in analytics" above).
11. [ ] App Store "What's New" text and new screenshots, submit for review, then merge
        `release-next` into `main`.
        **Draft "What's New" text, Dec 5, 5:35 PM (Mike asked; not yet approved):**

        ClearNight 1.1 is the biggest update yet.

        NEW: TONIGHT
        One page for everything worth looking up for tonight: meteor showers with their peak
        night, International Space Station and Tiangong passes, aurora chances for your spot,
        and rocket launches with an estimate of whether you can see them from where you are.

        NEW: DARK SKY MAP
        A worldwide light pollution map. Tap anywhere to see how dark the sky is, find a
        better spot nearby, and save it.

        NEW: HOME SCREEN WIDGET
        Tonight's score for the spot you choose, right on your home screen.

        NEW ALERTS (Premium)
        Get a heads-up 10 minutes before a space station pass, at dark when aurora is
        possible, and before rocket launches you can see. Launch times change often, so we
        check the schedule around the clock and send the latest.

        ALSO NEW
        - Share tonight's forecast as an image.
        - Pick what you care about in the new Interests tab.
        - A tab bar to move between Forecast, Tonight, Map and Interests, with night vision
          one tap away.

        FIXED
        - Swiping between your spots is smooth and reliable.
        - Turning Push notifications off in Settings now stops every alert.
        - Light pollution ratings for saved spots are now measured, not estimated.

        Screenshots to capture (suggested order): Tonight with a launch or ISS pass showing,
        the Dark Sky Map zoomed on a region, Forecast with a high score, the widget on a
        home screen, Interests.

**After 1.1.0 is live**

First two weeks (watching, not building):
- PostHog dashboard: which tabs, targets, alerts, share and map features people use.
- `launch-alerts` function log: errors, and refusals from Launch Library (the free limit is 15
  requests an hour per address, and Supabase's addresses are shared with other projects; we
  use 4). If it gets refused often: support them on Patreon for a key.
- Reports of a wrong, late or duplicate alert.

Then, roughly in this order:
- Tune the launch visibility distances (600 / 400 / 150 miles are starting guesses) from real
  sightings; later use the flight path so East Coast launches reach further up the coast.
- App Store visibility: about 9 active people in the last count, so screenshots, search
  presence and sharing probably matter more than another feature.
- Server safety items already noted: two database functions callable by anyone
  (`handle_new_user`, `register_push_token`), 797 profiles against about 9 active users.
- Alert scheduling on the phone: the overlapping-runs risk noted under "Push notifications".
- Widget polish: the app's fonts, 24-hour time, maybe a lock screen size.
- Small one: after buying from an alert link's paywall the app lands on Forecast, not back on
  the alert.
- **iPad and iPhone Duo (Mike asked Dec 5, 5:32 PM; not decided, not in 1.1.0).** Today the app
  is iPhone-only and portrait-only (`supportsTablet: false`, `requireFullScreen: true`,
  device family 1), so on an iPad it runs as a small phone window. iPad work and Duo work are
  mostly the same job: make every screen resize (no portrait lock, no fixed widths; 5 files
  read the window size, about 13 fixed-width spots, 20 screens, about 44 components).
  Tier 1 (small): switch iPad on, allow rotation and resizing, keep content in a centered
  column, fix the spot pager and anything that assumed a phone width; needs iPad screenshots
  for the store and a look on an iPad or the iPad simulator; can be done on the current Mac.
  Tier 2 (larger, several sessions): real iPad layouts (two columns, bigger map, landscape).
  Duo: per Apple the app already runs on it unchanged; filling the inner screen needs a build
  with the iOS 27 SDK and the full-screen layout needs Xcode 27.1, i.e. the new Mac plus the
  Expo upgrade below. Claude's suggestion: Tier 1 as 1.2 on this Mac (it is most of the Duo
  preparation), Duo-specific polish after the new Mac. Confirmed Dec 5 (Apple Q&A QA1623):
  once a version with iPad support is in the store, later updates cannot drop it.
  **Mike, 5:34 PM: "I want to make this for the ipad too"; 5:35 PM: "lets do that now".**
  Claude read "now" as: start now, and iPad goes into 1.1.0 unless Mike says 1.2 (asked to
  confirm). A TestFlight upload of the current build is fine either way; only "Submit for
  Review" waits. First look done 5:45 PM: all six main screens opened at iPad size (820x1180
  and 1180x820) in the web build with NO code changes. Nothing breaks or overlaps; the map
  looks right as is; everything else simply stretches edge to edge (very wide cards, buttons
  and rows). Not checkable in the web build: sheets and pop-ups, the keyboard, the ad banner,
  the paywall, split view, the widget on iPad. Claude showed a centered-column mock-up
  (700 pt column, sky either side). **DECIDED by Mike, Dec 5, 5:40 PM: "I think stretched is
  fine."** So no centered column and no layout rework: the iPad job is now (a) switch iPad on
  (`supportsTablet: true`, drop `requireFullScreen` and the portrait lock for iPad, device
  family "1,2" on the app and widget targets, iPad orientations in Info.plist), (b) Mike looks
  at it on an iPad or the iPad simulator (sheets, keyboard, ad banner, paywall, widget),
  (c) iPad screenshots for the store. **NOT switched on yet (5:50 PM):** it changes the Xcode
  project, needs a fresh archive, and is one-way once released, so Claude asked Mike to
  confirm it goes in this build (1.1.0) before touching it.
  Note on times: the clock tool says it is 5:45 PM as this is written, so some earlier times
  in this file today were not checked against the clock and run ahead of the real time.
- The big one, with a deadline: move off CocoaPods to the new Expo SDK built on EAS, and a
  Mac that can run Xcode 27, before Apple requires it (expected around April 2027; section 1).

## NEXT STEPS (written Dec 4, 10:55 PM, for Saturday Dec 5)

Mike asked for this list before bed: what is left to finish and test before we get ready to
deploy. Work top to bottom. Nothing has been archived or uploaded to Apple.

**A. Mike: finish the device walkthrough (Xcode Run on the phone, no `pod install` needed)**
- [ ] Forecast: after swiping to each of the 6 spots, scroll to the bottom: nothing cut off
      (fixed 10:39 PM, not yet confirmed). Swipe feel with 6 spots, diagonal drags, day strip,
      pull to refresh, chevrons.
- [ ] Map: opens centered on you; locate button (size / position OK?); tap a dot and an empty
      place; Save as spot; Open in Maps; night vision on the map.
- [ ] Add a Spot > Choose on the map: both sheets close and the Map tab opens cleanly.
- [ ] Share this forecast: send to Messages and to Instagram. Does the image arrive, and the
      text with the App Store link? Footer wording OK?
- [ ] Tonight: every section reads right; open a meteor shower, the ISS card and Aurora; set an
      alert on each ("Alert me..." links).
- [ ] Interests: Save changes button; Tonight and the Forecast cards follow what you saved.
- [ ] Alerts end to end: set a location alert with a low threshold so it qualifies, confirm one
      notification arrives and tapping it opens the right screen.
- [ ] Night vision across all four tabs. Settings > Share an idea (works: "Test idea" arrived
      10:52 PM). Free tier look (paywall, locked cards, Save as spot gate) if there is a way to
      view it on the test phone.

**B. Mike: decisions needed (Claude has a recommendation for each)**
1. ~~Version number~~ **DECIDED (Mike, Dec 4, 10:56 PM: "yes 1.1"): 1.1.0, build 37. Set
   Dec 4, 11 PM** in app.json (committed), ios Info.plist + Xcode project (local, not in git),
   the What's new key / version (so the What's new screen shows once more on Mike's phone),
   and Settings / About now read the real version instead of a typed-in "Version 1.0".
2. ~~Ten bright "dark sky places"~~ **DECIDED (Mike, Dec 5, 10:19 AM): remove. Done Dec 5:**
   nine removed (Valle de Oro NWR, Houge Park, Hopkinsville Eclipse Fld, Lum Robinson Obs,
   Northwest Obs (NWAS), Texas Astronomical Society, Ute Valley Obs, Wenatchee Valley College,
   KwaZulu Star Party). The tenth, "Ladakh", was a real dark sky reserve pinned on Leh town by
   mistake: kept, renamed **Hanle Dark Sky Reserve** and moved to the reserve (32.7794, 78.9642),
   which measures Bortle 2. Claude's call, flagged to Mike; say the word to remove it instead.
   The list is now 242 places.
3. ~~Widget~~ **DECIDED (Mike, Dec 5, 10:19 AM): YES, the home screen widget ships in 1.1.0,
   and it gets a line in the What's new screen.** (Claude had recommended waiting; overruled.)
   Plan: see "Widget plan" below. Not started.
4. ~~Idea email~~ **DECIDED (Mike, Dec 5): no email; ideas just stay in the database**
   (`feature_ideas` table).
5. ~~Interests draft~~ **DECIDED (Mike, Dec 5): leaving the Interests tab with unsaved changes
   saves them. Done Dec 5:** the Save changes button stays; leaving the tab saves too
   (`interests_set` carries `how`: button / left_tab). Checked in the web build. The other half
   of this item (map opens on where you are) was not changed and not commented on.

**Widget plan (Dec 5).** Good news found while scoping: the app already has a native bridge for
Siri (`plugins/withSiriIntents.js` + `plugins/ios-templates/`, App Group
`group.com.clearnight.app.siri`) that stores tonight's forecast where an extension can read it,
so the widget does not need a new data pipe or a new library. Work: (1) Mike signs off on what
the widget shows; (2) Claude writes the WidgetKit Swift code and adds a widget extension target
to the Xcode project (by script, also folded into the config plugin so a future prebuild keeps
it); (3) the bridge tells widgets to refresh when the forecast updates; (4) Mike builds in
Xcode (automatic signing has to register the widget's bundle id and the App Group, which may
show a one-time prompt); (5) fix compile errors from Mike's screenshots, since Claude cannot
compile Swift; (6) add the What's new line once it works. Risk: steps 4-5 can take several
rounds. If it is not solid, the fallback is to pull the target and ship 1.1.0 without it.

**Widget decisions so far (Mike, Dec 5, 10:32 AM):** the widget shows ONE spot, and the person
picks which one explicitly when setting up the widget (from the spots saved in the app), not
"the last one viewed". How: a configurable widget (long-press > Edit Widget > Spot) reusing the
`StargazingLocationEntity` picker the Siri code already has. This needs iOS 17 for the widget
(the app itself still runs on iOS 16; on 16 the widget just isn't offered). Still open: sign-off
on what the small and medium sizes show (Claude's proposal: score ring, verdict, spot name;
medium adds best window and the next nights' scores; tap opens the app on that spot).

**Share, after Mike's device test (Dec 5, 10:24-10:30 AM), done.** Sharing the card together
with the App Store link backfired: Messages added a big App Store preview above the card,
Facebook kept the link and dropped the card, and Copy took the text instead of the image.
Mike: share the image only, and add a separate share for the app. Now one row on Forecast with
two links: **Share this forecast** (the card image alone) | **Share the app** (the App Store
link alone). Events: `forecast_shared` / `_cancelled` / `_failed`, and new `app_shared` /
`app_share_cancelled` / `app_share_failed`. Device re-check: Messages, Facebook / Instagram,
Copy then paste.

**Device feedback, Dec 5 morning (Mike, 10:38-10:42 AM), done:**
- Tonight header: the full spot name now wraps (up to 3 lines) and the score pill sits below
  it, left-aligned, instead of squeezing the name into one cut-off line.
- Tonight: "Satellites & Launches" split into two titled groups, **Satellites** (station
  passes) and **Rocket Launches**, each spaced like every other group.
- Found while testing, fixed: the "Next up" meteor shower line ran one month behind (month
  numbering off by one), so in December it offered the Leonids (Nov 17) instead of the next
  real shower.

**WIDGET BUILT (Dec 5, ~11 AM); COMPILED AND WORKING ON MIKE'S PHONE (1:41 PM).** Mike signed off (10:38 AM): small and
medium content as mocked up; background follows the verdict like the app.
- Swift: `plugins/ios-templates/widget/ClearNightWidget.swift` (one self-contained file:
  reads the Siri App Group snapshot, spot picker via Edit Widget, small + medium views, sky
  gradient and accent per verdict, hourly timeline so "Tonight" rolls over on its own),
  plus `Info.plist` and `ClearNightWidget.entitlements` (same App Group).
- Xcode: `plugins/widgetTarget.js` adds the `ClearNightWidget` extension target
  (`com.clearnight.app.widget`, iOS 17+, version follows the app), a dependency from the app,
  and an "Embed Foundation Extensions" phase placed before the script phases. Already applied
  to the local `ios/` project (backup: `ios/ClearNight.xcodeproj/project.pbxproj.before-widget`)
  and wired into `plugins/withSiriIntents.js` so a future prebuild recreates it.
- App side: the Siri bridge now calls `WidgetCenter.reloadAllTimelines()` after each forecast
  write; the snapshot carries each night's dusk / dawn; tapping the widget opens
  `clearnight:///?widgetSpot=<name>` and the app switches to that spot (`widget_opened` event).
  Routing checked in the web build. What's new has a "Home screen widget" item.
- Known limits: system font (the app's fonts are not bundled into the widget); the best-window
  time is always 12-hour; iOS 16 phones are not offered the widget.
- **Next: Mike runs it from Xcode.** Possible one-time prompts: signing for the new widget
  bundle id / App Group. Send Claude a screenshot of any red error. To back out: restore the
  `.before-widget` project file and remove the What's new item.

**Alerts for satellites and launches (Mike, Dec 5, 11:03 AM).**
- ~~Decision (11:03 AM): launch alerts wait for the release after 1.1.0.~~ **REVERSED by Mike
  at 11:25 AM: "yes I want it in 1.1.0".** See "Launch alerts" just below.
- **Satellite / aurora alert link, done (11:10 AM).** Mike: "how does someone set an alert for
  satellites ... without a link? I see the link for auroras". The link only showed on the quiet
  "no pass tonight" card. Now, on Tonight, a link sits under the rows whenever a station or the
  aurora IS showing: "Alert me before the ISS passes" / "Alert me when it's possible here". Once
  set it reads "Alert set for ISS passes" / "Alert set for aurora here" (tap to change it).
- **Bug found and fixed while doing this:** ISS and aurora alerts were also gated on the night
  score (default "Good nights", 70+), so a clear ISS pass on a bright-moon night never alerted.
  They now use only their own test (pass with clouds 60% or less; aurora possible or likely).
  The Set Alert screen for them no longer shows the score picker; it says in a sentence when the
  alert arrives, and the timing choice reads "10 min before" (ISS) or "At dark" (aurora).
- [ ] Mike on device: Tonight > Satellites > tap the link > Set alert > link reads "Alert set".

**LAUNCH ALERTS, in 1.1.0 (Mike, Dec 5, 11:21-11:25 AM). Built; SERVER LIVE since Dec 5, 1:01 PM.**
Mike's plan: a scheduled launch shows in the app; the schedule is re-checked from a server;
when the weather lines up the person gets an alert; if the launch moves, the alert follows;
and the app says plainly that launch times move a lot. One correction agreed with Mike: the
SERVER does the checking and sends the alert (iOS will not let an app wake itself reliably).
- **How a person turns it on:** Tonight > Rocket Launches > "Alert me about launches I can see
  from here" (per spot). The screen explains it and has one button; once on, the link reads
  "Launch alerts are on for this spot" and the screen offers "Turn off launch alerts". It is
  also listed in Settings > alerts. Under the launches: "Launch times change often. We show
  the latest schedule we have."
- **What gets sent, per launch that should be visible from that spot** (same rules as the
  Tonight screen: distance for that rocket size, dark or twilight, clouds 70% or less at T-0):
  1. a heads-up 6-18 hours ahead, never overnight (8 AM-9 PM local): the morning of an evening
     launch, the afternoon or evening before a dawn one;
  2. an alert 25-60 minutes before liftoff.
  Only for launches marked confirmed ("Go") by Launch Library; the final alert also needs a
  time known to the minute. A launch that moves gets a new alert for the new time; one that
  has not moved is never alerted twice. Nothing during the person's quiet hours (default
  11 PM-7 AM), and the heads-up says so when the final alert would fall inside them.
  Wording example: "Falcon 9 launches in about 45 min / Likely visible from <spot>. Look W at
  6:01 AM. Clouds 10%. Launch times can change at the last minute."
- **Server (new, separate, so the live `send-alerts` function is untouched):**
  `supabase/functions/launch-alerts/` (`index.ts` + `logic.ts`) and migration
  `20261205120000_launch_alerts.sql` (tables `launch_cache`, `launch_alert_sends`; service
  role only). Runs every 15 minutes; reads Launch Library at most every 10 minutes (4 calls an
  hour, limit 15); fetches a cloud forecast only for spots that pass every other test. Will
  not send a final alert on a schedule older than 45 minutes. `{"dryRun": true}` sends
  nothing and logs what it would send. The reply carries counts only.
- **App:** the alert is saved like any target alert (key `alert-<spot>-object-Rocket_launches`)
  with an empty `nights` list so `send-alerts` v11 ignores it, plus the phone's time zone,
  12/24-hour setting and quiet hours for the server. Never scheduled on the phone. Tapping the
  notification opens Tonight on that spot. Settings wording fixed for launch, ISS and aurora
  alerts (it used to say "Score 70+"). What's new mentions the alerts. Events: `alert_set`
  (category launches), `alert_removed`.
- **Tested (Dec 5):** the rules run against the live launch schedule with simulated users (Los
  Angeles, next to Vandenberg, Kourou, Atlanta, cloudy, quiet hours on/off, no time zone) and
  16 timing / slip cases; strict type-check of the function; app type-check, iOS bundle, and a
  web tap-through (turn on, the synced data, turn off).
- **SWITCHED ON (Mike, 12:58 PM: "we can switch on launch server piece if it doesn't mess
  anything up"), Dec 5, 1:00-1:01 PM:** (1) migration `launch_alerts` applied (two tables, row
  level security on, no policies; the security advisor shows nothing new beyond that expected
  note); (2) `launch-alerts` deployed, version 1, same sign-in check as `send-alerts`;
  (3) dry run on Supabase: it reached Launch Library from Supabase's side, stored 9 launches,
  found 1 confirmed launch in range and 0 launch alerts (nobody has the new app), sent
  nothing; (4) scheduled every 15 minutes (cron job 3, `launch-alerts-every-15-min`, copied
  from the `send-alerts` job without reading its key). `send-alerts` (v11) and its hourly job
  are unchanged. To switch off: `select cron.unschedule('launch-alerts-every-15-min');`
  **Not yet seen on the server:** the part that runs once an alert exists (the person's spot,
  cloud forecast, wording, sending). It is type-checked and its rules were tested locally;
  step 5 in "Where we are" covers it.
- **Settings (Mike asked, 12:19 PM):** launch alerts do show under Settings > Alerts > Saved
  alerts, like every other alert, with an on/off switch and a remove button. Mike considered a
  general "launches and satellites" switch and decided against it: these alerts are per spot
  (what you can see depends on where you are). Fixed while checking: (1) saved target alerts now
  show their spot ("Rocket launches · North Georgia Star Gaze"); before, two spots' ISS or launch
  alerts were identical rows; (2) the "Alert me..." links on Tonight (aurora, ISS, launches) now
  send free users to the paywall, the same rule the target detail screen already had (they
  skipped it, and free users cannot see the Alerts section in Settings to manage one).
- **"Push notifications" switch did nothing: FIXED (Mike, 12:25 PM: "that needs fixed").** It was
  saved but no code read it, in the store version too (checked in build 33's code). Now, off =
  the phone cancels everything it has queued and schedules nothing; the alerts are synced to
  the server as switched off (with a `pushOff` mark and the person's own on/off kept in
  `enabledWhenOn`), so `send-alerts` and `launch-alerts` both skip them with NO change to the
  live server function; saved alerts are kept and come back when it is switched on. Settings
  says "Off: no alerts are sent. Your saved alerts are kept." and Set Alert warns when it is off.
- **Second bug found in the same code, FIXED:** switching ONE alert off in Settings stopped
  new scheduling and the server, but did not cancel what the phone had already queued (up to
  a week of notifications), and the row kept saying "N alerts scheduled". Now it cancels them.
- Tested in the web build with seeded alerts (push off / on; one alert off): queued fires are
  cleared and the synced rows are right. **Cancelling real iPhone notifications can only be
  checked on device:** [ ] set a location alert that qualifies tonight, confirm Settings shows
  "1 alert scheduled", switch Push notifications off, confirm nothing arrives and the row says
  "Watching"; switch it back on, confirm it is scheduled again; repeat with the alert's own
  switch.
- Why it was missed (Mike asked): every test pass covered what was built or changed; nobody
  had checked that each EXISTING switch in Settings does what its label says. [ ] Claude: go
  through every Settings control and confirm it is wired (units, 24-hour, quiet hours, etc.).
- Risk noted, not changed: when two scheduling runs overlap, the older run's result is dropped
  but notifications it already queued are not tracked. Covered by the TestFlight check "alerts
  arrive exactly once"; look closer if a duplicate ever shows up.
- [ ] Mike on device after that: turn it on, check Settings shows it, tap a real launch alert.
- **DECIDED (Mike, 12:58 PM): "always respect quiet hours no matter what."** Already how it is
  built: nothing is sent in quiet hours, and the heads-up says when that means it is the only
  alert.
- Pre-existing, noticed while building: the app's weather comes from Open-Meteo's free service;
  check its terms for a paid app with ads before this grows (not verified yet).

**C. Claude: once B is answered**
- [x] Version set to 1.1.0 (37) everywhere, Dec 4, 11 PM. Mike: confirm Settings > About shows
      "Version 1.1.0" after the next Xcode Run.
- [x] Dark-sky-places decision applied (Dec 5).
- [x] Home screen widget built + What's new line (Dec 5). Compiles and works on device (1:41 PM).
- [ ] Fix whatever the walkthrough in A turns up; type-check + iOS bundle + web render each time.
- [ ] Clean up: remove the temporary `_to_delete/cn-web.tgz` and `~/cnweb` test copy; delete the
      test alert rows the web test account created in Supabase; decide on the uncommitted
      AGENTS.md edit.
- [ ] Check the Supabase plan's bandwidth allowance for the map tiles; pull the PostHog
      country split.

**D. Release (only after A-C are clean)**
- [ ] Xcode: confirm `ios/.xcode.env.local` has `EXPO_PUBLIC_USE_TEST_ADS=false`, archive,
      upload to TestFlight (Mike's click; Claude does not upload).
- [ ] TestFlight build on the phone: repeat A quickly, plus real ads load (do not tap them),
      purchases / restore, alerts arrive exactly once.
- [ ] Confirm the new events show up in PostHog (project 682102), then Claude builds the
      dashboard.
- [ ] App Store Connect: "What's New" text, new screenshots (Tonight, Map, Interests are the
      strongest), submit for review. Then merge `release-next` into `main`.

## Baseline (verified Dec 4, 2026)

- **Live on the App Store: 1.0.6 (33).** Checked four ways: App Store Connect shows 1.0.6 "Ready
  for Distribution" with build 33 attached; TestFlight's newest upload is 33 (nothing after it);
  the public App Store lookup shows 1.0.6, released Nov 4; local app.json / Info.plist /
  Xcode project all say 1.0.6 (33). EAS manages build numbers remotely, so the next build is 34.
- **Build 33 = commit 605ec8a (Nov 3).** `main` has **5 newer commits (Nov 9) that are NOT in
  the store**: the six activation-funnel analytics events + pre-sign-in event queue (the
  analytics brief, already implemented), ad units chosen by build profile, and push-token
  reclaim so reinstalls don't get doubled/ghost alerts. They ship in the next release and have
  never been in a production build, so test them with it.
- **Server side is already live:** the `send-alerts` Supabase function (v10) was deployed Nov 9.
  It skips a push when the phone already has a local notification queued (`fires`). Build 33
  already syncs `fires`, so this is compatible with what users have now.
- Uncommitted locally: AGENTS.md edits, this file, App Store graphics/screenshots folders.

## 0. Release plan: EVERYTHING ships together in the next release (Mike, Dec 4, 4:08 PM)

**Scope (Mike, Dec 4, 4:20 PM): finish the whole list, then ship, built in the current Xcode 26
on this iMac.** Exception: the CocoaPods move (section 1) waits for Expo, see there. Mike plans to
get an Apple silicon Mac before Apple requires Xcode 27 (expected ~April 2027).

**Progress on branch `release-next`** (each item committed after type-check + iOS bundle build):
- [x] Alert target names in analytics (468a856)
- [x] Location swipe: native horizontal pager (608515c). Needs a device test: diagonal drags,
      chevrons, day strip, pull-to-refresh, 1 vs. several spots, free tier.
- [x] Idea box (a187889): per Mike, an open "Got an idea for ClearNight?" text box at the top of
      Settings > Feedback (not voting, not on the home screen). Saves to a new `feature_ideas`
      table (migration applied Dec 4, 6:30 PM; empty `feature_votes` dropped). `idea_submitted`
      event carries length only. Google Form stays below it as is (Mike).
- **Design decision (Mike, Dec 4, 6:37 PM): meteor showers, ISS passes, aurora and rocket
  launches are new TARGETS on Tonight's Targets (new sections), not a separate screen.** They use
  the existing target alerts. Advance notice comes from alerts; launches also get a one-line
  "Next launch near you" so the section is never empty.
- **(Mike, 6:38 PM): they also go on onboarding's interest picker** ("What do you chase?").
  Proposed: 6 tiles in a 2x3 grid: Milky Way, Deep sky, Planets, Meteors, Aurora, Satellites &
  launches. Found: existing users can never change interests (no Settings entry), and their saved
  interests lack the new keys, so the home card would hide the new targets from them. Proposed
  fix: turn the new interests on for existing users + add an Interests row in Settings.
- **Prerequisite bug (found Dec 4):** favorites/alerts/plan key targets by list position
  (`${locIndex}-object-${objIndex}`), and the list is rebuilt nightly, so a saved favorite/alert
  can drift to a different object when meteor showers enter/leave. Satellites would make it
  worse. Fix first: key by stable name, with a one-time migration of saved keys.
- **Navigation decision (Mike, Dec 4, 7:02 PM): a bottom tab bar with four tabs: Forecast ·
  Tonight · Map · Interests, plus a separate round night vision toggle at the trailing end**
  (tabs are places; the toggle sits apart, in the iOS 26 tab bar's separate round slot). The tab
  bar is already in app/(tabs)/_layout.tsx, just hidden.
  - Forecast = today's home screen, minus the "Tonight's sky" bottom drawer.
  - Tonight = full page: hour-by-hour + the whole target list (old drawer + Tonight's Targets
    merged), followed interests first, the rest folded under "More targets". New sections:
    Meteor showers (peak/Moon/countdown), Aurora (says "quiet" when inactive), Satellites and
    launches (ISS passes + "Next launch near you"). Interest chips not needed here now that
    Interests has its own tab.
  - Map = the dark sky map.
  - Interests = full page with the same six-tile grid as onboarding; taps save instantly.
  - Drafts reviewed: two-drawer version (dropped), 3-tab version (Mike: no), SE 375x667 check:
    four tabs + toggle fit with no truncation.
  - **Tab bar style (Mike, Dec 4, 7:05 PM): option C, custom tab bar (not Apple's native Liquid
    Glass bar, which draws its own full-item highlight).** Selected tab = accent icon + a short
    pill behind the icon only (44x26), label below in accent, medium weight; others dimmed. Night
    vision mode: whole bar turns red; the round night vision button fills solid when on.
  - **Interest tiles: selected state = corner check badge (option A)** if needed; text keeps full
    width. (Mike's "crowding" comment was about the tab bar, not the tiles; tiles unchanged.)
  - **Same look as onboarding (Mike, Dec 4, 7:23 PM):** the Interests tab must keep the onboarding
    picker's look and feel. Build ONE shared tile component used by both screens (onboarding
    app/onboarding.tsx PREFS grid today): same card, same corner check circle when selected, same
    24px white glyphs. The new Aurora and Satellites & launches icons are drawn in the same style as
    MilkyWayIcon / RingedPlanetIcon (single-color react-native-svg, 24x24, fill + 1.4 stroke), not
    emoji. Note: ✦ (Deep sky) and ☄ (Meteors) are text glyphs today; keep or redraw to match.
  - Existing users: aurora + satellites-and-launches default ON (recommendation; Mike did not
    object); changeable in the Interests tab, so no Settings > Interests row is needed.
- [x] Stable target keys (a2ccafa): name-slug keys + one-time migration (16 unit tests pass).
      ~~Release blocker: deploy the updated `send-alerts` function~~ **DONE Dec 4, 9:35 PM:
      deployed as v11** (Mike: "ok yes then"). Backward compatible with 1.0.6 users.
- **"What's new" modal (Mike, Dec 4, 7:07 PM):** on first launch of the new version only, after the
  intro animation, a modal over the page introducing everything new, with an explicit close
  button; seen once. Build last (content = the finished features); show Mike a draft first.
- [x] Meteor showers (58d849a, d402e61): peak night, Moon at peak, countdown; alerts only on
      peak night ±1. The server backup push now also respects those nights (app syncs `nights`).
- [x] Space stations ISS + Tiangong (d45e5e5): passes computed on the phone from CelesTrak
      elements (satellite.js 6.0.2, pinned; 7.x adds a WebAssembly loader). Checked against
      Skyfield: passes match to seconds, exact peak altitude. Alert 10 min before the night's
      first pass with clouds <= 60%. Server backup push off for stations (can't time a 6-min pass).
- [x] Aurora (67d7269): NOAA SWPC Kp + geomagnetic latitude; likely / possible / unlikely; quiet
      nights say what Kp this spot needs. Alert at dark when possible. Phone-only alerts.
- [x] Rocket launches (1655a63): Launch Library 2, distance + direction, size-class radius,
      Sun at T-0, clouds at T-0. Tonight's launches as rows; "Launch you may see" / "Next launch
      near you" card. No launch alerts yet (plan: later).
- [x] Interests (5daa6c6): shared InterestTile/InterestGrid (onboarding + Interests tab), Aurora
      and Satellites & launches tiles with matching line icons; existing users get both ON.
- [x] Tab bar + Tonight + Map + Interests (fc75a54): option C bar with round night vision toggle;
      Tonight = hour-by-hour + all targets, followed first, rest under "More targets"; drawer removed
      from Forecast; swiping spots sets the active spot.
- [x] Dark sky map v1 (fc75a54): license check done (below); dark sky places + your spots on
      OpenFreeMap (free, commercial OK, no key) via MapLibre in the existing WebView; tap for Bortle,
      distance, Save as spot (Premium), Open in Maps. **No light-pollution overlay yet.**
- [x] "What's new" modal (befb33f): existing users only, once, X + Got it. **Draft copy for Mike.**
- [x] Test pass fixes (1492839): clouded-out station pass wording, crash guards on target detail /
      Set alert (cold start from a notification), stray "Planet ·", map credit placement.
- [x] Share card (Dec 4, 9:40 PM): "Share this forecast" row on the Forecast tab under the
      alert bell (all users, shares the selected day). `src/components/home/ShareForecast.tsx`
      draws a 360x450 card (date, spot, score ring, verdict, best window, cloud / seeing / Bortle /
      dark, wordmark), snapshots it at 3x and opens the iOS share sheet. Adds ONE native library,
      `react-native-view-shot` 4.0.3, so **Mike must run `pod install` once before the next Xcode
      build** (`cd ios && pod install`). Type-check, iOS bundle and web render pass; the snapshot
      itself can only be tested on device.
      **App mention (Mike, Dec 4, 9:55 PM: yes to both):** footer now reads "Stargazing forecast
      app / Free on the App Store" (kept quiet on purpose: no badge, no QR, no "download now"), and
      a line of text with the App Store link (https://apps.apple.com/app/id6788958981) is shared
      with the image. Switched to React Native's built-in share sheet, so `expo-sharing` was
      removed again, and iOS now reports the outcome: `forecast_shared` (with `to` = where it went)
      vs `forecast_share_cancelled`. Device check: some apps may drop the text or the image when
      both are shared (look at Messages and Instagram).
- [x] Analytics for the new features (Mike, Dec 4, 9:39 PM: "setup analytics for all the new
      functionality also so we can track what people are using"). New PostHog events:
      `target_viewed` (objectName, category, targetType, locName), `interests_set` (onboarding picks,
      and Interests tab saves), `whats_new_shown` / `whats_new_dismissed`
      (version, how: x / got_it / back), `night_vision_toggled` (on, source), `more_targets_opened`
      (categories), `launch_opened` (rocket, mission, visibility, miles, size), `map_open_in_maps`,
      `map_load_failed`, `forecast_share_failed`, `forecast_share_cancelled`. `category` (prime / planets / deep / meteors /
      satellites / aurora / launches) added to `target_added` and `alert_set`. Already there:
      `$pageview` per screen (so Tonight / Map / Interests tab visits are counted by path),
      `map_point_selected`, `map_spot_saved`, `forecast_shared`, `alert_opened`, `idea_submitted`.
      Checked by running the web build and capturing the events each tap sends.
      **To do after the first TestFlight data:** build the PostHog dashboard (tab visits by path,
      targets viewed and alerts set by category, interests on/off, share, map use, What's new).
- **First device build (Dec 4, 10:10 PM):** `pod install` done by Mike (102 pods), app runs on his
  phone, What's new shows. Fix from his first look (be87236): the meteor icon was the ☄ text
  character, which iOS draws as a color emoji; now a drawn `MeteorIcon` (What's new + the
  Meteors interest tile in onboarding and the Interests tab). Rule: no emoji-capable characters
  as icons. Device walkthrough of the other features still in progress.
- **Device feedback round 1 (Mike, Dec 4, 10:15-10:19 PM), all done:**
  - Map said "Map couldn't load" over a working map. Cause: the sky-glow tile set is sparse
    (no file where there is nothing to draw), each missing tile raised a map error, and any
    error was treated as a failed load. Now only a failure to start counts (library or style not
    loaded, or no "ready" within 25 s); tile errors are ignored. `map_load_failed` carries the
    message.
  - Map: round "center on me" button (top right, under the legend). Asks for location if needed,
    flies there (zoom 8+) and shows a blue dot; if location is off, offers Open Settings. Event
    `map_locate_me` (ok / denied / failed).
  - Interests tab: "Changes save as you tap" replaced by an explicit **Save changes** button,
    disabled until something differs from what is saved; reads "Saved" after saving. Taps edit a
    draft. Event is now `interests_set` with source `interests_tab` (interests, changed);
    `interest_toggled` removed.
  - Idea box moved out of Feedback to its own screen: Settings > Account > **Share an idea**
    (`app/idea.tsx`), above Send Feedback. Feedback is the Google Form only again.
  - Tonight: 12 px gap between the station card and the launch card.
  - Tab bar: 5 px more space above the icons (paddingTop 8 -> 13).
- **Device feedback round 2 (Mike, Dec 4, 10:29 PM), done:** swiping between spots made the
  cards under the night arc disappear and pop back. Cause: by design only the shown spot drew its
  cards; neighbouring pages drew just the arc, and the cards appeared after the swipe landed. Now
  every page draws its full content (arc, chips, Moon row, targets), so a swipe slides one whole
  spot out and the next in. Checked mid-swipe in the web build with two spots. Device check:
  smoothness with 4+ spots.
- **Map centers on the user when it opens (Mike, Dec 4, 10:36 PM), done.** Spot swipe fix
  confirmed by Mike on device ("that works well"). On map ready, if location is ALREADY allowed,
  the map eases to the user's position at zoom 7 with the blue dot; it does not move the map if
  the person has already dragged, zoomed or tapped. If location is not allowed it never prompts on
  open: the map stays on the active spot and the locate button is the way to ask.
- **Locate button position (Mike, Dec 4, 10:38 PM), done:** moved up into the legend's row, top
  right, top-aligned with the "Dark sky map" legend (was floating lower on the right).
  Then (10:49 PM): button 44 -> 50 px, icon 20 -> 25 px, and centered vertically against the
  legend instead of top-aligned.
- **Forecast cut off when scrolling down (Mike, Dec 4, 10:39 PM), fixed.** Caused by the round 2
  swipe change: the pager's height was only measured when a page first laid out, so after moving
  to another spot it kept the previous spot's height and clipped the cards. Now each page's
  height is recorded separately and the pager uses the shown page's height. Needs Mike's check
  on device (the web copy can't reproduce spots of different heights).
- **Add a Spot: link to the map (Mike, Dec 4, 10:42 PM), done.** New row under "Current
  location": **Choose on the map** ("See light pollution · tap any place to save it"). It closes
  the Add a Spot and My Spots sheets and opens the Map tab, where tapping a place offers Save as
  spot. Event `add_spot_open_map`. Checked in the web build; the sheet-closing animation needs a
  look on device.
- [ ] Home screen widget: next, as its own step. Go / no-go after Mike's first Xcode build with
      the share card (Mike agreed to this order: "and yes to the rest too").

**Dark sky map data licensing (checked Dec 4):** Falchi 2016 world atlas = CC BY-NC (no commercial
use without permission). Lorenz 2024 atlas (djlorenz.github.io) = no license stated; needs his
permission (dlorenz@wisc.edu). NASA Black Marble VIIRS = free/open but it's light at the source,
not skyglow: needs our own skyglow model + tile pipeline + hosting.
**Decision (Mike, Dec 4, 8:41 PM): build and own the layer ourselves; do not license Lorenz's.**
Plan: (1) NASA Black Marble annual night-lights composite (needs a free NASA Earthdata login to
download: Mike's step); (2) spread each light outward with a distance fall-off to model skyglow;
(3) calibrate to Bortle against the 252 dark sky places in the app; (4) cut raster tiles
(PMTiles) and host on Supabase storage or similar; (5) add as a layer on the Map tab and use the
same data for every spot's Bortle number (replaces bortleEstimate.ts's city list). North America
first. Estimate: 1-2 working sessions. Expected accuracy: within about one Bortle class of the
published atlases (no terrain/atmosphere modelling at first). Not started.
**Decision (Mike, Dec 4, 8:42 PM): the layer ships IN this release; the release waits for it.**
So it is now a release blocker alongside the `send-alerts` deploy.
Data source checked Dec 4: NASA LAADS product VNP46A4 (Black Marble yearly composite, 2024,
15 arc-second, 10x10 degree HDF5 tiles, ~130 MB each; North America is roughly 28 tiles,
~3.5 GB). The file list is public but downloads redirect to a NASA Earthdata sign-in, so Mike
must create a free Earthdata account and be signed in (in Chrome) before the files can be
fetched; Claude must not handle his password or token.
**Decision (Mike, Dec 4, 8:45 PM): the layer is GLOBAL in this release ("a lot of international
users"), not North America first.** Size checked: the 2024 global set is 540 tiles, 51.6 GB.
Before Mike downloads anything, Claude must pick the route: all 540 tiles processed in batches
(download, shrink, delete), or a smaller single-file global source if one with a commercial-safe
license exists (to verify; do not assume). Also check free disk space on the iMac first.
Calibration caveat: the 251 dark sky places are ~160 US, 9 Canada, 25 Europe, 7 Middle East and
Africa, 18 Asia and Oceania, 31 international clubs; calibration is weakest outside the US.
To check: PostHog country split, to confirm where users are.

**Sky-glow layer status (Dec 4, ~9:35 PM): the global layer is BUILT; it is not hosted or fully
wired yet.** No NASA login was needed after all (Mike does NOT need the Earthdata account).
- Source used instead of the 51.6 GB NASA set: EOG Annual VNL V2 2024 as one 64 MB file from Zenodo
  record 17294744, CC BY 4.0 (commercial use OK, credit required: Earth Observation Group, Payne
  Institute, Colorado School of Mines).
- Calibration: 1,234 Globe at Night SQM locations worldwide (CC BY 4.0), clear, moonless, dark.
  Held-out third (412): median error 0.23 mag/arcsec^2, 72% within 0.5 mag. Known sites look
  right (Cherry Springs 21.8, Big Bend 22.0, Atlanta core ~17, N Georgia Star Gaze 21.45).
- Output: global grid 30 arc-second, 60 S to 76 N; 5,108 PNG tiles (z0-7, 512 px), 94-101 MB.
  The whole build takes about 5 minutes. Code: `tools/skyglow/` (README there). The built grid
  and tiles are in Claude's cloud workspace (/home/claude/lp/out), not yet on the Mac.
- App: `app/(tabs)/map.tsx` draws the layer when `EXPO_PUBLIC_SKYGLOW_TILES` is set
  (".../{z}/{x}/{y}.png"); unset = map as before. Rendered and checked in the web build.
- **Still to do:** (1) HOSTING, needs Mike: where the 5,108 tiles live (Supabase storage public
  bucket; note Supabase free plan caps single files at 50 MB, so individual tiles, not one
  PMTiles file). (2) Real Bortle for tapped points and for every saved spot, read from the tile
  pixel (needs a small pure-JS PNG decoder); today the tap card and spots still use the old
  city-list estimate. (3) Set the env var for Xcode builds (ios/.xcode.env.local) and eas.json.
  (4) Credits line in About. (5) Device test.
- Finding: the app's 251 listed dark sky places are on average 1 Bortle class darker in the list
  than the model says (27% differ by 2+ classes, e.g. North Georgia Star Gaze listed 3, model 4).
  Decide whether to replace listed values with model values.

**Sky-glow wiring (Dec 4, ~9:50 PM). Mike approved: Supabase hosting, replacing listed Bortle
values, What's-new copy as drafted (add a sky-glow line), share card + widget in this release.**
- Done in code: `src/config/skyglow.ts` (base URL = Supabase public bucket `skyglow`),
  `src/services/skyglow.ts` (`skyAt(lat, lon)` reads 5x5 degree lookup blocks, 1 arc-minute),
  `src/data/skyglowCells.ts` (which blocks exist). Map tab draws the layer and the tap card shows
  the real Bortle + mag. Every spot's Bortle is refreshed from the data on each forecast refresh
  (so scores shift for existing users where the old guess was wrong). 171 of 251 dark sky places
  re-rated from the data (98 by +1, 46 by +2, 20 by +3 or more, 7 darker); ten now read Bortle
  6-8 because they are club sites in or near towns (e.g. Houge Park, Texas Astronomical Society).
  About screen has a data credits card. Tested end to end against a local copy of the files.
- **Upload DONE (Dec 4, 9:30 PM):** Mike explicitly approved a temporary anonymous-upload rule
  on the `skyglow` bucket. 6,129 files (5,108 tiles + 1,021 lookup blocks, 186 MB) uploaded; the
  rule was dropped right after (0 storage policies left; a test upload is now refused; file
  count matches exactly). Public reads verified, and the web build of the app was checked against
  the live Supabase files (layer draws; tap card and spot Bortle use real values). iOS bundle
  contains the Supabase URL. To refresh the data later: rerun tools/skyglow, then re-upload
  (needs Mike's approval again, or a dashboard upload). What's-new copy mentions the map layer.
  Watch: Supabase free plan egress if map use grows (files are cacheable for a year).
- `send-alerts`: **deployed, v11, ACTIVE** (Dec 4, 9:35 PM). Only changes vs v10: the `nights`
  rule, `nightKeyAt`, and `objectName` in the push data.
- Share card: built (see checklist above). Widget: approved, not started. It is the riskiest item
  (Swift code and a new native target that Claude cannot compile or test without Mike's Xcode).

**Tested twice (Dec 4 night):** type-check + iOS bundle after every item; engine tests re-run on
the repo files (12/12 meteor dates; stations vs Skyfield at 3 latitudes; aurora; launches);
web render of every new screen with live data (iPhone 15 and SE sizes); alert scheduler run with
injected data: aurora fires at dark, ISS 10 min before a clear pass and skips a 95%-cloud pass,
Geminids fire Dec 12/13/14 only. Screens are in the chat summary. Not yet tested on a device.

**Before archiving:** `pod install` (share card libraries), TestFlight device test (pager swipe,
alerts, map WebView + sky-glow layer, night vision, What's new, share sheet image), build number.

Noticed, not on the list: Supabase has 797 profiles vs ~9 active users in PostHog (likely the
old duplicate anonymous-session bug). Supabase security advisor flags `handle_new_user()` and
`register_push_token()` as SECURITY DEFINER functions callable via the API by anyone; worth a
look in a later release.

Mike: "I want all of it to be included in the next release." So no separate small release of the
Nov 9 fixes. The 1.0.7 (36) Xcode archive below was built and verified but should NOT be submitted
for review on its own. (Earlier note, now superseded: "ship 1.0.7 first with only the Nov 9 commits".)

### History of the 1.0.7 (36) archive

On the current Expo SDK 54 / CocoaPods setup, before the migration. Contents: the six
analytics events + pre-sign-in event queue, ad units by build profile, push-token reclaim
(no ghost/double alerts after reinstall). Test on TestFlight before submitting: events arrive in
PostHog (project 682102), ads load (live units in production builds; testers must not tap them),
alerts arrive exactly once, including after a reinstall.

Status (Dec 4, 4:08 PM): the EAS build/auto-submit of 1.0.7 (35) never reached Apple. Switched to
a local Xcode archive: **1.0.7 (36)**, archived 4:04 PM with Xcode 26.3 / iOS 26.2 SDK. Verified
inside the archive: version 1.0.7 (36), live AdMob unit IDs, test-ads flag inlined out, all six
events present. Local-only settings for this: ios/ Info.plist + pbxproj set to 1.0.7 (36) and
`export EXPO_PUBLIC_USE_TEST_ADS=false` in ios/.xcode.env.local (eas.json does not apply to Xcode
builds). app.json buildNumber "36" is uncommitted. Build 33 and earlier were also Xcode uploads,
which is why the EAS remote counter was stale at 15.
Not uploaded and not submitted (superseded by the all-in-one release decision above). Optional:
upload 36 to TestFlight only, to test the Nov 9 fixes early, without submitting it for review.
Before the next EAS build run `eas build:version:set -p ios` = 36 (or higher if 36 gets uploaded).

Written Nov 25, 2026. Nothing here is urgent; do these together in the next major release.

## 1. Move off CocoaPods (RevenueCat + Expo)

**Why:** CocoaPods' public repository goes read-only on **Dec 2, 2026**. No new or updated
libraries get published there after that. RevenueCat emailed about it (Nov 25).

**Where we are now:**
- Expo SDK 54, React Native 0.81.5, iOS built with CocoaPods (`ios/Podfile`).
- `react-native-purchases` ^10.15.1 (RevenueCat iOS 5.96.1), installed through CocoaPods.

**What breaks and when:**
- Nothing breaks on Dec 2. The shipped app, existing builds and the current SDK versions keep working.
- `react-native-purchases` **12** is the first version that needs Swift Package Manager (SPM) on iOS.
  Upgrading to it (even for a bug fix) means moving RevenueCat's iOS side to SPM.
- CocoaPods also installs React Native and every Expo module here, so this is a project-wide
  move, not just RevenueCat. Expo is moving off CocoaPods as well.

**Plan:**
1. Upgrade Expo to the current SDK first (read the versioned Expo docs per AGENTS.md), then
   `react-native-purchases` to the latest major, in the same release.
2. Follow Expo's guidance for building iOS without CocoaPods for that SDK, and RevenueCat's
   CocoaPods-to-SPM migration (their `revenuecat-migrate-to-spm` skill in the RevenueCat AI
   toolkit: https://www.revenuecat.com/docs/tools/ai-toolkit/plugins).
3. Test on device: purchases, restore, the paywall, entitlements after reinstall, and the
   RevenueCat ↔ Supabase user id link.

Cairna and Dive Tend already use SPM for RevenueCat and are not affected.

**Status (Dec 4): waiting on Expo, deliberately not in this release.** RevenueCat's own
CocoaPods-to-SPM guide says React Native's SPM integration is experimental, tells Expo apps to stay
on CocoaPods for now, and requires React Native 0.88+ (ClearNight: 0.81; 0.88 comes with Expo
SDK 58, in beta). Existing pod versions stay available, so nothing breaks; the only cost is no
RevenueCat updates past v10 until then. Revisit when Expo ships official non-CocoaPods iOS builds.

**Recommended direction (Dec 4, not yet decided by Mike): target iOS 27 and build on EAS.** Mike's iMac is Intel; Xcode 27
installs only on Apple silicon, so this Mac tops out at Xcode 26. When Apple starts requiring the
27 SDK (expected around April 2027, not yet confirmed by Apple), local builds here stop being
accepted. Expo SDK 58 (beta as of Dec 4) is the release built for iOS 27 (scene-based life cycle),
and EAS is adding Xcode 27 images. So aim the migration at the newest stable Expo SDK that supports
iOS 27 (SDK 58 once stable), built on EAS, to get off CocoaPods and off the Intel Mac in one move.
Same exposure applies to Cairna and Dive Tend.

## 2. Analytics: which alerts people set for which targets

**Goal:** a PostHog chart of the most popular alerts per target (asked for on Nov 24; held for
the next update).

**Gap:** `alert_set` (app/set-alert.tsx) sends `alertType`, `targetKind`, `threshold`,
`nightsMode`, but not *which* object. `alert_opened` (src/services/notificationRouting.ts) sends
`targetType` and `objIndex` but no name.

**Change:**
- Add `objectName` (and `planKey`, matching `target_added`) to `alert_set` for target alerts.
- Add `objectName` to `alert_opened` for target alerts.
- Then build the chart in PostHog (Clear Night project 682102): `alert_set` broken down by
  `objectName`, filtered to `alertType = target`.

## 3. New feature candidates (brainstormed Dec 4, 2026, not decided yet)

The Nov 29 feature list (rocket launches / ISS) lived only in a chat that later chats can't open,
so these ideas were redone from scratch. Keep this file as the single planning list: add to it
here, not only in chat.

Ranked by fit with ClearNight's promise ("tell me when to look up") vs. cost:

1. **Meteor shower calendar + peak alerts** (static data, low cost). Showers ranked by that
   night's clarity score and moonlight at the user's saved spots. Fits the existing alert system.
   Quadrantids peak Jan 3-4, so it's worth shipping before then.
2. **ISS / bright satellite passes**. Visible passes over saved locations; alert only when the
   pass is visible *and* the sky is clear. Data: compute from TLEs (CelesTrak + satellite.js,
   no API key) or the N2YO API. Good premium alert.
3. **Aurora alerts**. NOAA SWPC Kp forecast x cloud cover at saved locations. Big interest
   during the current solar cycle; free data.
4. **Shareable forecast card**. Tonight's score + location as an image for Messages/Instagram.
   Cheap growth lever.
5. **Home screen widget (tonight's score)**. Highest daily-engagement payoff, but it's a native
   WidgetKit target in an Expo app. Do it *after* the CocoaPods/SPM migration, not in the same
   release.
6. **Rocket launches: "near you" and "can you see it?" (Dec 4: Mike's minimum = launches
   close to the user; next = whether they can see it, based on the rocket).**
   - **Data:** The Space Devs Launch Library 2 (free, no key; anonymous limit 15 calls/hour per
     IP). Each launch has rocket configuration/family, pad coordinates, launch time/window,
     status, orbit, and webcast links. Fetch the next ~25 launches in the app, cache ~6 hours.
     Their FAQ asks commercial users to consider supporting them on Patreon (also the way to
     get a key with higher limits).
   - **Step 1 (minimum): near you.** Distance from the user (current location or saved spots) to
     each pad with the existing `haversineMiles` (src/services/geo.ts). Sort nearest first and
     show distance plus a compass direction to look ("look SE"). Most launches come from a
     handful of pads (Florida, Vandenberg, Wallops, Starbase, NZ), so always show "nearest
     upcoming launch" so the screen is never empty.
   - **Step 2: can you see it?** A simple rules table, no physics:
     - *Rocket size class* from the rocket family: heavy (Starship, Falcon Heavy, SLS, New
       Glenn), medium (Falcon 9, Atlas V, Vulcan), small (Electron, Firefly Alpha). Each class
       gets a visibility radius. Start with rough guesses (e.g. heavy ~600 mi, medium ~400 mi,
       small ~150 mi) and tune from real sighting reports; treat them as estimates.
     - *Light at launch time*, from SunCalc (already used in src/services/moon.ts): night or
       twilight = visible; twilight = best (the sunlit "jellyfish" plume); daytime = only "if
       you're close, you may see it" (under ~50 mi).
     - *Clouds* at the user's spot at launch time, from ClearNight's own forecast. This is the
       part other launch apps don't do.
     - Result label: **Likely visible / Maybe, low on the horizon / Not visible** with the reason
       ("too far", "daytime", "cloudy").
   - **Later:** use the trajectory (orbit type, e.g. ISS launches from Florida head northeast up
     the East Coast) to widen the radius along the flight path; launch alerts for "Likely
     visible" launches.

7. **"What should we build next?" prompt (Dec 4: Mike wants this, higher priority).** Today
   feedback is buried: Settings > Feedback (app/settings.tsx:804) opens an embedded Google Form
   (app/feedback.tsx). Plan:
   - Surface it where people are: a dismissible card on the home screen (app/(tabs)/index.tsx),
     shown at a good moment (after a few opens, or the morning after a GO night), not on first run.
   - Make it a native one-tap vote, not the Google Form: show items 1-6 above plus "Something
     else" with a text box. This doubles as feature voting for this list.
   - Store answers in a Supabase table keyed to the user id (the same id PostHog and RevenueCat
     use), and send a `feature_vote` event through the existing `track()`.
   - Keep the Settings entry and the Google Form for bug reports.
   Caveat: with ~9 active users, read votes as direction, not proof.

8. **Dark sky / light pollution map (Dec 4: Mike calls this "a big one").** Reference: a competitor
   screenshot with a color map, search, and a saved-site card (Bortle class, SQM brightness,
   limiting magnitude, drive time, "Open in Maps").
   - **It also fixes the score.** Bortle today is a guess: src/services/bortleEstimate.ts uses a
     hard-coded list of major cities with radii, plus 252 entries in darkSkyPlaces.ts. A real
     light-pollution grid would make every Bortle number (and scoreEngine) accurate, map or not.
   - **Data licensing is the first gate (paid app).** The Falchi 2016 World Atlas (the usual
     source of these maps) is published CC BY-NC, i.e. non-commercial; confirm the dataset terms
     or ask the authors before using it. Raw VIIRS night lights (NASA Black Marble VNP46, EOG
     monthly composites, listed as public domain on Earth Engine) are free to use, but they show
     light at the source, not skyglow, so they need a skyglow model + Bortle calibration step
     (offline preprocessing into map tiles, hosted on Supabase storage or similar).
   - **Rendering without a new native dependency:** MapLibre GL JS inside the existing
     react-native-webview, with the light-pollution layer as raster tiles. Avoids adding
     react-native-maps during the CocoaPods/SPM migration. Needs a basemap source
     (self-hosted PMTiles/Protomaps or a hosted tile provider).
   - **Scope for v1:** map + tap any point for Bortle and SQM + "save as location" + Open in
     Maps. Drive time and dark-spot search can come later.
   - Likely premium. It is also the strongest App Store screenshot of anything on this list,
     which helps the visibility problem below.

## 4. Fixes

1. **Swiping between locations on the home screen is unreliable (Dec 4, Mike: "it's not
   good").**
   - **Why:** the left/right swipe is a JavaScript PanResponder (app/(tabs)/index.tsx ~297-350)
     sitting inside the page's vertical ScrollView. iOS's native scroll view grabs any slightly
     vertical drag first and cancels the swipe, so diagonal swipes scroll instead. The swipe area
     was also narrowed to the NightArc only (so the cards' taps still work), but the whole block
     slides, so swiping on the chips or target cards does nothing. It feels random.
   - **Recommended fix:** replace the PanResponder with a native horizontal pager: a horizontal
     `FlatList`/`ScrollView` with `pagingEnabled`, one page per location, inside the vertical
     scroll. iOS then locks direction natively (the Apple Weather pattern). No new native
     dependency, so it's safe during the CocoaPods/SPM migration. Test any horizontal scroller
     nested inside a page (e.g. the day strip) against the pager.
   - Alternative if paging is too big a refactor: react-native-gesture-handler Pan with
     `activeOffsetX` / `failOffsetY` so vertical scroll wins clearly and horizontal wins clearly.
     That adds a native dependency (better after the migration).
   - Either way keep the ‹ › chevrons and dots, and consider a tap-to-open location picker on
     the location name, since swipes aren't discoverable.

Open question before committing to features: PostHog showed ~9 active people in 30 days (early
Nov brief). With that few users, App Store visibility (screenshots not showing in search results)
and sharing may matter more than new features.
