# ClearNight: notes for the next big update

_Last updated Dec 9, 2026, 8:41 PM: **1.1.1 (39) is live in the App Store** (Mike). **Dec 9, 8:44 PM (Mike: "yes make sure github has the latest"): `main` fast-forwarded to `release-next` on the Mac and both pushed to GitHub (mplymale/ClearNight), both at ccff5d0 = build 39 code + plan.** Checked first: no code changed since build 39's commit fe52600, nothing uncommitted except AGENTS.md, no stashes, no other branches. Before that, 8:40 PM: finished items 8a-8p moved to NEXT-UPDATE-RELEASE-1.1.0.md (Mike: "ok sounds good"). Before that, 8:36 PM: section 5 DECIDED (Mike): Apple's free week offered at the end of onboarding, Skip = free tier, app's own trial removed; build after the ads test. Previous update, Dec 8, 2026, 10:04 PM: 1.1.1 is live. Added section 5 (double free trial, revisit next update; Mike: "Ill keep as is") and section 6 (Apple Ads test running since Dec 8, plus one line of code for the next build). Previous update, Dec 7, 2026, 6:45 PM: **1.1.0 (38) is LIVE on the App Store (Mike, 6:36 PM). Bug fix 1.1.1 (39) in code and tested in the simulator, see section 4, item 2. Version 1.1.1 created in App Store Connect (What's New + review notes saved). Build 39 uploaded by Mike (8:18 PM), Ready to Submit in TestFlight, attached to 1.1.1 and saved (checked after a reload, 8:23 PM). Next: Mike presses Add for Review, then Submit for Review.** Earlier, Dec 6, 2:00 PM: version 1.1.0, build 38 in code (37 is the build Apple has). iPad support is now SWITCHED ON in the project (Mike, 5:48 PM: "yes lets go ipad"), stretched layout, all four orientations on iPad, iPhone unchanged. Device details are in analytics. Both need a fresh build: nothing of this is in the build on Mike's phone yet. Mike ran it on iPad and reports it works (6:12 PM). iPad screenshots made from real iPad simulator captures (8b). Version 1.1.0 exists in App Store Connect with the What's New text (8c). Build 37 is uploaded and attached (8, 8e); iPhone and iPad screenshots are redone and uploaded, seven each (8g). Map search, See on dark map and the dash fix are in code as build 38 (8j). The Forecast links are now one row of chips, Alert / Map / Share (8l); Mike says it looks good on iPhone and iPad. Build 38 is uploaded and attached to 1.1.0 in place of 37 (11:04 AM). Screenshots redone for build 38 and uploaded in Mike's order (8m, 11:38 AM). Final check in App Store Connect passed (8n, 1:42 PM); What's New gained an Interests section (8o, 1:43 PM). Large-iPhone screenshot slot replaced; 1.1.0 was taken out of Mike's unsent draft to do it (8p, 2:00 PM). Next: Mike presses Add for Review again and submits. **Start with "Where we are" just below.**_

_Three files: this one (status, open steps, what comes next) and `NEXT-UPDATE-HISTORY.md` (the finished Dec 4-5 detail: Next steps A-D, widget, launch alerts, push switch, baseline, section 0), and `NEXT-UPDATE-RELEASE-1.1.0.md` (finished release steps 8a-8p). All are in git and copied to the Claude project ("ClearNight next release plan", "ClearNight release plan history", "ClearNight 1.1.0 release log"). Where this file says a section is "below" and it is not here, it is in the history file._

## WHERE WE ARE (Dec 5, 1:10 PM): what is left, and what comes after launch

Mike asked for this walk-through at 12:58 PM. Detail for every line is further down.

**Left before 1.1.0 can be submitted**

Mike, on the Mac and phone:
1. [x] Xcode: reload the project and Run on the phone. **Done Dec 5, 1:35 PM: it built and
       launched first try, widget code included.** The red lines Mike sent were run-time log
       chatter from iOS, not build errors. One is worth knowing: Apple's "UIScene life cycle is
       now required with the latest SDKs" notice, which is the same April 2027 deadline as the
       Expo upgrade in "After 1.1.0 is live"; it does not block this release.
