package com.rjflix.premium;

import android.app.Activity;
import android.app.Dialog;
import android.app.DownloadManager;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.graphics.Color;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.DownloadListener;
import android.webkit.JavascriptInterface;
import android.webkit.URLUtil;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.util.LinkedHashSet;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class MainActivity extends Activity {
    private static final int FILE_CHOOSER_REQ = 1001;
    private WebView webView;
    private ValueCallback<Uri[]> filePathCallback;
    private final ExecutorService executor = Executors.newCachedThreadPool();
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final Set<String> detectedStreams = new LinkedHashSet<>();

    private static final Pattern MEDIA_URL_PATTERN = Pattern.compile(
            "\\.(mp4|webm|mkv|mov|m3u8|mpd|mp3|m4a|ogg|wav|flac)(\\?|$|#)",
            Pattern.CASE_INSENSITIVE
    );

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window window = getWindow();
        window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
        window.setStatusBarColor(Color.parseColor("#080A12"));
        window.setNavigationBarColor(Color.parseColor("#080A12"));

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#080A12"));
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        setContentView(webView);

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setAllowFileAccessFromFileURLs(true);
        s.setAllowUniversalAccessFromFileURLs(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setUserAgentString(s.getUserAgentString() + " RJFlix/1.0.1");

        webView.addJavascriptInterface(new RJNativeBridge(), "RJNative");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                if (request != null && request.getUrl() != null) {
                    String u = request.getUrl().toString();
                    if ((u.startsWith("http://") || u.startsWith("https://"))
                            && MEDIA_URL_PATTERN.matcher(u).find()
                            && !u.contains("favicon")) {
                        recordStream(u);
                    }
                }
                return super.shouldInterceptRequest(view, request);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String scheme = uri.getScheme();
                if ("file".equals(scheme) || "about".equals(scheme) || "http".equals(scheme) || "https".equals(scheme)) {
                    return false;
                }
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                    return true;
                } catch (ActivityNotFoundException e) {
                    showToast("No app found for this link");
                    return true;
                }
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView webView, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (filePathCallback != null) filePathCallback.onReceiveValue(null);
                filePathCallback = callback;
                try {
                    startActivityForResult(params.createIntent(), FILE_CHOOSER_REQ);
                } catch (ActivityNotFoundException e) {
                    filePathCallback = null;
                    showToast("File picker unavailable");
                    return false;
                }
                return true;
            }
        });

        webView.setDownloadListener(new DownloadListener() {
            @Override
            public void onDownloadStart(String url, String userAgent, String contentDisposition, String mimetype, long contentLength) {
                String fileName = URLUtil.guessFileName(url, contentDisposition, mimetype);
                enqueueSystemDownload(url, fileName, mimetype);
            }
        });

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl("file:///android_asset/www/index.html");
        }
    }

    private void recordStream(final String url) {
        boolean added;
        synchronized (detectedStreams) {
            if (detectedStreams.size() > 60) {
                detectedStreams.clear();
            }
            added = detectedStreams.add(url);
        }
        if (added) {
            final String escaped = JSONObject.quote(url);
            mainHandler.post(() -> {
                if (webView != null) {
                    webView.evaluateJavascript(
                            "window.RJBrowser && window.RJBrowser.onNativeStream && window.RJBrowser.onNativeStream(" + escaped + ");",
                            null
                    );
                }
            });
        }
    }

    private void showNativeBrowserDialog(String startUrl) {
        final Dialog dlg = new Dialog(this, android.R.style.Theme_DeviceDefault_NoActionBar_Fullscreen);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.parseColor("#080A12"));

        final WebView bw = new WebView(this);
        LinearLayout.LayoutParams webLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f);
        bw.setLayoutParams(webLp);
        WebSettings bs = bw.getSettings();
        bs.setJavaScriptEnabled(true);
        bs.setDomStorageEnabled(true);
        bs.setDatabaseEnabled(true);
        bs.setMediaPlaybackRequiresUserGesture(false);
        bs.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        bs.setLoadWithOverviewMode(true);
        bs.setUseWideViewPort(true);
        bs.setBuiltInZoomControls(true);
        bs.setDisplayZoomControls(false);

        bw.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                if (request != null && request.getUrl() != null) {
                    String u = request.getUrl().toString();
                    if ((u.startsWith("http://") || u.startsWith("https://"))
                            && MEDIA_URL_PATTERN.matcher(u).find()
                            && !u.contains("favicon")) {
                        recordStream(u);
                    }
                }
                return super.shouldInterceptRequest(view, request);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                view.evaluateJavascript(
                        "(function(){try{document.querySelectorAll('video,video source,audio,audio source').forEach(function(el){if(el.src&&el.src.startsWith('http')){RJNative&&console.log(el.src);}});}catch(e){}})();",
                        null
                );
            }
        });
        bw.setDownloadListener((url, ua, cd, mime, len) -> {
            enqueueSystemDownload(url, URLUtil.guessFileName(url, cd, mime), mime);
        });
        bw.loadUrl(startUrl);

        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setBackgroundColor(Color.parseColor("#10131E"));
        bar.setPadding(12, 10, 12, 10);
        bar.setGravity(Gravity.CENTER_VERTICAL);

        Button btnBack = new Button(this);
        btnBack.setText("←");
        btnBack.setTextColor(Color.WHITE);
        btnBack.setBackgroundColor(Color.parseColor("#1B2032"));
        btnBack.setOnClickListener(v -> { if (bw.canGoBack()) bw.goBack(); else dlg.dismiss(); });

        Button btnReload = new Button(this);
        btnReload.setText("↻");
        btnReload.setTextColor(Color.WHITE);
        btnReload.setBackgroundColor(Color.parseColor("#1B2032"));
        btnReload.setOnClickListener(v -> bw.reload());

        Button btnDl = new Button(this);
        btnDl.setText("⬇ Download / Analyze");
        btnDl.setTextColor(Color.WHITE);
        btnDl.setBackgroundColor(Color.parseColor("#8B5CF6"));
        LinearLayout.LayoutParams dlLp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
        dlLp.setMargins(10, 0, 10, 0);
        btnDl.setLayoutParams(dlLp);
        btnDl.setOnClickListener(v -> {
            final String curUrl = bw.getUrl() != null ? bw.getUrl() : startUrl;
            dlg.dismiss();
            bw.destroy();
            final String qUrl = JSONObject.quote(curUrl);
            mainHandler.post(() -> {
                if (webView != null) {
                    webView.evaluateJavascript(
                            "RJApp.switchView('downloads'); document.getElementById('dlUrlInput').value=" + qUrl + "; RJDownloader.analyzeUrl(" + qUrl + ");",
                            null
                    );
                }
            });
        });

        Button btnClose = new Button(this);
        btnClose.setText("✕");
        btnClose.setTextColor(Color.WHITE);
        btnClose.setBackgroundColor(Color.parseColor("#FF4757"));
        btnClose.setOnClickListener(v -> { dlg.dismiss(); bw.destroy(); });

        bar.addView(btnBack);
        bar.addView(btnReload);
        bar.addView(btnDl);
        bar.addView(btnClose);

        root.addView(bw);
        root.addView(bar);
        dlg.setContentView(root);
        dlg.show();
    }

    private void showToast(final String msg) {
        mainHandler.post(() -> Toast.makeText(MainActivity.this, msg, Toast.LENGTH_SHORT).show());
    }

    private long enqueueSystemDownload(String url, String fileName, String mimeType) {
        try {
            String safeName = (fileName == null || fileName.trim().isEmpty())
                    ? URLUtil.guessFileName(url, null, mimeType)
                    : fileName.replaceAll("[^a-zA-Z0-9._\\- ]", "_");
            if (safeName.isEmpty()) safeName = "rjflix_" + System.currentTimeMillis();

            DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url));
            if (mimeType != null && !mimeType.isEmpty()) req.setMimeType(mimeType);
            req.addRequestHeader("User-Agent", "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/126.0 Mobile Safari/537.36");
            req.setTitle(safeName);
            req.setDescription("Downloading via RJ Flix");
            req.setAllowedOverMetered(true);
            req.setAllowedOverRoaming(true);
            req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            req.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, "RJ Flix/" + safeName);

            DownloadManager dm = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
            if (dm != null) {
                long id = dm.enqueue(req);
                showToast("Downloading: " + safeName);
                return id;
            }
        } catch (Exception e) {
            showToast("Download error: " + e.getMessage());
        }
        return -1L;
    }

    private String httpGet(String targetUrl, int timeoutMs) throws Exception {
        HttpURLConnection conn = (HttpURLConnection) new URL(targetUrl).openConnection();
        conn.setConnectTimeout(timeoutMs);
        conn.setReadTimeout(timeoutMs);
        conn.setInstanceFollowRedirects(true);
        conn.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/126.0 Mobile Safari/537.36");
        conn.setRequestProperty("Accept", "text/html,application/json,*/*");
        int code = conn.getResponseCode();
        BufferedReader br = new BufferedReader(new InputStreamReader(
                code >= 200 && code < 400 ? conn.getInputStream() : conn.getErrorStream(), "UTF-8"));
        StringBuilder sb = new StringBuilder();
        String line;
        int maxChars = 400_000;
        while ((line = br.readLine()) != null && sb.length() < maxChars) {
            sb.append(line).append('\n');
        }
        br.close();
        conn.disconnect();
        return sb.toString();
    }

    private String httpPostJson(String targetUrl, String jsonBody, int timeoutMs) throws Exception {
        HttpURLConnection conn = (HttpURLConnection) new URL(targetUrl).openConnection();
        conn.setRequestMethod("POST");
        conn.setDoOutput(true);
        conn.setConnectTimeout(timeoutMs);
        conn.setReadTimeout(timeoutMs);
        conn.setRequestProperty("Content-Type", "application/json");
        conn.setRequestProperty("Accept", "application/json");
        conn.setRequestProperty("User-Agent", "RJFlix/1.0.1");
        try (OutputStream os = conn.getOutputStream()) {
            os.write(jsonBody.getBytes("UTF-8"));
        }
        int code = conn.getResponseCode();
        BufferedReader br = new BufferedReader(new InputStreamReader(
                code >= 200 && code < 400 ? conn.getInputStream() : conn.getErrorStream(), "UTF-8"));
        StringBuilder sb = new StringBuilder();
        String line;
        while ((line = br.readLine()) != null) sb.append(line).append('\n');
        br.close();
        conn.disconnect();
        return sb.toString();
    }

    private String extractMeta(String html, String prop) {
        Pattern p = Pattern.compile(
                "<meta[^>]+(?:property|name)=[\"']" + Pattern.quote(prop) + "[\"'][^>]+content=[\"']([^\"']+)[\"']",
                Pattern.CASE_INSENSITIVE);
        Matcher m = p.matcher(html);
        if (m.find()) return m.group(1).replace("&amp;", "&");
        Pattern p2 = Pattern.compile(
                "<meta[^>]+content=[\"']([^\"']+)[\"'][^>]+(?:property|name)=[\"']" + Pattern.quote(prop) + "[\"']",
                Pattern.CASE_INSENSITIVE);
        Matcher m2 = p2.matcher(html);
        if (m2.find()) return m2.group(1).replace("&amp;", "&");
        return "";
    }

    private void emitExtractionResult(final String cbId, final JSONObject result) {
        final String js = "window.RJDownloader && window.RJDownloader.onExtractResult && window.RJDownloader.onExtractResult("
                + JSONObject.quote(cbId) + "," + result.toString() + ");";
        mainHandler.post(() -> {
            if (webView != null) webView.evaluateJavascript(js, null);
        });
    }

    public class RJNativeBridge {
        @JavascriptInterface
        public boolean isNative() {
            return true;
        }

        @JavascriptInterface
        public String getVersion() {
            return "1.0.2";
        }

        @JavascriptInterface
        public void openInAppBrowser(final String startUrl) {
            mainHandler.post(() -> showNativeBrowserDialog(startUrl));
        }

        @JavascriptInterface
        public void toast(String msg) {
            showToast(msg);
        }

        @JavascriptInterface
        public String startDownload(String url, String fileName, String mimeType) {
            long id = enqueueSystemDownload(url, fileName, mimeType);
            return String.valueOf(id);
        }

        @JavascriptInterface
        public void cancelDownload(String idStr) {
            try {
                long id = Long.parseLong(idStr);
                DownloadManager dm = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
                if (dm != null) dm.remove(id);
            } catch (Exception ignored) {
            }
        }

        @JavascriptInterface
        public String getDownloads() {
            JSONArray arr = new JSONArray();
            try {
                DownloadManager dm = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
                if (dm == null) return "[]";
                DownloadManager.Query q = new DownloadManager.Query();
                Cursor c = dm.query(q);
                if (c != null) {
                    int max = 40;
                    int count = 0;
                    while (c.moveToNext() && count < max) {
                        JSONObject o = new JSONObject();
                        int idIdx = c.getColumnIndex(DownloadManager.COLUMN_ID);
                        int titleIdx = c.getColumnIndex(DownloadManager.COLUMN_TITLE);
                        int uriIdx = c.getColumnIndex(DownloadManager.COLUMN_URI);
                        int localIdx = c.getColumnIndex(DownloadManager.COLUMN_LOCAL_URI);
                        int statusIdx = c.getColumnIndex(DownloadManager.COLUMN_STATUS);
                        int bytesIdx = c.getColumnIndex(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR);
                        int totalIdx = c.getColumnIndex(DownloadManager.COLUMN_TOTAL_SIZE_BYTES);
                        int mimeIdx = c.getColumnIndex(DownloadManager.COLUMN_MEDIA_TYPE);

                        long bytes = bytesIdx >= 0 ? c.getLong(bytesIdx) : 0;
                        long total = totalIdx >= 0 ? c.getLong(totalIdx) : -1;
                        int st = statusIdx >= 0 ? c.getInt(statusIdx) : 0;
                        String stName = st == DownloadManager.STATUS_SUCCESSFUL ? "completed"
                                : st == DownloadManager.STATUS_FAILED ? "failed"
                                : st == DownloadManager.STATUS_PAUSED ? "paused"
                                : "downloading";

                        o.put("id", idIdx >= 0 ? String.valueOf(c.getLong(idIdx)) : "");
                        o.put("name", titleIdx >= 0 ? c.getString(titleIdx) : "file");
                        o.put("url", uriIdx >= 0 ? c.getString(uriIdx) : "");
                        o.put("localUri", localIdx >= 0 ? c.getString(localIdx) : "");
                        o.put("status", stName);
                        o.put("bytes", bytes);
                        o.put("total", total);
                        o.put("mime", mimeIdx >= 0 ? c.getString(mimeIdx) : "");
                        arr.put(o);
                        count++;
                    }
                    c.close();
                }
            } catch (Exception ignored) {
            }
            return arr.toString();
        }

        @JavascriptInterface
        public String getDetectedStreams() {
            JSONArray arr = new JSONArray();
            synchronized (detectedStreams) {
                for (String s : detectedStreams) arr.put(s);
            }
            return arr.toString();
        }

        @JavascriptInterface
        public void clearDetectedStreams() {
            synchronized (detectedStreams) {
                detectedStreams.clear();
            }
        }

        @JavascriptInterface
        public String getClipboard() {
            try {
                ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                if (cm != null && cm.hasPrimaryClip() && cm.getPrimaryClip().getItemCount() > 0) {
                    CharSequence cs = cm.getPrimaryClip().getItemAt(0).getText();
                    return cs != null ? cs.toString() : "";
                }
            } catch (Exception ignored) {
            }
            return "";
        }

        @JavascriptInterface
        public void copyToClipboard(String text) {
            mainHandler.post(() -> {
                ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                if (cm != null) {
                    cm.setPrimaryClip(ClipData.newPlainText("RJ Flix", text));
                    showToast("Copied to clipboard");
                }
            });
        }

        @JavascriptInterface
        public void shareText(String title, String text) {
            mainHandler.post(() -> {
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType("text/plain");
                i.putExtra(Intent.EXTRA_SUBJECT, title);
                i.putExtra(Intent.EXTRA_TEXT, text);
                startActivity(Intent.createChooser(i, "Share via RJ Flix"));
            });
        }

        @JavascriptInterface
        public void openExternal(String url) {
            mainHandler.post(() -> {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                } catch (Exception e) {
                    showToast("Cannot open link");
                }
            });
        }

        @JavascriptInterface
        public void openDownloadsFolder() {
            mainHandler.post(() -> {
                try {
                    startActivity(new Intent(DownloadManager.ACTION_VIEW_DOWNLOADS));
                } catch (Exception e) {
                    showToast("Open Files → Download → RJ Flix");
                }
            });
        }

        @JavascriptInterface
        public String getNetworkInfo() {
            JSONObject o = new JSONObject();
            try {
                ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
                boolean online = false;
                String type = "offline";
                if (cm != null) {
                    NetworkCapabilities caps = cm.getNetworkCapabilities(cm.getActiveNetwork());
                    if (caps != null) {
                        online = caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
                        if (caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)) type = "Wi-Fi";
                        else if (caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)) type = "Mobile Data";
                        else if (caps.hasTransport(NetworkCapabilities.TRANSPORT_VPN)) type = "VPN";
                        else type = "Connected";
                    }
                }
                o.put("online", online);
                o.put("type", type);
            } catch (Exception ignored) {
            }
            return o.toString();
        }

        @JavascriptInterface
        public void extractMedia(final String rawUrl, final String customApiUrl, final String cbId) {
            executor.execute(() -> {
                JSONObject res = new JSONObject();
                try {
                    res.put("ok", false);
                    res.put("sourceUrl", rawUrl);
                    JSONArray streams = new JSONArray();

                    // 1. Direct media URL check
                    if (MEDIA_URL_PATTERN.matcher(rawUrl).find()) {
                        String ext = "MEDIA";
                        Matcher em = MEDIA_URL_PATTERN.matcher(rawUrl);
                        if (em.find()) ext = em.group(1).toUpperCase();
                        JSONObject s = new JSONObject();
                        s.put("label", "Direct " + ext);
                        s.put("quality", "Original");
                        s.put("ext", ext.toLowerCase());
                        s.put("url", rawUrl);
                        streams.put(s);
                        res.put("ok", true);
                        res.put("title", URLUtil.guessFileName(rawUrl, null, null));
                        res.put("streams", streams);
                        emitExtractionResult(cbId, res);
                        return;
                    }

                    String lower = rawUrl.toLowerCase();

                    // 2. Custom Cobalt / yt-dlp API if user configured one
                    if (customApiUrl != null && !customApiUrl.trim().isEmpty()) {
                        try {
                            JSONObject reqBody = new JSONObject();
                            reqBody.put("url", rawUrl);
                            String body = httpPostJson(customApiUrl.trim(), reqBody.toString(), 15000);
                            JSONObject cj = new JSONObject(body);
                            String directUrl = cj.optString("url", "");
                            if (!directUrl.isEmpty()) {
                                JSONObject s = new JSONObject();
                                s.put("label", "Extracted Stream (API)");
                                s.put("quality", cj.optString("quality", "Best"));
                                s.put("ext", "mp4");
                                s.put("url", directUrl);
                                streams.put(s);
                                res.put("ok", true);
                                res.put("title", cj.optString("filename", "RJ Flix Media"));
                                res.put("streams", streams);
                                emitExtractionResult(cbId, res);
                                return;
                            }
                        } catch (Exception ignored) {
                        }
                    }

                    // 3. TikTok public API (tikwm.com) -> Real MP4 & MP3
                    if (lower.contains("tiktok.com")) {
                        String api = "https://www.tikwm.com/api/?url=" + URLEncoder.encode(rawUrl, "UTF-8");
                        String jsonStr = httpGet(api, 15000);
                        JSONObject root = new JSONObject(jsonStr);
                        if (root.optInt("code", -1) == 0 && root.has("data")) {
                            JSONObject d = root.getJSONObject("data");
                            res.put("title", d.optString("title", "TikTok Video"));
                            res.put("thumbnail", d.optString("cover", ""));
                            res.put("author", d.optJSONObject("author") != null ? d.getJSONObject("author").optString("nickname", "") : "");
                            if (!d.optString("play", "").isEmpty()) {
                                JSONObject s = new JSONObject();
                                s.put("label", "MP4 No Watermark");
                                s.put("quality", "HD");
                                s.put("ext", "mp4");
                                s.put("url", d.getString("play"));
                                streams.put(s);
                            }
                            if (!d.optString("hdplay", "").isEmpty()) {
                                JSONObject s = new JSONObject();
                                s.put("label", "MP4 HD Original");
                                s.put("quality", "1080p");
                                s.put("ext", "mp4");
                                s.put("url", d.getString("hdplay"));
                                streams.put(s);
                            }
                            if (!d.optString("music", "").isEmpty()) {
                                JSONObject s = new JSONObject();
                                s.put("label", "Audio Only (MP3)");
                                s.put("quality", "Audio");
                                s.put("ext", "mp3");
                                s.put("url", d.getString("music"));
                                streams.put(s);
                            }
                            res.put("ok", streams.length() > 0);
                            res.put("streams", streams);
                            emitExtractionResult(cbId, res);
                            return;
                        }
                    }

                    // 4. YouTube metadata via oEmbed (honest note about yt-dlp server for ciphered streams)
                    if (lower.contains("youtube.com") || lower.contains("youtu.be")) {
                        try {
                            String oe = httpGet("https://www.youtube.com/oembed?format=json&url=" + URLEncoder.encode(rawUrl, "UTF-8"), 10000);
                            JSONObject oj = new JSONObject(oe);
                            res.put("title", oj.optString("title", "YouTube Video"));
                            res.put("author", oj.optString("author_name", ""));
                            res.put("thumbnail", oj.optString("thumbnail_url", ""));
                            res.put("note", "YouTube ciphered streams need a yt-dlp / Cobalt API endpoint configured in Downloader Settings, or open in Smart Browser to inspect.");
                        } catch (Exception ignored) {
                            res.put("title", "YouTube Video");
                        }
                        res.put("ok", false);
                        res.put("streams", streams);
                        emitExtractionResult(cbId, res);
                        return;
                    }

                    // 5. Generic HTML meta / og:video / direct media URL scraper (Vimeo, Reddit, Facebook, blogs, etc.)
                    String html = httpGet(rawUrl, 12000);
                    String title = extractMeta(html, "og:title");
                    if (title.isEmpty()) {
                        Matcher tm = Pattern.compile("<title[^>]*>([^<]+)</title>", Pattern.CASE_INSENSITIVE).matcher(html);
                        if (tm.find()) title = tm.group(1).trim();
                    }
                    String thumb = extractMeta(html, "og:image");
                    String ogVideo = extractMeta(html, "og:video:secure_url");
                    if (ogVideo.isEmpty()) ogVideo = extractMeta(html, "og:video");
                    if (ogVideo.isEmpty()) ogVideo = extractMeta(html, "twitter:player:stream");
                    String ogAudio = extractMeta(html, "og:audio");

                    if (!ogVideo.isEmpty() && ogVideo.startsWith("http")) {
                        JSONObject s = new JSONObject();
                        s.put("label", "Detected Video (OG)");
                        s.put("quality", "Stream");
                        s.put("ext", ogVideo.contains(".m3u8") ? "m3u8" : "mp4");
                        s.put("url", ogVideo);
                        streams.put(s);
                    }
                    if (!ogAudio.isEmpty() && ogAudio.startsWith("http")) {
                        JSONObject s = new JSONObject();
                        s.put("label", "Detected Audio (OG)");
                        s.put("quality", "Audio");
                        s.put("ext", "mp3");
                        s.put("url", ogAudio);
                        streams.put(s);
                    }

                    // Scan raw HTML for direct .mp4/.m3u8 URLs
                    Matcher mm = Pattern.compile("https?://[^\"'\\s<>\\\\]+\\.(?:mp4|m3u8|mp3|webm)(?:\\?[^\"'\\s<>\\\\]*)?", Pattern.CASE_INSENSITIVE).matcher(html);
                    int found = 0;
                    Set<String> seen = new LinkedHashSet<>();
                    while (mm.find() && found < 6) {
                        String u = mm.group(0).replace("&amp;", "&");
                        if (seen.add(u) && !u.equals(ogVideo)) {
                            JSONObject s = new JSONObject();
                            String ext = u.toLowerCase().contains(".m3u8") ? "m3u8"
                                    : u.toLowerCase().contains(".mp3") ? "mp3"
                                    : u.toLowerCase().contains(".webm") ? "webm" : "mp4";
                            s.put("label", "Page Media #" + (found + 1));
                            s.put("quality", ext.toUpperCase());
                            s.put("ext", ext);
                            s.put("url", u);
                            streams.put(s);
                            found++;
                        }
                    }

                    res.put("title", title.isEmpty() ? rawUrl : title);
                    res.put("thumbnail", thumb);
                    res.put("ok", streams.length() > 0);
                    res.put("streams", streams);
                    if (streams.length() == 0) {
                        res.put("note", "No direct stream found in static HTML. Open in Smart Browser to sniff JS-loaded streams, or configure a yt-dlp / Cobalt API endpoint.");
                    }
                } catch (Exception e) {
                    try {
                        res.put("ok", false);
                        res.put("note", "Extraction error: " + e.getMessage());
                    } catch (Exception ignored) {
                    }
                }
                emitExtractionResult(cbId, res);
            });
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_CHOOSER_REQ && filePathCallback != null) {
            Uri[] results = null;
            if (resultCode == Activity.RESULT_OK && data != null) {
                if (data.getClipData() != null) {
                    int count = data.getClipData().getItemCount();
                    results = new Uri[count];
                    for (int i = 0; i < count; i++) results[i] = data.getClipData().getItemAt(i).getUri();
                } else if (data.getData() != null) {
                    results = new Uri[]{data.getData()};
                }
            }
            filePathCallback.onReceiveValue(results);
            filePathCallback = null;
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) webView.saveState(outState);
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        executor.shutdownNow();
        super.onDestroy();
    }
}
