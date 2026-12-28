#!/bin/bash
# Installs the APK on a running emulator, opens a place, casts, and saves screenshots to shots/.
set -u; P=com.hookem.game; mkdir -p shots
adb install -r HookEm.apk || exit 1
adb shell settings put system accelerometer_rotation 0; adb shell settings put system user_rotation 0
adb shell settings put secure immersive_mode_confirmations confirmed
adb logcat -c; adb shell am start -W -n $P/.MainActivity; sleep 20
snap() { adb exec-out screencap -p > shots/$1.png; }
# waits until a view has loaded and faded in (a virtual phone can take minutes); with a second name, until it differs from that one
clear_view() { for t in $(seq 1 45); do snap $1; python3 tools/ready.py shots/$1.png ${2:+shots/$2.png} && { sleep 6; snap $1; echo "$1 ready after $t looks"; return; }; sleep 4; done; echo "$1 never became ready"; }
clear_view 1-menu; read -r W H < <(python3 -c "from PIL import Image; print(*Image.open('shots/1-menu.png').size)"); echo "screen $W x $H"
adb shell input tap $((W*35/100)) $((H*78/100)); sleep 20; clear_view 2-pond 1-menu
adb shell input swipe $((W/2)) $((H*52/100)) $((W*49/100)) $((H*74/100)) 1500; sleep 12; snap 3-cast
adb shell input swipe $((W/2)) $((H*55/100)) $((W/2)) $((H*55/100)) 4000; sleep 2; snap 4-reel
adb shell dumpsys vibrator_manager > shots/vibration.txt 2>&1 || adb shell dumpsys vibrator > shots/vibration.txt 2>&1
grep -q "$P" shots/vibration.txt && echo 'vibration reached the phone' || echo 'WARNING: no vibration recorded (this virtual phone may have no motor)'
adb shell input keyevent BACK; sleep 3; adb shell input keyevent BACK; clear_view 5-back-to-menu 4-reel
adb shell dumpsys activity activities | grep -m1 -i resumed | grep -q $P && echo 'Back stays in the game' || { echo 'FAIL: Back left the game'; exit 1; }
adb shell input keyevent HOME; sleep 3; adb shell am start -W -n $P/.MainActivity; sleep 4; clear_view 6-resumed
# the mountain river, the last card on the menu and the heaviest place: it has to open and draw
for i in 1 2 3 4; do adb shell input swipe $((W*85/100)) $((H*78/100)) $((W*10/100)) $((H*78/100)) 350; sleep 2; done; snap 7-menu-end
adb shell input tap $((W*70/100)) $((H*78/100)); sleep 60; clear_view 8-river 7-menu-end
adb shell input swipe $((W*85/100)) $((H*30/100)) $((W*30/100)) $((H*31/100)) 900; sleep 25; snap 9-river-turned
adb logcat -d > shots/logcat.txt; PID=$(adb shell pidof $P | tr -d '\r'); [ -n "$PID" ] || { echo "FAIL: the app is not running"; exit 1; }
grep -E "FATAL EXCEPTION|Uncaught|CONSOLE" shots/logcat.txt | head -20
if grep -E "^[0-9-]+ [0-9:.]+ +$PID " shots/logcat.txt | grep -E "FATAL EXCEPTION|Uncaught|Shader Error"; then echo "FAIL: error in the game"; exit 1; fi
python3 tools/check_shots.py
