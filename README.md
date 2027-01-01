# ReVital

ReVital is an Android app for organizing everyday tasks and keeping track of personal wellbeing. It brings your plans, habits, water intake, events, and goals together in a simple space.

## Download for Android

[Download ReVital 1.0.0 APK](https://github.com/homunculus11/ReVital/raw/refs/tags/v1.0.0/downloads/ReVital-1.0.0.apk) (about 86 MiB). The app requires Android 7.0 or newer.

Download the APK on your phone, open it, and follow Android's installation prompts. You may need to allow your browser or file manager to install apps from this source.

## What you can do

- **Plan your day.** Add, edit, complete, and reorder daily tasks. Give tasks a date and an optional time, and keep deadlines in a separate list.
- **Track your wellbeing.** Record your mood, sleep, workouts, screen time, studying, and other optional categories. View and update your past entries in their calendars.
- **Log drinks.** Set a water goal, record drinks in millilitres or US fluid ounces, and add your own drinks.
- **Keep personal events and goals.** Add birthdays, holidays, and other events to a calendar. Keep separate lists for active and completed goals.
- **Explore healthy facts.** Swipe through 500 facts, each with a source link.
- **Control your data.** Choose visible wellbeing categories, turn sound effects on or off, export data as JSON, or clear it from Settings.

## Data and current limitations

Wellbeing entries, drink logs, preferences, events, and goals are stored locally on your device. Daily tasks and deadlines currently exist only while the app is open and reset when it restarts. Export includes the tasks currently in memory and produces an unencrypted JSON file. Three example tasks appear on startup and after clearing data.

Reminders are not implemented yet. The healthy facts have source links, but the full collection has not completed a fact-by-fact verification. Water content figures for drinks are estimates.

## Development

ReVital uses React Native, Expo, TypeScript, Josefin Sans, and custom SVG icons.

To run the app in Expo Go, install Node.js 22.13 or newer, pnpm 11.25.0, and Expo Go on an Android phone. Run these commands from the project folder.

```powershell
pnpm install
pnpm start -- --go --lan
```

Connect the phone and computer to the same Wi-Fi network and scan the terminal's QR code in Expo Go.

### Build a signed APK

Install JDK 17 and the Android SDK, then set `JAVA_HOME` and `ANDROID_HOME`. Place the existing release keystore and its `credentials.json` in the ignored `.release-signing` folder. The JSON file must contain `storePassword`, `keyAlias`, and `keyPassword`. Keep these files private and back them up securely. The same key is required to install future updates over this release.

```powershell
pnpm install
pnpm exec expo prebuild --platform android --no-install
node scripts/configure-release-signing.cjs
cd android
.\gradlew.bat assembleRelease
```

The APK is written to `android/app/build/outputs/apk/release/`. A different signing key creates an incompatible update.
Windows builds may require a shorter project path, hoisted dependencies, and a newer Ninja tool. See [Expo's Windows path troubleshooting guide](https://docs.expo.dev/troubleshooting/windows-long-paths/).

## License

ReVital is available under the [PolyForm Noncommercial License 1.0.0](./LICENSE). Commercial use requires separate permission. Third-party dependencies retain their own licenses.

## Version 1.0.0

- Removed the stars around the water goal confirmation.
- Prepared the first installable Android release.
