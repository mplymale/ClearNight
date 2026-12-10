# ClearNight 1.1.0 release log (Dec 5-6, 2026)

_Moved here from `NEXT-UPDATE.md` on Dec 9, 2026 (8:40 PM) so the plan file stays small enough
to sync. Items 8a to 8p of "Release": iPad check, screenshots, App Store Connect setup, builds 37
and 38. All finished; 1.1.0 went live Dec 7. Copied to the Claude project as "ClearNight 1.1.0
release log"._

8a. [x] **iPad check (new, Dec 5).** **Mike, Dec 5, 6:12 PM: "ok it works find on ipad".** Not told to Claude: which screens he looked at (share pop-up, paywall, ad banner, widget, rotation) or whether the iPhone was re-run afterwards; both asked. Original list: In Xcode pick an iPad simulator (or a real iPad) and Run.
       Look at, in portrait and landscape: launch screen; Forecast (swipe spots, rotate while
       on the second spot); Tonight; Map; Interests; Settings; Set Alert; a target detail; the
       factor sheet (tap Cloud); Add a Spot and My Spots sheets; Share (on iPad the share
       sheet is a pop-up and must appear, not crash); the paywall; the ad banner as a free
       user; the keyboard on Share an idea; the widget; two apps side by side. Then Run on the
       iPhone once more to confirm nothing changed there. Send Claude screenshots of anything
       off. If 37 was already uploaded to Apple, tell Claude: the next upload must be 38.
    - Mike, 6:18 PM (iPhone screenshot of Tonight): too much space under the "Best window" line
      in the hour-by-hour card; "just match the top padding". FIXED 6:20 PM: the line had 22 pt
      of extra space left over from the old drawer; removed, so bottom = top (14 pt), also on
      nights with no best window. Type-check clean. Needs a new Run to see it.
    - Mike, 6:19 PM, about the iPhone after the iPad change: "everything else looks good".
