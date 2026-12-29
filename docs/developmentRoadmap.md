# Development roadmap

Plan for the Hank Tech Z-Wave app after the code review of v1.3.1 (branch `SDK3`, 2026-11-17): dependency and Node.js
update, settings that write to the wrong parameter, robustness, and the Hank devices that are not supported yet.
Checked against the source of `homey-zwavedriver` 2.1.10 (lockfile), 2.2.0 and 2.2.6, the Z-Wave JS device files of
Hank (`packages/config/config/devices/0x0208/`, 15 files), the device manuals (see `docs/manual_review.md`), the GitHub
issues and PRs and the community topic (#162). No device has been tested yet.

This is a **Z-Wave** app: it uses `homey-zwavedriver`, not `zigbee-clusters` / `homey-zigbeedriver`. The 802.15.4
sniffers cannot capture Z-Wave, so validation on a device uses the Homey driver log (`enableDebug()`, `printNode()`)
instead of captures.

## How priorities are set

1. **Broken functions first.** Settings that write to the wrong parameter or with the wrong meaning, capabilities that
   never update, flow cards that are never triggered.
2. **Reported issues.** GitHub issue #10 (closed without a fix) and the community topic (#162).
3. **No risk for existing users.** Flow card ids, capability ids, setting ids and device ids stay the same; cards that
   are no longer needed are marked `deprecated` (existing flows keep working), not removed. A setting whose meaning
   changes gets a new id, so the stored value of the old one is not written to the new parameter.
4. **Same structure as the Aqara app.** Shared base class in `lib/`, `driver.implementation.md` per validated driver,
   translations in all Homey languages, concise changelogs with model numbers.

Legend: ✅ done, 🚧 in progress, ❗ open GitHub issue / forum report, 💡 feature request, 🔍 to verify on a device.

## Current state (v1.3.1)

| Item | State |
| --- | --- |
| SDK | 3, `compatibility >=5.0.0`, platform `local`; v1.3.1 is live in the App Store |
| `homey-zwavedriver` | 2.1.10 (lockfile, 2022-05); latest 2.2.6 (2026-09-07) |
| Node.js | `engines >=12.16.1`; Homey runs apps on Node.js 22 from v12.9.0 (see the DoorBird app) |
| Dev tooling | eslint 6, `eslint-config-athom` 2.1; no `lint` script; `run` script calls the old `athom` CLI; `package.json` version 1.0.0 (app is 1.3.1) |
| Lint | 69 errors (eslint-config-athom), none auto-fixable: camelcase 22, tabs 19, `hasOwnProperty` 16, unused vars 6, `new Buffer` |
| `npm audit` (production) | 0 vulnerabilities |
| `homey app validate --level publish` | passes, with the warning `drivers.HKZW-FLD01: duplicate zwave setting index 19` |
| Drivers | `HKZW-DWS01` door / window sensor, `HKZW-FLD01` flood sensor, `HKZW-MS01` multisensor, `HKZW-MS02` motion sensor, `HKZW-RGB01` RGB bulb, `HKZW-SCN01` / `HKZW-SCN04` scene controllers (1 / 4 buttons), `HKZW-SO0x` smart plug |
| Code | six drivers are thin `registerCapability` wrappers; SCN01 and SCN04 are copies; the tamper parser is copied in FLD01 and MS02 |
| Translations | en, nl (partly: several English labels are Dutch) |
| Open PRs / issues | none open. #10 (smart plug does not switch, 2020) was closed without an answer; PR #11 (battery type DWS01) is already in `SDK3` |
| Branches | `master` (SDK2, stale), `SDK3` (baseline), `RGB01`, `support-RGB01`, `pr/3` (all merged or obsolete) |

### What changed in `homey-zwavedriver` 2.1.10 → 2.2.6

2.1.10 → 2.2.0: only `meterReset()` (options for Meter CC v6+); this app sends `METER_RESET` itself. `lib/` is identical
in 2.2.0 – 2.2.6 (see the Remotec roadmap); the differences are `engines.node >=22`, an `.nvmrc` (24), `require()` paths
and dev dependencies. Low risk, no behaviour change for this app; the value is staying on the supported release line
and Node 22.

## Release 1 — v1.4.0: bug fixes, dependencies, Node.js 22

| Item | Status | Notes |
| --- | --- | --- |
| FLD01 settings write to the wrong parameters | ✅ | the manual: 17 flooding alarm on / off, 18 shock alarm, 19 temperature report time (3 – 240), 20 high temperature value, 21 low temperature alarm on / off, 22 low temperature value (both 0.1 °C, −550 – 1250). The app: `flooding_alarm_interval` writes 1 – 255 to 17 (an on / off flag), `temperature_alarm_high` writes to **19** (the report time, duplicate index, the validate warning) and `temperature_alarm_low` writes to **20** (the high value). Move the thresholds to 20 / 22 with new setting ids, replace 17 by a checkbox "Flooding alarm" (new id), add 21. Details in `docs/manual_review.md` |
| SCN01 / SCN04 configuration lock is inverted | ✅ | parameter 254: 0 unlock, **1 lock**, default 0 (manual, Z-Wave JS). The app shows a checkbox "Enable configuration command" with default **true**, so it writes 1 and locks the configuration. Replace with a checkbox "Lock configuration" (new id, default false) |
| MS01 `alarm_tamper` never updates | ✅ 🔍 | registered on `SENSOR_MULTILEVEL`, for which `homey-zwavedriver` has no `alarm_tamper` parser: the capability stays empty. Use `NOTIFICATION` with the tamper parser of the MS02 / FLD01 (Event 3 / 9) 🔍 |
| Trigger card "The battery alarm turned on" is never triggered | ✅ | `battery_alarm` (SCN01 / SCN04) has no `trigger()` anywhere; the system `alarm_battery` card does the same. Trigger it from a capability listener on `alarm_battery` and mark it `deprecated` |
| Missing `.catch()` | ✅ | all `trigger()` calls (SCN01 / SCN04) and `setCapabilityValue()` in the RGB01 Basic report listener; an unhandled rejection can stop the app on Node 22 |
| `new Buffer()` | ✅ | deprecated; `Buffer.from([...])` in `app.js` |
| Dim level change: duration sent unconverted | ✅ | correction of the review: the card has `"duration": true`, so the duration is set; the app sent `duration / 1000` as is (fractions, > 127 s not in minutes, 0 s → factory default). Now encoded per Z-Wave (0 instant, 1 – 127 s, 0x80 – 0xFE = 1 – 127 min, 0xFF default). A failed command now fails the card instead of being swallowed by `.catch(this.error)` |
| Smart plug `measure_power` marked approximated | ✅ 🔍 | `capabilitiesOptions.measure_power.approximated: true` removed: the plug measures power. 🔍 check on a paired plug whether Homey drops the option for existing devices too, or only for new pairings |
| `homey-zwavedriver` 2.1.10 → 2.2.6 | ✅ | no relevant lib changes (see above) |
| Node.js 22 | ✅ | `compatibility >=12.9.0` and `engines.node >=22`, as the DoorBird app. Excludes Homey versions below 12.9.0 |
| `package.json` | ✅ | version in sync with the app, `lint` script (`eslint .`), `start` script as the Aqara app (`homey app run`), `.eslintrc.json` as the Aqara app |
| Lint clean | ✅ | `hasOwnProperty` → `Object.prototype.hasOwnProperty.call`, tabs, unused `Homey` imports, class names |
| Wrong texts | ✅ | MS01 `productDocumentation` links to the **HKZW-SO05** manual; English labels in Dutch (MS01 "blinde tijd", "Batterij rapportage interval", PIR hint; FLD01 "Overstromings alarm…"; SO0x option 2 of parameter 24); SO0x parameter 24 marks option 0 as "(default)" while the default is 1; MS01 temperature threshold label says °C, the unit is 0.1 °C; pairing texts of SCN01 / SCN04 say "O button" (manual: Z-button); `.homeychangelog.json` 1.3.0 and 1.3.1 have the same text |
| Migration of existing devices (decision 1) | ✅ 🔍 | one-time step in `onNodeInit`, guarded by a store flag (`migration_1_4_0`, `lib/migrateSettings.js`): copy the stored values of the old setting ids to the new ids and write the correct parameters. FLD01: 17 = `flooding_alarm` (on), 19 = `temperature_interval`, 20 / 22 = old `temperature_alarm_high` / `_low` × 10 (21 is not written: the device default is unclear). If Homey has dropped the old setting values, the defaults are written. A failed write leaves the flag unset and is retried at the next start; the values are copied only once. SCN01 / SCN04: 254 = 0 (unlock). Battery devices receive it at the next wake-up; log the result, never block `onNodeInit` |
| Translations (decision 3) | ✅ | all Homey languages as the Aqara and DoorBird apps (da, de, es, fr, it, ko, nl, no, pl, ru, sv), including the pairing texts, setting hints and flow cards (now en / partly nl) |
| SO0x power threshold default | ✅ | `Power_Threshold_W` default 0 (off); the hint, the manuals and Z-Wave JS say 50 W. Only the default for new devices changes |
| Device images and icons | ✅ | images from the original product photos with an equal margin on white (75 / 500 px, 1000 px for FLD01 and SO0x; the other photos are too small); icons and app icon on a 960 × 960 canvas, transparent, without the cut-off text in the FLD01 icon; MS01 pairing image pointed to a file that did not exist |
| Hints and model numbers | ✅ | factory reset (hold Z-button 20 s) in the removal texts of all drivers (RGB01: removing the bulb resets it); model numbers in the changelog |

## Release 2 — v1.5.0: robustness

| Item | Status | Notes |
| --- | --- | --- |
| Shared base classes in `lib/` | open | `HankSceneController` (SCN01 / SCN04: scene parsing, card triggers, duplicate filter), `HankBatterySensor` (battery, tamper parser, wake-up handling). Flow card run listeners move to the driver / app `onInit` (now registered in every `onNodeInit`: scene cards, SO0x reset card) |
| Scene controller: duplicate scene events | open | no check on the `Sequence Number`: a retransmitted `CENTRAL_SCENE_NOTIFICATION` triggers the flows twice. Drop a repeated sequence number per scene (as the duplicate filter of the Aqara buttons and the planned ZRC-90 fix) |
| Scene controller: pairing and link loss ❗ forum #20 – #23, #31 | open | SCN01 loses the link after the first key press and beeps 3 × (low battery or communication failure per the manual). 🔍 likely inclusion / route; the hints should name both beep signals (3 × low battery, 1 × communication failure) and the range test mode (hold Z 11 – 15 s) |
| Scene controller battery | open | the SCN04 has a rechargeable **LIR2450** (micro USB), the app says CR2450; battery reports are only sent after a key press (manual). `energy.batteries` → `INTERNAL`, mention it in the hint |
| Battery sensors: wake-up interval 🔍 | open | FLD01, MS01, MS02 set `wakeUpInterval: 0`: the device never wakes up by itself, so settings only arrive after a manual Z-button press (#5) and the battery level is only reported with an event. The FLD01 manual says it wakes up regularly. Choose a default (e.g. 12 h) per device after checking the range with `printNode()`; explain the manual wake-up in the settings hint |
| Smart plug switching ❗ #10, #4, forum 43713 | open | three independent reports (2018, 2020, 2021): meter values arrive, on / off does nothing. `onoff` uses `BASIC`; with a secure inclusion or a plug that only maps Basic partly, switching may fail while meter reports work. Use `SWITCH_BINARY` when the node has it, `BASIC` as fallback 🔍 |
| Smart plug meter peaks ❗ forum #36 | open | "absurd high" `meter_power` values on several plugs. Ignore a report that is lower than the last one (without a reset) or that jumps more than the plug can take (16 A × 230 V × interval); log the raw report 🔍 |
| Battery level above 100 % | open | DWS01, SCN01 and SCN04 sometimes report 102 – 254 % (see "Crash and diagnostic reports"). Homey refuses the value, but the parser of `homey-zwavedriver` still turns `alarm_battery` off. Ignore a report above 100, except 255 (battery low warning) |
| Pairing fails on v1.3.1 ❗ diagnostic report 2026-09-02 | open | "Not able to connect devices" (Homey 13.4.1), no device type and no errors in the log. v1.4.0 corrects the pairing instructions; ask for the model and the Homey pairing report when it is reported again 🔍 |
| Setting ranges | open | MS01 / MS02 PIR sensitivity 0 – 8 (Z-Wave JS 1 – 8, the hint says 0 = off) 🔍; SO0x intervals 0 – 2678400 (manual minimum 5 s for power / energy); unsigned flags where Z-Wave JS says unsigned |
| MS01 parameters | ✅ | parameters 13, 32, 171 – 174 and 181 – 184 are not in Z-Wave JS, but the HKZW-MS01 manual (v1.0, found 2026-12-29) lists them with the numbers and defaults the app uses. With battery power the report intervals also depend on the wake-up interval |
| FLD01 heat and temperature alarms 🔍 | open | `alarm_heat` only reacts to "Overheat" events; the low temperature alarm (parameter 21 / 22) would send "Under heat" (Heat notification event 6), which no capability shows. Check what the device sends |
| RGB01 report listener | open | the extra `BASIC_REPORT` listener overrides `dim` with Basic values (0 – 99); `ZwaveLightDevice` already handles `SWITCH_MULTILEVEL`. Keep only if `printNode()` shows the bulb reports via Basic (parameter 24 = 1 says it does) |
| Initial values | open | `alarm_*` and `measure_*` stay empty until the first report; read once at the first wake-up |
| `driver.implementation.md` per driver 🔍 | open | as the Aqara app: command classes and versions from `printNode()`, parameters checked against the manual and Z-Wave JS, report behaviour, wake-up |
| Compose clean-up | open | `pid` → `zwaveAllianceProductId`; `imageRemotePath` / `productDocumentation` links to `products.z-wavealliance.org` (old paths, 403 to curl); Z-Wave JS lists newer Alliance ids (DWS01 3896, FLD01 3895, MS02 3897) |

## Release 3 — v1.6.0: device coverage

| Item | Status | Notes |
| --- | --- | --- |
| 💡 HKZW-SO01 (plug with 2 USB ports) | open | Z-Wave JS: productType 0x0101 / productId **0x0005**. The README promises "Smart plug, including 2 USB ports", but `HKZW-SO0x` only matches productId 0x000a (SO05 0x0100 / SO03 0x0101). Same parameters (20, 21, 24, 27, 151, 152, 171 – 174): add the id to `HKZW-SO0x` 🔍 |
| 💡 HKZW-SO08 / Ness ZA-216001 | open | 0x0100 / 0x0019 and 0x0102 / 0x0029: other defaults (151 max 200 W, intervals min 3600 s, default 3600 / 7200 s), lock parameter 254, overload 11.5 A. Separate settings set, same device class |
| 💡 TechniSat SCN04 | open | rebranded SCN04, reported working with the Hank driver (forum #24). Mention in the README |
| 💡 Telldus door / window sensor | open | newer Telldus door sensors are registered as Hank (Hank ids); they pair as a basic Z-Wave device in the Telldus app and work with the Hank app (forum 51918, 2021). Mention in the README / driver name hint |
| 💡 HKZW-ACC01 IR transceiver | optional | in Z-Wave JS (0x0100 / 0x0007, parameters 93, 254, 255); out of scope without a device |
| SCN01 parameter 42 (duration) | open | in Z-Wave JS (0 – 255, default 255): duration of the commands sent to group 2 / 3. Add as setting 🔍 |
| RGB01 parameters 51, 61 | open | 51 wall switch on / off, 61 colour effects (Z-Wave JS). Effects as a dropdown setting or an action card |
| Reset parameter 255 | optional | SCN01 / SCN04 / RGB01 can be reset with parameter 255; Homey's own "reset" is enough, do not add as a setting |

## Custom flow cards vs. system flow cards

Checked against `homey-lib` 2.53.0 (capability definitions with their `$flow` cards) and the SDK documentation
(2026-11-17), the same check as in the Remotec roadmap. `homey-zwavedriver` 2.1.10 adds no flow cards for this app:
its `flows.json` only has cards for `ZwaveLockDevice` and `ZwaveMeteringDevice`, which this package does not export
(only `ZwaveDevice` and `ZwaveLightDevice`).

All capabilities of the Hank drivers are **system** capabilities, so Homey already generates their cards. The app has
no custom capabilities.

### Cards Homey already adds today

| Capability | Drivers | System cards | Custom card that overlaps |
| --- | --- | --- | --- |
| `alarm_battery` | DWS01, FLD01, MS01, MS02, SCN01, SCN04 | triggers "The battery alarm turned on / off", condition "The battery alarm is on / off" | ❌ `battery_alarm` (SCN01 / SCN04): **same title** "The battery alarm turned on", but it is never triggered. Users see the card twice, and a flow built on the custom card never runs |
| `measure_battery` | all battery devices | trigger "The battery level changed" | — |
| `alarm_contact`, `alarm_tamper`, `alarm_water`, `alarm_heat`, `alarm_motion` | DWS01, FLD01, MS01, MS02 | triggers on / off, condition | — |
| `measure_temperature`, `measure_humidity`, `measure_luminance` | FLD01, MS01 | trigger "… changed" | — |
| `onoff` | RGB01, SO0x | triggers on / off, condition, actions on / off / toggle | — |
| `dim` | RGB01 | trigger "The dim level changed", actions "Dim to", "Set relative dim-level" | `action_dim_startLevelChange` / `_stopLevelChange` only partly: a start / stop level change (dimming while a button is held) has no system card. Keep |
| `light_hue`, `light_saturation`, `light_temperature` | RGB01 | actions hue, colour, random colour, saturation, temperature | — |
| `meter_power`, `measure_power`, `measure_current`, `measure_voltage` | SO0x | trigger "… changed" | `SO0x_reset_meter`: no system card resets a meter. Keep |

### Custom cards and what happens to them

| Custom card | Type | System replacement | Plan |
| --- | --- | --- | --- |
| `battery_alarm` | trigger (app level, SCN01 / SCN04) | `alarm_battery_true` | release 1: trigger it from a capability listener on `alarm_battery` (only on false → true), so existing flows run again; `"deprecated": true`, so it disappears from the card list |
| `SCN01_scene`, `SCN04_scene` | trigger with button + key attribute dropdowns | none (the `button` capability is an action capability, class `sensor` has no cards) | keep; card listener to the driver `onInit` (release 2) |
| `SCN_button` | trigger with button / scene tokens | none | keep |
| `action_dim_startLevelChange`, `action_dim_stopLevelChange` | actions (RGB01) | none (`dim_relative` is a step, not a level change) | keep; fix the duration encoding (release 1) |
| `SO0x_reset_meter` | action | none | keep; card listener to the driver `onInit` (release 2) |

No migration to a major version is needed (unlike the Remotec AC capabilities): only `battery_alarm` overlaps, and it
can be deprecated without breaking flows.

## Community forum

Checked on 2026-11-18: the app topic [#162](https://community.homey.app/t/162) (38 posts, last 2023-08-29) and a forum
search for "hank", "HKZW", "SCN04", "SCN01" and the device types (plug, flood, motion, bulb, door, multisensor).
There are no other app topics; Hank is mentioned in about 60 other posts, mostly in device lists. Post numbers below
refer to topic #162 unless a topic id is given.

| Report | Device | Status | Plan |
| --- | --- | --- | --- |
| On / off does nothing, meter works (topic 43713, 2021; GitHub #4, #10) | SO0x | open, no answer | release 2: `SWITCH_BINARY` |
| "Absurd high" meter peaks on several plugs (#36, 2022) | SO0x | open, no answer | release 2: meter plausibility filter |
| Motion alarm does not turn off (#15, 2019) | MS02 | open, the reporter was asked to test via CLI; no follow-up | 🔍 release 2 / optional (parameter 18) |
| Link lost after the first key press, beeps 3 × (#20 – #23, 2020) and pairing fails (#25 – #31, 2022) | SCN01 | open, no solution | release 2: hints for the beep signals and the range test; 🔍 |
| Needs a recharge after one or two weeks (topic 893 post 3, 2018) | SCN04 | no follow-up | 🔍 the manual says about 6 months with wake-up interval 0. The driver sets no `wakeUpInterval`: set 0 explicitly so Homey never configures a periodic wake-up |
| Association with a dimmer from a Hank SCN01 does nothing (topic 15625, 2019) | SCN01 / SCN04 | solved by the users: enter `<node>.1` (multi channel) and wake up the controller before saving | hint in `associationGroupsOptions` of groups 2 – 9 |
| Insights averages 0 (#37 – #38, 2023) | SO0x | solved by reinstalling the app | none |
| Added as basic Z-Wave device (#7 – #14, 2018) | MS02 (productType 0x0300) | solved in v1.1.3 | none |
| TechniSat SCN04 support (#18 – #24, 2020) | SCN04 | works with the Hank driver | release 3: README |
| Telldus door sensor added as basic device (topic 51918, 2021) | DWS01 rebrand | works with the Hank app | release 3: README |
| Not compatible with Homey Pro (Early 2023) (#32 – #35, 2022) | all | solved: SDK3 v1.3.x is live | update the topic title ("v1.1.3 \| TEST v1.3.1") and the changelog post (still ends at v1.1.3) |
| Device could not be removed (topic 26187, 2020), zone / association problems on Homey 2.0 (topic 4964), devices dead after a backup migration (topic 152162, 2026) | various | Homey (Z-Wave stack) issues, not the app | none |

Feature requests: none open. The only requests (MS02 productType 768, TechniSat SCN04) are done or work already.

## Crash and diagnostic reports

Checked on 2026-12-29 for all builds. None of the reports blocks v1.4.0. "Caught" is checked in the source of
`homey-zwavedriver` 2.2.6 (`_setCapabilityValueSafe`, `.catch()` on the colour commands), not on a device.

| Error | Version | Count | Last seen | v1.4.0 |
| --- | --- | ---: | --- | --- |
| SO0x: `measure_power`, `meter_power`, `measure_voltage`, `measure_current` set to `undefined` | 1.2.0 | 9538 | 2026-12-09 | caught and logged |
| DWS01, SCN01, SCN04: `measure_battery` 102 – 254 | 1.2.0 | 13 | 2023-01 | caught, value refused; filter in release 2 |
| SO0x: `device_not_found` | 1.2.0 | 6 | 2023-01 | caught |
| RGB01: `SWITCH_COLOR_SET` without ACK or timeout | 1.2.0 | 5 | 2022-08 | caught |
| SO0x: "Class extends value" at the start (Homey 4.2.0) | 1.2.0 | 4 | 2020-11 | one-off |
| `Cannot find module 'homey'` (Homey 10.0.1 started the app with SDK v1) | 1.3.1 | 1 | 2023-10 | one-off, no cause found in the app |

v1.2.0 is still in use, also on Homey 13. Diagnostic reports: pairing fails (v1.3.1, 2026-09-02, see release 2) and a
SCN01 that stopped working and could not be added again (v1.2.0, 2022-08-02, same as the forum reports on the SCN01).

## Optional and open

| Item | Notes |
| --- | --- |
| ❗ #10 smart plug does not switch | closed without an answer (2020); refer to release 2 (`SWITCH_BINARY`) and close with a comment |
| ❗ forum #15 MS02 motion does not turn off | see "Community forum"; the system parser accepts "Event inactive" with parameter 7 / 8. 🔍 check what the MS02 sends with parameter 18 (cancellation delay) = 0 |
| Stale branches | `master` (SDK2), `RGB01`, `support-RGB01`, `pr/3`: make `SDK3` the default branch as for the other apps |
| Homey CLI | 4.4.0 installed, 4.6.3 latest |
| eslint 9 / `eslint-config-athom` 4 | together with the other apps, not per app (Frient: peer dependency conflict) |

## Implementation plan

Work on a feature branch from `SDK3`, one focused commit per step, `homey app validate --level publish` and lint after
every step. Release 1 needs no device; releases 2 and 3 need testers (there are no Hank devices on the development
Homey).

| Step | Release | Commit(s) | Device needed |
| ---: | --- | --- | --- |
| 0.1 | 1 | `homey-zwavedriver` 2.2.6, Node.js 22 (`compatibility >=12.9.0`, `engines.node >=22`) | no |
| 0.2 | 1 | `package.json` (version, `lint` / `start` scripts), `.eslintrc.json` as the Aqara app | no |
| 0.3 | 1 | lint clean, no functional change | no |
| 1.1 | 1 | FLD01 parameters 17 – 22 with new setting ids | no |
| 1.2 | 1 | SCN01 / SCN04 "Lock configuration" (254, new id, default off) | no |
| 1.3 | 1 | migration of existing devices (FLD01 values, SCN unlock) | no (🔍 confirm with a tester) |
| 1.4 | 1 | MS01 `alarm_tamper` via `NOTIFICATION` | no (🔍) |
| 1.5 | 1 | `battery_alarm` triggered from `alarm_battery`, `deprecated` | no |
| 1.6 | 1 | `.catch()`, dim duration encoding (`Buffer.from` done in 0.3) | no |
| 1.7 | 1 | SO0x: no `approximated`, threshold default 50 W | no |
| 1.8 | 1 | texts, hints (factory reset, Z-button), MS01 manual link | no |
| 1.9 | 1 | translations in all Homey languages (also ar, as the Remotec app), store readme per language | no |
| 1.10 | 1 | changelog with model numbers and version bump v1.4.0 (✅ 2026-12-29); open: test version in the App Store, request testers in topic #162 | no |
| 2.1 | 2 | `lib/HankSceneController`, `lib/HankBatterySensor`, card listeners to driver `onInit` | no |
| 2.2 | 2 | scene duplicate filter, battery level filter (also DWS01), `wakeUpInterval: 0` on SCN01 / SCN04, battery `INTERNAL` (SCN04), hints (beeps, range test, `<node>.1` associations) | SCN01 / SCN04 |
| 2.3 | 2 | SO0x `SWITCH_BINARY` with `BASIC` fallback, meter plausibility filter | SO05 / SO03 |
| 2.4 | 2 | wake-up intervals and first read of FLD01 / MS01 / MS02, MS01 parameter set, MS02 motion reset | FLD01, MS01, MS02 |
| 2.5 | 2 | RGB01 Basic report listener (keep or remove), `driver.implementation.md` per tested driver | RGB01 + the above |
| 3.1 | 3 | SO01 id in `HKZW-SO0x`, SO08 / Ness settings set | SO01, SO08 |
| 3.2 | 3 | SCN01 parameter 42, RGB01 parameters 51 / 61 | SCN01, RGB01 |
| 3.3 | 3 | README (TechniSat SCN04, Telldus door sensor), close #10, `SDK3` as default branch, forum topic title and changelog post | no |

## Test plan

| Release | Devices | Checks |
| --- | --- | --- |
| 1 | any (Homey Pro 2023) | validate without the index 19 warning, lint, app starts on Node 22, migration runs once (store flag) and logs; with a tester: FLD01 parameters 17 / 19 / 20 / 22 read back after a wake-up, SCN 254 = 0, MS01 tamper on cover open |
| 2 | SCN01 / SCN04, SO05 / SO03, FLD01, MS01, MS02, RGB01 | `printNode()` command classes and versions; one trigger per key press (no duplicates); plug on / off with `SWITCH_BINARY`, meter without peaks; wake-up interval accepted, battery level reported; MS02 motion turns off; RGB01 dim value matches the bulb |
| 3 | SO01, SO08, SCN01, RGB01 | product ids recognised at pairing, parameters read back |

## Decisions (2026-11-18)

1. Existing devices are migrated once (option A): the FLD01 values are copied from the old setting ids and written to
   the correct parameters, the SCN01 / SCN04 configuration is unlocked (254 = 0).
2. `compatibility >=12.9.0` and Node.js 22: yes.
3. Translations in all Homey languages already in release 1.
