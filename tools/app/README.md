# Android app

A small app (package `guides.challenge.app`) that shows the website and adds what a browser on a phone can't do:

- reads the save file of an emulator again by itself, whatever browser the reader uses,
- takes pictures and videos from the share menu of other apps (team or opponent from a screenshot),
- full screen, own icon, camera and file picker, saving and sharing files.

The guides themselves are always the ones of the website, so they update by themselves. Only a change in here needs a new file.

It isn't in the Play Store: readers download `public/app/challenge-guides.apk` from `/app/` and allow it once. No account, no permissions beyond internet and vibration, nothing is sent anywhere.

## Files

- `AndroidManifest.xml`, `src/…/MainActivity.java` (everything the app does; class `Bridge` = what the website can ask it for, `window.CGA`), `src/…/Files.java` (hands camera pictures and shared files to other apps), `res/` (name and icon, the two texts the app shows itself, in 12 languages).
- The website's side: `public/app.js` (`CGAPP`, loaded by `look.js` only inside the app), `public/i18n-app.js`, `public/app/index.html` (download, how to install, taking the progress along), `SVA` in `bb2/engine/save-auto.js` (save file), `window.SHAREIN` in `bb2/engine/snap.js` and `champions/snap-champ.js` (shared pictures).

## Building

No Gradle and no libraries: the Android SDK (`platforms;android-36`, `build-tools;36.0.0`, from dl.google.com with its `sdkmanager`) and Java 17 or newer are enough.

    ANDROID_HOME=<sdk> bash tools/app/build.sh <key.p12> public/app/challenge-guides.apk

**The key is not in this repo and must never get here.** The owner keeps it. An app signed with another key can't be installed over the old one: every reader would have to remove the app first and would lose what it saved. Without the key, no new version.

A new version: raise `V` in `MainActivity.java` (it is also the version number of the file), `V` and `KB` in `public/app/index.html` and `V` in `public/app.js` (tells readers of older versions about the new one).

## Testing

A third argument of `build.sh` is another address for the website (test builds only, can be read with Chrome's DevTools protocol): `http://10.0.2.2:8765/` is this machine seen from the Android emulator. Without a processor that helps with it (`/dev/kvm`) the emulator takes minutes for a start.