8b. [x] iPad screenshots for the App Store. **Made Dec 5, 6:58 PM (Mike, 6:23 PM: "get the
       screens shots for me and also build them in figma. use the exact same ones as we use
       for the iphone").** Six slides, 2064 x 2752 (iPad 13-inch), the same six screens and
       headlines as the iPhone set in `Appstore_screenshots/framed/` (home, locations, target,
       conditions, alert, spots).
       - **REDONE WITH REAL CAPTURES, Dec 5, 7:25 PM (Mike, 7:02 PM: "lets get the screens from
         the simulator so they are real").** Claude built and ran the app on the iPad Pro
         13-inch (M5) simulator from Xcode on the Mac, went through onboarding, added the six
         spots, and saved six real screens (2064 x 2752) with Simulator's Save Screen. Real
         status bar, real forecasts fetched tonight. The earlier browser renders are retired
         (moved to `_to_delete/ipad-web-renders/`).
       - Files on the Mac: `Appstore_screenshots/ipad/framed/iPad13_01...06.png` (the slides,
         ready to upload, no transparency) and `Appstore_screenshots/ipad/simulator/` (the six
         bare captures).
       - Figma: "ClearNight App Store screenshots (iPad 13-inch)", in Mike's drafts,
         https://www.figma.com/design/Rkj4StSudNWKS0KGcHoUgi . Each slide is a frame with
         editable label, headline and subline, a device frame, and the screen as an image
         fill (now the simulator captures); each frame has a PNG export setting.
       - Things in the real captures Mike should know: (1) the two Forecast screens show the
         "Premium trial · 7 days left / Upgrade" strip, because a fresh install is in its
         trial and this is a release build with no switch for it; (2) the status bar shows
         the real time (7:22 PM), not Apple's customary 9:41; (3) spot order is Acworth first
         (added in onboarding), then the five dark sites; (4) the target is Triangulum Galaxy
         (Milky Way core is not up in December); (5) Set Alert opens as a centered sheet on
         iPad; (6) Black Canyon's Forecast lists one target tonight, so that screen has
         empty space.
       - Left on the Mac for Mike: Xcode's run destination is now "iPad Pro 13-inch (M5)"
         (switch back to the iPhone before the next phone Run; archiving is not affected);
         Simulator is open with the app installed; seven "Simulator Screenshot" files are on
         the Desktop (Claude cannot delete there). The simulator install signed in as a new
         anonymous user and saved its six spots to Supabase, like any new install.
       - Note for the record: Claude asked Xcode to change destination through its menu and
         the tool reported the action refused, yet the destination had changed. Reported to
         Mike as it happened.
       - Figma's Space Grotesk has no SemiBold weight, so the headline is Bold (the iPhone
         set looks SemiBold). Slightly heavier; Mike to judge.
       - The iPhone set itself is from July and shows the old layout (the "Tonight's sky"
         drawer, no tab bar). It needs redoing for 1.1.0 too; not done.
       - Found and FIXED while making them (both iPad-only, both committed): the star on the
         light pollution scale was pulled wide; on target detail the altitude chart stayed
         phone-sized and the stat tiles left a gap on the right. Phone layout unchanged
         (checked at 393 wide). Needs a new Run.
       - Side effect to know: one test run let the app sign in to Supabase, which created
         ONE extra anonymous profile row (no spots or alerts). Later runs used a fake
         sign-in. Not removed; say the word and Claude deletes it.
       - Slides 2, 3 and 6 show empty dark space under the content: that is the stretched
         layout on short screens, shown as it is.
8. [x] Archive in Xcode with test ads off, upload to TestFlight. **Uploaded Dec 5, 7:42 PM, build 37.**
       Xcode status "Uploaded with warnings"; the one warning (Claude read the status log): built
       with the iOS 26.2 SDK, and "starting April 2027" uploads must use the iOS 27 SDK (Xcode 27).
       Does not affect 1.1.0. It CONFIRMS the April 2027 deadline that was an estimate in section 1.
       Mike started the archive Dec 5, 7:26 PM. Reminder given: Stop the simulator run and set
       the destination to "Any iOS Device (arm64)" first (Archive is greyed out on a simulator).
       Build number 37 is fine: checked TestFlight at 7:29 PM, the newest build Apple has is
       1.0.7 (35), "Ready to Submit" (so that EAS build did reach Apple after all); no 1.1.0
       build yet.
8c. [x] **Version 1.1.0 created in App Store Connect, Dec 5, 7:29 PM (Mike, 7:26 PM: "go ahead
       and create a new version in connect while I do this").** Status "Prepare for
       Submission". "What's New in This Version" holds the drafted text plus one added line,
       "ClearNight now runs on iPad." (Claude's addition; Mike to confirm). Saved and re-read
       after a reload. First attempt typed into the old 1.0.6 text that Apple pre-fills; caught
       and replaced before saving. NOT done: build not attached (none uploaded yet), no
       screenshots uploaded, description / keywords / promotional text untouched, "Add for
       Review" NOT pressed. Notices on the page, none blocking: age-rating answers (location
       sharing, dating) due by Jan 15, 2027; two China mainland filings due Jan 31, 2027;
       Apple's holiday notice on the Apps page says review may be slower around late December.
8d. [x] **iPad screenshots uploaded to App Store Connect, Dec 5, 7:35 PM (Mike, 7:33 PM: "go
       ahead and also upload the ipad screen you made").** The six slides from
       `Appstore_screenshots/ipad/framed/` are in the 1.1.0 version's iPad 13" display slot,
       in order 01 home to 06 spots ("6 of 10 App Screenshots"); checked after a page reload.
       Apple uses this set for all iPad sizes. The iPhone slot still holds the July set (old
       layout); the new "iPhone Duo" and Apple Watch slots were not touched.
8e. [x] **Build 37 attached to version 1.1.0 and saved, Dec 5, 7:54 PM.** "Add for Review" NOT pressed.
8f. [x] **Reinstall finding, Dec 5, 7:48 PM.** Mike deleted the app and installed the TestFlight
       build. That made a NEW anonymous account (the sign-in is stored inside the app), so his 7
       spots and 2 alerts stayed on the old account and the phone starts empty. True for every
       user who reinstalls or changes phones; not new in 1.1.0. Fix needs a real sign-in (for
       example Sign in with Apple): candidate for the top of the after-launch list. At Mike's
       "yes" (7:51 PM) the old account's two alerts were deleted so they cannot fire (its 7
       spots were left). Not yet checked: whether the new install registered a push address.
8g. [x] **Screenshots redone with the new tab bar and a Map slide, Dec 5, 8:17 PM (Mike, 7:51 PM:
       "update the screen shots for iphone and ipad with new features and the new navbar ...
       similar pages as before but also add in the map for both").**
       - iPad: slide 07 "Find darker skies, / anywhere" (Map, Southeast US) added; the six
         existing iPad slides already showed the tab bar. App Store Connect iPad slot: 7 of 10.
       - iPhone: all seven slides new, from real iPhone 17 Pro Max simulator captures (1320 x
         2868): 01 Grand Canyon NP forecast (score 90), 02 Deerlick forecast, 03 Triangulum
         Galaxy, 04 Light pollution sheet, 05 Set Alert, 06 My Spots, 07 Map (California).
         App Store Connect iPhone slot: 7 of 10, in order, checked after a reload; they
         replaced the July set for 1.1.0.
       - Apple's iPhone slot now only takes 6.1"/6.3" sizes (1206 x 2622 or 1179 x 2556) and
         refused 1320 x 2868 ("File dimensions are invalid"). The uploaded files are the
         same slides scaled to 1206 x 2622 (proportions differ by 0.07%).
       - Files: `Appstore_screenshots/iphone/framed/` (1320 x 2868 masters),
         `iphone/uploaded_1206x2622/` (what Apple has), `iphone/simulator/` (bare captures),
         `ipad/framed/iPad13_07_map.png`, `ipad/simulator/iPad13_sim_07_map.png`.
       - Figma (same file): iPad page has frame "iPad 13 / 07 Map"; new page "iPhone 6.9-inch
         (1320 x 2868)" with seven editable frames.
       - **Map moved to slot 2 in both sets, Dec 6, 9:52 AM (Mike, 9:50 AM: "make sure the map
         screens are towards the beginning on both").** Order now: home, map, locations, target,
         conditions, alert, spots; checked after a reload on iPhone and iPad.
       - **Slides 3 and 4 swapped in both sets, Dec 6, 9:54 AM (Mike, 9:53 AM: "swap slides 3
         and 4 ... so it gives variety").** Order now: home, map, target, locations, conditions,
         alert, spots; checked after a reload on iPhone and iPad.
       - For Mike to judge: (1) done, see the line above. (2) The Forecast slides show the "Premium trial" strip. (3) The iPhone
         simulator already held an older test install with CalStar and Houge Park; Claude
         added Acworth, Deerlick, Death Valley NP and Grand Canyon NP and removed nothing, so
         My Spots lists six, CalStar first. (4) "Deerlick Astronom..." is cut off in the
         header on iPhone. (5) "iPhone Duo" and Apple Watch slots untouched.
       - **App finding (in build 37, not fixed):** on a PRIME target's detail screen,
         Magnitude and Apparent size show a dash ("—") although the catalog has the values
         (Triangulum: 5.7 and 62'). `app/object-detail.tsx` line 312 sets them to a dash when
         the target is the prime one. Visible in slide 03 of both sets. A fix needs build 38.
       - Left on the Mac: Xcode run destination is "iPhone 17 Pro Max" simulator (set back to
         "Any iOS Device (arm64)" before the next archive, or to the phone for a Run); both
         simulators open; ten "Simulator Screenshot" files on the Desktop; extras in
         `_to_delete/iphone-shot-extras/`.
       - Could not do in the simulator from the background: swipes and scrolling, and closing
         the factor sheet (the app had to be relaunched). No effect on the results.
8h. [x] **Full check of App Store Connect before Mike submits, Dec 6, 9:58 AM (Mike, 9:56 AM:
       "double check everything in connect. I will submit myself when done").** Mike will press
       Add for Review himself.
       IN PLACE: version 1.1.0 "Prepare for Submission"; build 37 attached; What's New is the
       1.1 text (1,212 characters, iPad line in, no old 1.0.6 text); nothing unsaved; iPhone and
       iPad screenshots 7 each, same order after Mike's own re-arrange: home, map, target,
       conditions, alert, spots, locations; header and search-results images present (the
       brand images from before, not screenshots, nothing to select); keywords, URLs,
       copyright, contact details filled; sign-in not required (correct); release set to
       "Automatically release this version" and "all users immediately".
       NOT RIGHT YET, for Mike to decide (nothing changed by Claude):
       (1) App Review notes are still the 1.0.6/1.0.7 ones (AdMob, Siri, trial fix). They
           should describe 1.1.0. Draft given to Mike in chat.
       (2) Description is the old one: no Tonight, map, widget, new alerts or iPad.
           Promotional Text is empty. Neither blocks review.
       (3) Automatic release: the update goes live the moment Apple approves. The website
           privacy page with the device-details wording is still unpublished, so publish it
           first or switch to manual release.
       (4) App Privacy label: device model, iOS version and screen size are now sent with
           analytics but no matching data type is declared (declared: Advertising Data, User
           ID, Purchase History, Other User Content, Precise Location, Product Interaction,
           Device ID). Probably wants "Other Diagnostic Data" or "Other Data" for Analytics,
           not linked. Mike's declaration to make; Claude is not a lawyer.
       (5) Build 37 shows a dash for Magnitude and Apparent size on the top target (see 8g).
       (6) iPhone Duo slot is empty (Apple scales from the iPhone set).
       (7) TestFlight pass (step 9): Mike has not reported the result.
       Not due now: age-rating answers (Jan 15, 2027), China filings (Jan 31, 2027).
8i. [x] **App Store Connect text updated and saved, Dec 6, 10:03 AM (Mike, 10:02 AM: "yes update
       everything like I asked you to but do not submit for me").** Review notes now describe
       1.1.0; Description rewritten in the same voice with Tonight, Dark Sky Map, Premium
       alerts, widget and iPad (1,040 characters); Promotional Text filled (149 characters).
       Checked after a reload. NOT changed, still Mike's call: automatic release, the App
       Privacy label, the website privacy page. Add for Review NOT pressed.
8j. [x] **Map search, "See on dark map" and the dash fix: DONE in code, Dec 6, 10:23 AM (Mike,
       10:06 AM: "ok lets do it"). Build number is now 38. Needs Mike's archive and upload.**
       - Dark Sky Map: search field at the top (certified dark sky places first, then the
         phone's place search, same as Add a Spot). Picking a result flies there, drops a pin
         and opens the card with Bortle, distance, Save as spot, Open in Maps.
       - Forecast: "See on dark map" row under the share row; opens the Map tab on that spot.
       - Target detail: the top target now shows its Magnitude and Apparent size.
       - Files: `app/(tabs)/map.tsx`, `app/(tabs)/index.tsx`, `app/object-detail.tsx`,
         `src/services/skyObjects.ts`, `src/data/mockForecast.ts`, `app.json` (build 38); local
         Xcode files also set to 38. New analytics events: `map_search_picked`,
         `forecast_see_on_map`.
       - Checked: type-check clean, iOS bundle builds, and on the iPhone 17 Pro Max simulator:
         search "Death Valley" listed the park (Dark Sky tag) and the town, picking the town
         flew there and showed its card with Save as spot; "See on dark map" from Deerlick
         opened the map on Deerlick; Triangulum showed 5.7 and 62'.
       - NOT checked: a real phone (keyboard over the map), iPad, night vision, a free user
         (Save goes to the paywall as before), no connection.
       - STILL TO DO after build 38: new slides for Map (search field), Forecast (new row) and
         Target (values instead of dashes), on iPhone and iPad; attach build 38 in App Store
         Connect in place of 37; What's New could mention map search.
8k. [x] **Privacy and release, Dec 6, 10:17 AM (Mike, 10:06 AM: "make automatic release and do what
       you need to do for both privacy things").**
       - Release: already "Automatically release this version", all users at once. No change.
       - App Privacy label: added "Other Diagnostic Data", used for Analytics, not linked to
         identity, not used for tracking; PUBLISHED (it is live on the store page now). Not
         linked matches how Product Interaction was already declared. Mike's declaration;
         Claude is not a lawyer.
       - Website privacy page: committed in `marketing-site` (device details wording, dated
         December 5, 2026). **PUBLISHED Dec 6, 10:28 AM (Mike, 10:25 AM: "go ahead an publish the
         privacy stuff").** The Mac could not push (no GitHub sign-in there), so the same commit
         (f18e5c1) was pushed through the session's own GitHub connection after Mike's go-ahead.
         Checked on https://clearnightapp.com/privacy: dated December 5, 2026, device details
         sentence present. The Mac's `marketing-site` copy holds the same commit, so nothing
         there is out of step.
8l. [x] **Forecast links redesigned as one row of chips: DONE in code, Dec 6, 10:41 AM (Mike,
    10:32 AM: "Im not really liking the cluster of links now under the forcast days. I think we
    should redesign those."; 10:38 AM: "Lets go with A but maybe make the vertical height a
    little shorter").** NOT yet seen running: Xcode's destination is Mike's iPhone, so Claude did
    not press Run.
    - **Before:** four gold text links in three rows (Set an alert for this location / Share this
      forecast | Share the app / See on dark map).
    - **Now (option A):** one row of three equal chips under the day strip: **Alert**, **Map**,
      **Share**. Chips are 36 pt tall (the mock-up was 46; touch area is still 44), accent-tinted
      border and fill, icon plus one word. "Alert" reads "Alert set" when one exists.
    - **Share** swaps the row in place for "This forecast" / "The app" / a close X, then swaps
      back. No system sheet, so it keeps the app's colours in night vision and needs no pop-over
      anchor on iPad. (Claude first described this as a small sheet; changed for those reasons.)
    - **Free accounts:** two chips (Map, Share); no Alert chip, same as before (alerts are Premium).
    - **Files:** `src/components/home/ShareForecast.tsx` (new `ForecastActions`, replaces
      `ShareForecast`; bell and pin icons moved here), `app/(tabs)/index.tsx` (old three rows and
      their styles removed). New analytics event `forecast_share_opened`; the existing events
      (`forecast_shared`, `app_shared`, `forecast_see_on_map`, ...) are unchanged.
    - **Checked:** TypeScript clean, iOS bundle exports. **Mike, 10:44 AM: "looks great"; 10:47
      AM: "spacing looks good on iphone, checking on ipad next"; 10:51 AM: "ok looks good on
      both, archiving now"** (iPhone and iPad). **Not checked:** night vision, free account,
      long "Preparing..." label.
    - **Build 38 archive started by Mike, Dec 6, 10:51 AM.** Contains 8j and 8l. **Uploaded;
      Mike, 11:02 AM: "ok its processing in connect now"; 11:03 AM: "its ready now".**
    - **Build 38 attached to version 1.1.0 in place of 37 and saved, Dec 6, 11:04 AM;** checked
      after a reload (Build: 38, 1.1.0). Add for Review NOT pressed (Mike submits himself).
      Next: redo the Map, Forecast and Target slides (iPhone and iPad); the simulators still
      hold the older build, so Xcode's destination must be switched to a simulator first.
    - **Options shown to Mike** on a design canvas ("ClearNight Forecast actions: options"): A one
      row of chips (picked), B icons in the header, C row under the tiles.
8m. [x] **Screenshots redone for build 38 and uploaded, Dec 6, 11:38 AM (Mike, 11:05 AM: "yes and
    also dont forget to attach the new screens for approval in connect"; "keep the exact order I
    have them in connect now as well"; 11:28 AM: "im stepping out to run errands. please finish
    everything while im out").** Add for Review NOT pressed.
    - **Five slides per device were affected, not three:** both Forecast screens (old link rows),
      the conditions sheet (old rows blurred behind it), Target (dashes) and Map (no search).
      Alert and Spots were unchanged and were re-uploaded as they were.
    - **New captures (build 38 code, Release, simulators):**
      iPhone 17 Pro Max: home = Grand Canyon NP tonight (Excellent, 7:43pm-6:43am); "Any dark
      site" = Death Valley NP tonight (was Deerlick, which is clouded out tonight, "No window");
      target = Triangulum Galaxy (Magnitude 5.7, Apparent size 62'); conditions = Grand Canyon
      light pollution sheet; map = search "Death Valley" with its two results, no keyboard.
      iPad Pro 13-inch: home = Acworth, MONDAY selected (tonight is Fair, 73% cloud; Monday
      Excellent, as the old iPad slide also showed a later day); "Any dark site" = Death Valley
      NP tonight; target = Andromeda Galaxy (3.4, 178'); conditions = Acworth light pollution
      sheet; map = Southeast US with search "Death Valley" (on-screen keyboard hidden for the
      capture, then turned back on).
    - **Figma** (same file): the five screens on both pages replaced; headlines and sublines
      unchanged.
    - **Files on the Mac:** `Appstore_screenshots/b38/` with `iphone_sim/`, `ipad_sim/` (bare
      captures), `iphone_framed/` (1320 x 2868), `iphone_upload_1206x2622/` (what Apple has),
      `ipad_framed/` (2064 x 2752). The older sets in `iphone/` and `ipad/` are left as they were.
    - **App Store Connect:** in each slot, Remove All (the old images stay in the Asset Library),
      then the seven uploaded one at a time in Mike's order: home, map, target, conditions,
      alert, spots, locations. Checked after a reload: iPhone 7 of 10 and iPad 7 of 10, in
      order. Build 38 still attached. Nothing else on the page changed.
    - **Seen once on iPad, not investigated:** from a target opened on Forecast, the top-left
      "< Tonight" link opened "Tonight's Plan" (empty) instead of going back to Forecast; its
      own back then returned to Forecast. Not checked on iPhone. Not a blocker; for after
      submission.
    - **Left on the Mac:** Xcode destination is now the "iPad Pro 13-inch (M5)" simulator (set
      "Any iOS Device (arm64)" before any archive); both simulators open; Simulator Screenshot
      files on the Desktop (Claude cannot delete there).
    - **Follow-on:** the Forecast screenshot slide (iPhone and iPad) must show the chips. Done in 8m.
8n. [x] **Final App Store Connect check, Dec 6, 1:42 PM (Mike, 1:40 PM: "ok everything looks good,
    do one more check in connect to make sure").** Read-only; nothing changed. Version 1.1.0
    "Prepare for Submission", nothing unsaved; build 38 attached; iPhone and iPad 7 of 10 each,
    new images, in Mike's order (home, map, target, conditions, alert, spots, locations);
    Promotional Text 149, Description 1,040, What's New 1,212, Review notes 449 characters;
    keywords and support URL filled; release: automatic, all users at once, keep existing
    rating; App Privacy published (8 data types incl. Other Diagnostic Data), privacy URL
    clearnightapp.com/privacy; TestFlight: 1.1.0 (38) and (37) both "Ready to Submit"; build
    38 shows no TestFlight installs yet (37 had 3), so 38 has only been run on Mike's phone from
    Xcode, not installed from TestFlight. Add for Review NOT pressed.
8o. [x] **What's New: Interests got its own call-out, Dec 6, 1:43 PM (Mike, 1:42 PM: "I think
    "whats new in this version" should have the new interests/ features on its own call out").**
    Saved and checked after a reload (1,212 -> 1,466 characters). Changes:
    - New section after DARK SKY MAP: "NEW: INTERESTS / Tell ClearNight what you chase: the Milky
      Way, deep sky objects, planets, meteor showers, aurora, or space stations and rocket
      launches. Your picks show first on Tonight, and on your Forecast when they're up. Change
      them any time in the new Interests tab." (Wording from the Interests screen's own text.)
    - The old "Pick what you care about in the new Interests tab." bullet under ALSO NEW removed.
    - DARK SKY MAP line now starts "Search any place or dark sky park, tap anywhere..." (the map
      search Claude had offered; Mike can say to drop it).
    Nothing else on the page changed. Add for Review NOT pressed. The app's own in-app "What's
    new" card (in the build) was not changed; it would need a new build.
8p. [x] **Large-iPhone screenshots fixed, Dec 6, 2:00 PM (Mike, 1:47 PM: "you havent added the new
    images to be reviewed"; 1:58 PM: "just do what we need to do to fix it").**
    - **Missed in 8m:** Media Manager has a separate optional slot, "iPhone with Dynamic Island
      (large display)" (6.5/6.7/6.9-inch, Pro Max and Plus). It still held the OLD Dec 5 set: 6
      slides, Milky Way Core, no Map. "iPhone with Face ID (large display)" borrowed that set.
      The version page only shows the 6.3-inch slot, so 8h, 8m and 8n did not see it. All other
      iPhone sizes and all iPad sizes already used the new sets.
    - **Mike had added 1.1.0 to a draft submission at 1:46 PM** (not submitted), which locks
      screenshots. Claude removed 1.1.0 from that draft (not submitted; version back to
      "Prepare for Submission"; the empty draft disappeared).
    - Large slot: Remove All (old images stay in the Asset Library), then the seven 1320 x 2868
      masters uploaded one at a time in Mike's order (home, map, target, conditions, alert,
      spots, locations). Checked after a reload: 7 of 10, in order; "Face ID (large display)"
      now shows the new set. Build 38 still attached.
    - **Mike to do:** press Add for Review again, then Submit for Review.
