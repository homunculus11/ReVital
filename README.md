# ReVital

ReVital is a personal productivity app prototype for Android, built with React Native and Expo. Version **0.1.0** is a UI-only prototype: it has one home screen and no working task, settings, navigation, or tracking behavior yet.

## 0.1.0 home screen

- Premium black, white, and neutral gray palette
- Josefin Sans typography
- ReVital brand mark and settings icon in the top bar
- Visual task entry area and sample task cards
- Custom bottom navigation icons for Home, Plan, Track, and Progress

The additional bottom bar destinations are visual placeholders. Only the Home screen is included.

## Stack

- React Native with Expo SDK 58
- TypeScript
- Josefin Sans from Expo Google Fonts
- Custom vector icons drawn with `react-native-svg`

## Run in Expo Go

### Requirements

- Node.js 22.13 or newer
- pnpm 11.25.0
- Expo Go on an Android phone

### Start the app

```powershell
cd C:\Users\Niku\Desktop\productivity-app
pnpm install
pnpm start -- --go --lan
```

Keep the Expo server running. Connect the phone and PC to the same Wi-Fi network, open Expo Go, and scan the QR code printed in the terminal. If LAN discovery does not work, stop the server with `Ctrl+C` and run:

```powershell
pnpm start -- --go --tunnel
```

## License

ReVital is available under the [PolyForm Noncommercial License 1.0.0](./LICENSE). You may use, modify, and share the app for noncommercial purposes. Commercial use is not permitted without separate permission. Preserve the required copyright notice when sharing copies.

This is source-available software, not an OSI-approved open source project, because the license restricts commercial use. The license applies to ReVital code; third-party dependencies keep their own licenses.
