# TeOS Browser 0.8.5 SP1

TeOS Browser is an independent desktop browser built with Electron and bundled Chromium. It includes 12 themes: Windows 8 Classic, Windows 8 Reborn, Windows Classic, Windows Aero, Windows Fluent, OS X Mavericks, OS X Yosemite, Mac OS 9, iOS 7, iOS 26 Liquid Glass, Light Design, and password-locked Material Design 3 Beta — each with its own start screen, customization options, and theme-matched browser menu.

Websites see the product token `TeOSBrowser/<version>` alongside Chromium identifiers. Existing linOS Browser profile data is copied forward on first launch.

## Build

- `npm install` installs desktop build tools.
- `npm run start` launches the app in development.
- `npm run dist:mac` creates Intel and Apple Silicon DMG and ZIP packages.
- `npm run dist:win` creates an x64 ZIP containing `TeOS Browser.exe`.
- `npm run dist:linux` creates a portable x64 AppImage named **TeOS Browser Beta** for common Linux distributions.

Local accounts are stored in the application data folder in `accounts.json`; passwords are stored as salted scrypt hashes. Cross-device sync and email verification require a separately configured account service.
