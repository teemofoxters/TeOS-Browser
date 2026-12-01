# TeOS Browser 0.8.0

## Highlights

- Renamed the former mixed theme to **Light Design**.
- Added the password-gated **Material Design 3 Beta** theme.
- Added Settings → About with the Technical Preview 1 Beta 1 release label and a platform-specific build codename.
- Added local nickname-and-password accounts. Account passwords are kept as salted scrypt hashes in the local `accounts.json` file; email verification and cross-device sync still need an account server.
- Fixed Linux packaging so it uses the Linux Chromium build rather than the macOS cache.

## Downloads

- macOS Intel: DMG and ZIP.
- macOS Apple Silicon: DMG and ZIP.
- Windows x64: ZIP.
- Linux x64: portable AppImage.

## Build codenames

- macOS: `linBrowser_0x3`
- Windows: `TeOSBrowser_0x91`
- Linux: `linuxBrowserBeta_931x345`

The macOS packages are signed but not notarized by Apple. Linux currently ships as AppImage; DEB/RPM packaging needs project homepage and maintainer metadata.
