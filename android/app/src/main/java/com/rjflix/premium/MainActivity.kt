package com.rjflix.premium

import android.os.Bundle
import com.getcapacitor.BridgeActivity

/**
 * RJ Flix MainActivity — Capacitor Hybrid Bridge
 * Package: com.rjflix.premium
 *
 * Register native Kotlin plugins here after running `pnpm cap:sync`:
 * - DownloadPlugin (WorkManager + OkHttp multi-thread download engine)
 * - MediaPlayerPlugin (Media3 / ExoPlayer + PiP + Background audio)
 * - BrowserPlugin (WebView stream sniffer + Ad-block + Safe browsing)
 * - VaultPlugin (Android Keystore AES-256 encrypted storage)
 * - FilePlugin (Scoped storage browser & archive handler)
 * - VPNPlugin (WireGuard tunnel integration)
 * - TorrentPlugin (libtorrent magnet & .torrent handler)
 * - OCRPlugin (ML Kit text recognition & offline translation)
 * - MediaStudioPlugin (FFmpeg media transcoding/trim/compress)
 * - BiometricPlugin (AndroidX BiometricPrompt fingerprint lock)
 * - NotificationPlugin (Foreground download & update alerts)
 * - UpdatePlugin (GitHub Releases update.json checker & APK installer)
 */
class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
    }
}
