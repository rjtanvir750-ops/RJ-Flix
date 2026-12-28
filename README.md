# ▶ RJ Flix — Premium Hybrid Android Web APK

> **Play • Download • Discover** — No Ads • AMOLED Dark • Capacitor & PWA Ready

## App Information

| Field | Value |
|---|---|
| **App Name** | RJ Flix |
| **Package Name** | `com.rjflix.premium` |
| **Project Name** | `RJ-Flix` |
| **APK File Name** | `RJ-Flix.apk` |
| **Version** | `1.0.0` |
| **App Type** | Hybrid Android Web APK (PWA + Capacitor) |
| **UI Language** | English (default) + বাংলা toggle |
| **Theme** | Premium AMOLED Dark (`#080A12`) |
| **Accent Palette** | Electric Purple (`#8B5CF6`) → Cyan Blue (`#00D9FF`) |
| **Tagline** | Play • Download • Discover |
| **Developer** | RJ Flix Team |
| **Advertisements** | No Ads |

## Deduplication Summary

All repeated sections from the 720-feature list and overlapping concepts from the VidFlix architecture were merged into **34 unique modules** with zero duplicate buttons, menus, or screens.

| Overlapping Items | Final Unified Feature |
|---|---|
| Video Player + Built-in Video Player | Advanced Video Player |
| Music Player + Audio Player | Music Player |
| Browser + Built-in Browser | Smart Browser |
| Video Download + Download Manager | Smart Downloader |
| Download History + Download Records | Download History |
| Private Browsing + Incognito | Incognito Mode |
| Bookmark + Bookmark Manager | Bookmark Manager |
| Video Detection + Media Detection | Media Detector |
| Video Converter + Audio Converter | Media Converter |
| Private Vault + Private Storage | Secure Vault |
| Fingerprint + Biometric Auth | Biometric Lock |
| DNS Configuration + DNS Settings | DNS Manager |
| VPN Integration + VPN Dashboard | VPN Manager |
| AI Website Search + AI Directory Search | AI Tool Search |
| Favourite Videos + Saved Favourites | Favourites |
| Update System + Check for Updates | Update Manager |
| Dark Theme + Modern Dark Theme | AMOLED Dark Theme |
| File Manager + File Explorer | File Manager |
| Restore Files + Recycle Bin | Recycle Bin |
| Search History + Recent Searches | Search History |

Distinct histories (`Playback History`, `Download History`, and `Browser History`) remain intentionally separate.

## Running Locally

Open `www/index.html` in a modern mobile/desktop browser, or serve it:

```bash
pnpm install
pnpm dev
```

## Building the Android Web APK

1. Install dependencies with `pnpm install`
2. Sync Capacitor Android: `pnpm cap:sync`
3. Open in Android Studio (`pnpm cap:open`) or push to GitHub to run `.github/workflows/android-build.yml`, which outputs `RJ-Flix.apk`.

## Web vs. Native Note

Features like **Local/Direct Media Playback**, **Multi-tab Browser UI**, **Image Studio (Canvas)**, **IndexedDB Library**, **AI & GitHub Directories**, **PIN-Locked Vault**, **Recycle Bin**, **JSON Backup/Restore**, **TTS/STT**, **Update Checker**, and **DNS Profile Manager** work directly in the Web App. System-level **WireGuard VPN tunnels**, **Background WorkManager downloads**, **FFmpeg transcoding**, **Android Keystore biometrics**, and **BitTorrent libtorrent** connect through the Kotlin plugin stubs in `android/app/src/main/java/com/rjflix/premium/`.
