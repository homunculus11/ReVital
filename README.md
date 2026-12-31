# ReVital

ReVital is a personal productivity app prototype for Android, built with React Native and Expo. Version **0.2.0** adds a dedicated deadlines section alongside daily tasks.

## 0.2.0 prototype

- Premium black, white, and neutral gray palette
- Josefin Sans typography
- ReVital name and settings icon in the top bar
- Five-day horizontal date selector, with January 1, 2027 as its minimum date
- Swipe the date wheel to scroll smoothly through dates, with each day updating as it passes the center
- Add tasks from the centered plus button, choose a date and optionally set a time
- Add deadlines with a due date and optional time, shown in order of earliest due date
- Switch between daily tasks and deadlines on the Home page
- Edit a task's date and time using the calendar and time wheels
- Open a task's three-dot menu to edit its title or delete it
- Long press and drag a task to reorder tasks for the selected day
- The task menu closes when tapping outside it, changing dates, or switching pages
- Task count is derived from the selected day's task list
- Date selection moves with a smooth animation
- Animated bottom navigation for Home, Plan, Track, and Progress
- Plan, Track, and Progress are blank placeholder pages

Tasks are held in memory and reset when the app restarts. Settings, tracking, and reminders are not implemented yet.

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
