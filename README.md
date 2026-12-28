# Hook 'Em
Realistic, unhurried fishing for Android phones and tablets. No ads, no internet, no accounts.

- **Stillwater Pond**: largemouth from an old dock
- **Timber Lake**: largemouth and smallmouth from a bass boat you drive with the trolling motor
- **Heron Mangroves**: snook and redfish from a kayak you paddle, with the occasional manatee
- **Driftwood Beach**: striped bass and redfish, from the sand or wading out into the waves
- **Grizzly Fork**: rainbow, brown and cutthroat trout in a mountain river, walking the rocky shore. A grizzly comes down to the far bank now and then

## Controls
- Swipe to look around. On the upper half, drag up or down to look down or up.
- Pull down on the lower half and let go to cast. Hold to reel, tap to twitch. If the lure snags on a rock, tap to wiggle it loose.
- Tap when a fish bites. Let it run when it pulls, reel when it rests.
- The thumb stick drives the boat, paddles the kayak or walks you along the beach or the river bank and into the water. On the lake, at the beach and by the river it also works with a line out, for trolling or wading.
- Watch for rings on the water: that is where fish are feeding.

## Vibration
You feel the lure working, the bite, the drag slipping, head shakes and splashes. Bigger fish hit harder. Each kind of lure has its own feel. The button at the top right turns it off, and the phone's own vibration settings are respected.
Patterns live in `game/haptics.js`; `Haptics.java` plays them. Phones that cannot vary strength get shorter pulses instead.

## Layout
- `game/` the whole game (Three.js, plain JavaScript, no build step). Serve this folder to play in a browser.
- `android/` a small full-screen app around it. Its only permission is vibration.
- `test/` checks for the vibration patterns: `node test/haptics.test.mjs`.
- `tools/lake/` the Blender scripts that rendered the scenery, `tools/build_sounds.py` the sounds. Kept for reference; they expect the original work folder.
- `tools/river/`, `tools/bear/` and `tools/river_snd.py` built the river (its water comes from a flow simulation), the grizzly and the river sounds.
- `store/` artwork for a store listing. Credits are in `game/licenses/` and `game/snd/CREDITS.txt`.

## Get the app
Every pull request and every push to `main` builds an APK: open the run under **Actions > Android** and download **HookEm-apk**. Pushing a tag such as `v1.0` tests it on a virtual phone and publishes a release with `HookEm.apk` to install. To build it locally, run `./gradlew assembleRelease` in `android/`.

`android/app/sideload.keystore` only signs builds for installing on your own devices, and its password is public. A Google Play release needs a separate private key that is never committed.

The mountains at Grizzly Fork are the real Teton Range, from U.S. Geological Survey elevation data (NED 1/3 arc-second, public domain), via github.com/mykolaharmash/grand-teton-tiles.
