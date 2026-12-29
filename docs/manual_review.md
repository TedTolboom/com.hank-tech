# Driver implementation vs. device manuals

Review of the drivers on branch `SDK3` (v1.3.1) against the Hank manuals and the Z-Wave JS device files (2026-11-17).
The manuals and the Z-Wave JS files are kept outside the repository in `2WORK/` (next to the repo folder):

| Device | Manual | Source |
| --- | --- | --- |
| HKZW-FLD01 Flood Sensor | Z-Wave product manual (5 pages, firmware 01.02, Z-Wave id 0x0208.0x0200.0x000f) | doc.eedomus.com |
| HKZW-SCN04 Scene Controller | Operating manual (1 page) | doc.eedomus.com |
| HKZW-RGB01 RGB Bulb | Operating manual HKZW-RGB01-V1.0 | doc.eedomus.com |
| HKZW-SO05 Smart Plug | Operating manual (image only, no text layer) | doc.eedomus.com |
| DWS01, MS01, MS02, SCN01, SO01 / SO03 | not found: products.z-wavealliance.org returns 403 to curl, manuals.plus 403 | — |

Second source: the Z-Wave JS device files in `2WORK/zwavejs/` (`0x0208/*.json`, 15 files). Nothing has been checked on
a device yet; 🔍 marks what needs the Homey driver log (`printNode()`, configuration reports) to decide.

Legend: ✅ matches, ❌ deviates (fix), ⚠️ incomplete or misleading, 🔍 sources disagree / verify on a device.

## Overview of the main findings

| # | Driver | Finding | Impact |
| ---: | --- | --- | --- |
| 1 | FLD01 | ❌ Temperature thresholds on the wrong parameters: high → 19 (report time), low → 20 (high value). Manual: high 20, low 22 | saving the settings overwrites the report time with 400 (out of range) and sets the high alarm to the low value |
| 2 | FLD01 | ❌ Parameter 17 is "flooding alarm on / off" (0 / 1); the app writes a report interval 1 – 255 (default 5) | undefined value for an on / off flag |
| 3 | SCN01 / SCN04 | ❌ Parameter 254: 1 = **lock**. The app checkbox "Enable configuration command" defaults to true → writes 1 | configuration locked after the first save |
| 4 | MS01 | ❌ `alarm_tamper` registered on `SENSOR_MULTILEVEL` (no parser) | tamper alarm never updates |
| 5 | SO0x | ⚠️ Only productId 0x000a (SO05 / SO03); the SO01 with 2 USB ports (0x0005), which the README names, and the SO08 (0x0019) do not match | these plugs pair as a generic Z-Wave device |
| 6 | SCN04 | ⚠️ Battery is a rechargeable LIR2450 (micro USB), the app says CR2450 | wrong battery shown in the Energy tab |
| 7 | MS01 | ⚠️ `productDocumentation` links to the HKZW-SO05 manual; parameters 13, 32, 171 – 184 not in Z-Wave JS | 🔍 parameter set |
| 8 | battery sensors | ⚠️ `wakeUpInterval: 0` on FLD01 / MS01 / MS02; the FLD01 wakes up regularly per its manual | settings and battery level only after a manual wake-up |

## HKZW-FLD01 Flood Sensor

| Topic | Manual | Driver | |
| --- | --- | --- | --- |
| Ids | 0x0208 / 0x0200 / 0x000f | 520 / 512, 513 / 15 (Z-Wave JS also 0x0201) | ✅ |
| Command classes | Basic, Sensor Binary, Sensor Multilevel, Alarm (Notification), Battery, Wake Up, Configuration, Association, S0 / S2 | `NOTIFICATION` (water, heat, tamper), `SENSOR_MULTILEVEL`, `BATTERY` | ✅ 🔍 Sensor Binary unused |
| Inclusion | click Z-button once or triple click; LED blinks blue | "triple click secure, hold 3 s non-secure" | ⚠️ the manual has no "hold 3 s" |
| Exclusion | click once or triple click; LED blinks orange | triple click | ✅ |
| Factory reset | hold Z-button > 20 s | — | ⚠️ add to the hint |
| Wake-up | wakes up regularly; manual wake-up: press Z-button | `wakeUpInterval: 0` | ⚠️ finding 8 |
| Battery | 3.6 V (type not named) | `LS14250` | ✅ |

### Parameters

| # | Manual | Z-Wave JS | Driver setting | |
| ---: | --- | --- | --- | --- |
| 14 | Basic Set to group 2, 0 / 1, default 0 | default 1 | `BASIC_SET_command` checkbox, false | ✅ (Z-Wave JS default differs) |
| 15 | Basic Set value (255 / 0 or reversed), default 0 | same | `BASIC_SET_reversed` | ✅ |
| 17 | flooding alarm on / off, default 1 | same | `flooding_alarm_interval` 1 – 255 min, default 5 | ❌ finding 2 |
| 18 | shock alarm on / off, default 0 | default 1 | `Enable_tamper_alarm`, true | ✅ (default differs) |
| 19 | temperature report time 3 – 240, default 144 | "high temperature alarm on / off" | `temperature_interval` 3 – 240, 144 **and** `temperature_alarm_high` (size 2) | ❌ finding 1; 🔍 Z-Wave JS gives another meaning for 19 |
| 20 | high temperature value, 2 bytes, −550 – 1250 (0.1 °C), default 400 | −670 – 2570, default 1040 (US variant in °F) | `temperature_alarm_low` (×10) | ❌ finding 1 |
| 21 | low temperature alarm on / off ("size 0", default 1) | size 1, default 0 | — | ⚠️ add (size 1) 🔍 default |
| 22 | low temperature value, 2 bytes, default 0 | same | — | ❌ finding 1 |
| 24 | blinking LED on alarm, default 1 | same | `Enable_LED_alarm` | ✅ |
| 32 | low battery level 10 – 50 %, default 20 | same | `low_battery` | ✅ |