2. [x] Walk through on the phone (full checklist in section A of the history file, plus these new ones).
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
the most. iphone or ipad and what models too"). DONE in code, 5:47 PM; needs a new archive.**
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
Website privacy page (`marketing-site/privacy.html`, its own repository): the same wording
was added to the local file at 5:55 PM, NOT committed and NOT published. Still for Mike:
publish it (commit and push in `marketing-site`) when 1.1.0 goes out.
Meanwhile App Store Connect Analytics already has a Device filter (iPhone, iPad, ...) for
downloads and usage, but no models.

Release (Mike uploads; Claude does not):
8a-8p. [x] **Finished 1.1.0 release steps (iPad check, screenshots, App Store Connect, builds 37
       and 38) moved to `NEXT-UPDATE-RELEASE-1.1.0.md` on Dec 9** (project doc "ClearNight 1.1.0
       release log").
9. [ ] TestFlight build on the phone: real ads load (do not tap), purchase and restore, each
       alert arrives exactly once.
10. [ ] Confirm the new events arrive in PostHog; Claude builds the dashboard.
        Include the device charts (see "Device details in analytics" above).
11. [x] App Store "What's New" text and new screenshots, submit for review, then merge
        `release-next` into `main`. **Done: merged and pushed to GitHub Dec 9.**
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
- **iPad and iPhone Duo (Mike asked Dec 5, 5:32 PM). iPad: DECIDED and switched on, in 1.1.0; see the end of this note. Duo: later.** Today the app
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
  (c) iPad screenshots for the store.
  **SWITCHED ON, Dec 5, 5:55 PM (Mike, 5:48 PM: "yes lets go ipad and do what you need to do
  to fix things and bring everything up to speed"). iPad is in 1.1.0.** What changed:
  `app.json` (`supportsTablet: true`, `requireFullScreen: false`, iPad orientations; iPhone
  stays portrait); local Xcode files, not in git: `Info.plist` (full screen no longer
  required, all four orientations for iPad) and the project file (device family "1,2" on the
  app and the widget, the only change in that file). Backups beside them:
  `project.pbxproj.before-ipad`, `Info.plist.before-ipad`. To back out before release: restore
  those two and revert `app.json`. Two rotation bugs fixed first: the Forecast spot pager and
  the factor detail sheet read the screen size once at start-up, so after rotating an iPad
  the pages would have been the wrong width; both now follow the live size. Checked in the
  web build with two spots: on spot 2, portrait 820 wide, rotate to 1180, rotate back; the
  page width followed each time and it stayed on spot 2. Type-check clean, iOS bundle builds.
  NOT checked (Claude cannot build or run the native app): that it compiles and launches on
  iPad, the launch screen, sheets and pop-ups, the keyboard, the ad banner, the paywall, the
  map, the widget on iPad, split view and resized windows. That is step 8a.
  Note on times: several times written in this file earlier today run a few minutes to an
  hour ahead of the real clock; entries from 5:45 PM on were checked against the clock tool.
- The big one, with a deadline: move off CocoaPods to the new Expo SDK built on EAS, and a
  Mac that can run Xcode 27, before Apple requires it (expected around April 2027; section 1).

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

2. **Second alert when opening the app after dusk (found Dec 7, 6:34 PM; Mike: "sometimes it
   send when i open the app").** **FIXED in code for 1.1.1 (39), Dec 7, 6:45 PM (Mike, 6:36 PM: "it
   just went live so we need a bug fix").** 1.1.0 (38) had this bug. **1.1.1 (39) is LIVE on the App Store (confirmed by Mike, Dec 9).**
   - **Fix as made:** each run first checks whether the alert has a saved fire from today whose
     time has passed. If so it counts as "already fired today" and that day's marker
     (`lastImmediateFireDate`) is saved, so the "fire now" branches (location, aurora, ISS,
     target window) cannot add a second alert that night, even after the elapsed fire leaves
     `fires` or the app restarts. ~15 lines in `src/context/AlertsContext.tsx`.
   - Version 1.1.1, build 39: `app.json` (in git); local Xcode files `project.pbxproj` (app and
     widget) and `Info.plist` (not in git). In-app "What's new" card left at 1.1.0 (no new card
     for a bug fix). `ios/.xcode.env.local` still has `EXPO_PUBLIC_USE_TEST_ADS=false`.
   - **Second fix in 1.1.1, the likely main cause of doubles (found while testing, Dec 7, 7:27
     PM):** the scheduler runs once per locations/alerts change, and on app open several runs
     overlap. Each read the same old `fires`, each queued a full set of notifications, and the
     newest-run guard then dropped the older run's record, so its notifications stayed queued,
     untracked, and fired as identical duplicates. Now: (a) runs are serialized (`runEvaluate`:
     a run asked for during another is held and done once afterwards through the effect, with
     fresh state); (b) each run first cancels any queued notification that no alert tracks
     (cleans the leftovers already on 1.1.0 phones); (c) the run waits until saved alerts are
     loaded (`hydrated`); (d) `ensureNotificationPermission` shares one in-flight request, for
     the first-alert bug below. Files: `src/context/AlertsContext.tsx`,
     `src/services/alertScheduling.ts`.
   - **First-alert bug (older, seen in the test):** on a fresh install the first alert set
     stayed "Watching, no qualifying nights yet" with nothing scheduled after Allow on the
     notification prompt, until something changed. Likely cause: two permission requests at
     once (fix (d)). NOT re-tested (the simulator's permission could not be reset).
   - **TESTED, Dec 7, iPad Pro 13-inch simulator, Release build of this code (shows Version
     1.1.1):** Death Valley NP alert (score 92) scheduled 5 fires (tonight 8:02:41 PM ET). App
     sent to the background; the alert arrived ONCE at 8:02 PM. App then killed and cold-started
     at 8:03 PM (the exact case that sent a second alert before): no second alert; Supabase
     shows tonight's fire dropped, `lastImmediateFireDate` = "Mon Dec 07 2026", the other 4
     fires rescheduled, no new fire for tonight; lock screen shows one notification.
     Type-check clean, iOS bundle builds. NOT reproduced: the overlapping-runs race itself (it
     depends on timing); the old build was not run side by side (the iPhone simulator's
     ClearNight icon could not be reached from the background).
   - Not covered (was already so, unchanged): opening after midnight compares calendar dates,
     so a fire from before midnight does not count for "today".
   - **Why (src/context/AlertsContext.tsx, evaluateAndSchedule):** the dusk alert fires on
     schedule. Next time the app opens that night, the plan drops tonight's now-past fire, so
     the saved `fires` list changes; that change re-runs the planner, which no longer sees a
     fire for tonight, and `lastImmediateFireDate` was never set (only the "fire now" branch
     sets it). The night still qualifies, so it sends a "fire now" alert 2 seconds later: a
     second alert for the same night. Same pattern in the target, ISS and window branches.
   - **Proposed fix:** before planning, if the alert has a saved fire from today whose time
     has passed, count it as "already fired today" (set `lastImmediateFireDate`), so the
     fire-now branch never adds a second one. Test: set an alert, let the dusk alert arrive,
     reopen the app twice; expect no second alert.
   - Server checked the same day: each phone's push address is in Supabase once, push-token
     reclaim on reinstall works, and the server sent none of Mike's alerts (all came from the
     phone). Two of Mike's own test alerts that could no longer send were deleted (Mike: "sure").
     Mike's two devices (push addresses from Jul 22 and Jul 23) each have an Acworth alert, so
     each alerts separately.

Open question before committing to features: PostHog showed ~9 active people in 30 days (early
Nov brief). With that few users, App Store visibility (screenshots not showing in search results)
and sharing may matter more than new features.

## 5. Monetization: new users get two free weeks before paying (revisit next update)

Found by Mike, Dec 8, 2026. Decision for now (Mike, 10:02 PM): **"lets revisit on the next update. Ill keep as is."**

- **What happens:** every new install gets the app's own 7-day premium trial
  (`TRIAL_LENGTH_DAYS = 7` in src/context/SubscriptionContext.tsx, no card involved). After it
  ends the app drops to the free tier. When the user then buys Annual, Apple's own 7-day free
  introductory offer on `com.clearnight.app.premium.annual` starts, and the charge comes 7 days
  later. So a paying user gets 14 days free.
- **Why it is not simply a bug:** Apple's trial has the card on file and charges unless
  cancelled; in RevenueCat on Dec 8, roughly 5 of 7 recent Annual trials converted
  ($12.99-16.93). The app's own trial needs the user to come back and decide later, which
  usually converts worse.
- **Options discussed:**
  - A. Drop the app's own trial: show the paywall with Apple's 7-day trial during onboarding,
    free tier if skipped. Claude's lean; standard pattern, most revenue per install.
  - B. Remove Apple's trial on Annual: buying after the app's trial charges right away. Ends the
    double week but loses the trial that converts well.
  - C. Keep both, reword the paywall honestly ("Start your free week").
- **Timing:** not during the Apple Ads test (section 6), so the two changes do not mix in the
  results. After the ~Dec 22 decision, ship it as its own before-and-after change.
- **Dec 9, 8:30 PM, Mike:** "I do like the idea of giving them the free week right away so Ill
  probably go with that, but youre right lets wait till after the ads run and we can test those."
  Leaning: free week at the start (either Apple's trial offered in onboarding, option A, or the
  app's own trial with no Apple trial after, option B; which one to confirm). Still waits until
  after the Apple Ads decision (~Dec 22). Asked Mike Dec 9 whether he wants Apple's trial in
  onboarding (card needed) or the app's no-card week with no second trial.
- **DECIDED, Dec 9, 8:35 PM (Mike): option A.** "lets them sign up right away and start the free
  trial or select skip for free tier." So: onboarding ends on the paywall offering Apple's 7-day
  free trial (Annual); "Skip" puts them on the free tier. The app's own 7-day no-card trial
  (`TRIAL_LENGTH_DAYS`) is removed for new installs. Build after the Apple Ads decision (~Dec 22),
  ship as its own release. Still to settle when building: what happens to people already in the
  app's trial when the update lands (let it run out), paywall copy ("Start your free week"), and
  the PostHog events to compare before and after.

## 6. Apple Ads test (started Dec 8, 2026) and one line for the next build

- **Running since Dec 8, ~9:35 PM ET** (Mike activated them): "ClearNight - US - Core (exact)"
  $3/day, max CPT $0.45, 17 exact keywords; "ClearNight - US - Discovery (broad + Search Match)"
  $1/day, max CPT $0.30. "ClearNight - US - Brand" built but left paused on purpose. Dive Tend's
  three campaigns paused. Account: Strange Glyph, LLC, org 23001290. Max spend $4/day.
- **Checks:** Friday Dec 11, 8:40 AM (are ads getting impressions?); weekly scheduled check
  Mondays 7:52 AM; fix-or-continue decision ~Dec 22, judged on cost per install. Revenue from ad
  installs can't be read until ~day 30-45 (sales arrive ~7 days after install via Apple's trial).
- **Value per install is uncertain:** Apple's cohort chart says ~$1.00-1.10 by day 35; the
  purchase-level data for Nov 8-Dec 7 (10 purchases, $97 proceeds, 175 downloads) says ~$0.55.
- **Next build, add one line:** `Purchases.enableAdServicesAttributionTokenCollection()` right
  after `Purchases.configure(...)` in src/context/SubscriptionContext.tsx. RevenueCat's Apple
  Search Ads integration was added Dec 8 (basic part done) but needs this token from the app
  before purchases can be tied to ad keywords.
- **Checked Dec 8, all fine:** purchases work end to end (a test purchase by someone else started
  an Annual trial and showed in RevenueCat within 2 minutes); RevenueCat starts at launch with the
  production key; App Store notifications point at the right RevenueCat address; agreements, bank,
  tax and all three products are active/approved. The 11-day gap with no sales (Nov 27-Dec 8)
  looks like a slow stretch, not a fault.
- **Screenshots "missing" in App Store search:** most likely normal iOS behavior. Since iOS 15 the
  App Store hides screenshots for apps already installed on that device. To confirm, search on a
  device without ClearNight. Apple Ads' preview does show the first three screenshots.
- **Not fixed yet:** the PostHog connection to Claude reports an invalid access token; reconnect it
  before checking paywall events.