## HKZW-SCN01 / HKZW-SCN04 Scene Controllers

| Topic | Manual (SCN04) | Driver | |
| --- | --- | --- | --- |
| Ids | — | SCN01 0x0200 / 0x0201 / 0x0009, SCN04 0x000b (as Z-Wave JS) | ✅ |
| Battery | LIR2450 3.6 V rechargeable, micro USB, ~6 months | `CR2450` | ⚠️ finding 6 |
| Inclusion | non-secure: triple click Z-button (LED blue); secure: hold Z-button 3 s (LED green) | "hold the O button 3 s (secure)" | ⚠️ name of the button; non-secure path missing |
| Exclusion | triple click Z-button | triple click | ✅ |
| Factory reset | hold Z-button 20 s, release, short press within 3 s (LED yellow) | — | ⚠️ add to the hint |
| Key attributes | press 0, release 1, hold 2 (> 1 s, < 20 s) | "Key Pressed 1 time", "Key Released", "Key Held Down" | ✅ |
| Buttons | 4, scene number = button | button 1 – 4 | ✅ |
| Associations | group 1 lifeline (Central Scene + battery); 2 – 9 Basic / Multilevel per button; max 5 nodes | group 1 | ✅ |
| Wake-up | interval must be 0; manual wake-up: hold Z-button 3 s | none | ✅ |
| Battery report | after a key press; beeps 3 × below 20 % | `measure_battery`, `alarm_battery` | ✅ |
| Communication failure | beeps 1 × | — | ℹ️ explains forum reports #20 – #23 |
| Parameter 254 | 0 unlock, 1 lock, default 0 | checkbox "Enable configuration command", default true | ❌ finding 3 |
| Parameter 255 | reset (85) / reset and remove (1431655765) | — | ✅ (not needed as a setting) |
| Parameter 42 (SCN01, Z-Wave JS) | duration 0 – 255, default 255 | — | ⚠️ add 🔍 |

## HKZW-RGB01 RGB Bulb

| Topic | Manual | Driver | |
| --- | --- | --- | --- |
| Ids | — | 0x0100 / 0x0101 / 0x0004 (as Z-Wave JS) | ✅ |
| Inclusion / exclusion | toggle the wall switch off / on 3 × within 3 s, ending on | "Toggle the power on and off 3 times" | ✅ (add "within 3 s, end on") |
| Reset | exclusion or parameter 255 | — | ✅ |
| Colours | RGB, warm white, cold white, dimmable | `light_hue`, `light_saturation`, `light_temperature`, `dim` | ✅ |
| Parameter 21 | state after power failure 0 memorise / 1 on / 2 off, default 0 | `power_failure_reaction` | ✅ |
| Parameter 24 | notification on load change 0 / 1 / 2, default 1 | `status_change_notification` | ✅ |
| Parameters 51, 61 (Z-Wave JS) | wall switch, colour effects | — | ⚠️ optional |

## HKZW-SO0x Smart Plug

| Topic | Z-Wave JS | Driver | |
| --- | --- | --- | --- |
| Ids | SO05 0x0100 / 0x000a, SO03 0x0101 / 0x000a, SO01 0x0101 / 0x0005, SO08 0x0100 / 0x0019 | 0x0100, 0x0101 / 0x000a | ⚠️ finding 5 |
| 20 | overload protection 0 / 1, default 1 (SO05: "0.5 A", SO03 / SO01: 16.5 A) | checkbox, 16.5 A in the hint | ✅ |
| 21 | state after power failure | dropdown | ✅ |
| 24 | load change notification 0 / 1 / 2, default 1 | default 1, option 0 labelled "(default)", option 2 in Dutch | ⚠️ |
| 27 | indicator mode 0 / 1 | dropdown | ✅ |
| 151 | power threshold W, default 50 | default 0 | ⚠️ |
| 152 | power threshold %, default 10 | ✅ | ✅ |
| 171 – 174 | report intervals; power / energy 5 – 2678400 s (SO05), 0 = off on the SO03 | 0 – 2678400 | ✅ 🔍 minimum 5 |
| `measure_power` | measured | `approximated: true` | ❌ |

## HKZW-DWS01, HKZW-MS01, HKZW-MS02 (Z-Wave JS only)

| Driver | Topic | Z-Wave JS | Driver | |
| --- | --- | --- | --- | --- |
| DWS01 | inclusion | single or triple short press | "hold 3 s (secure)" | 🔍 |
| DWS01 | reset | hold Z-button > 20 s | — | ⚠️ hint |
| DWS01 | parameters 14, 15, 32 | as the app | — | ✅ |
| MS01 | tamper | — | `alarm_tamper` on `SENSOR_MULTILEVEL` | ❌ finding 4 |
| MS01 | parameter 12 | 1 – 8, default 8 | 0 – 8 (hint: 0 = off) | 🔍 |
| MS01 | parameters 13, 32, 171 – 174, 181 – 184 | not listed | settings | 🔍 finding 7 |
| MS02 | ids | 0x0200, 0x0201, 0x0300 / 0x0012 | same | ✅ |
| MS02 | parameters 12, 14, 15, 17 (shock), 18, 32 | as the app (12: 1 – 8) | 12: 0 – 8 | ✅ / 🔍 |
| MS02 | inclusion | click once or triple click; reset hold > 20 s | "triple click secure, hold 3 s non-secure" | 🔍 |
