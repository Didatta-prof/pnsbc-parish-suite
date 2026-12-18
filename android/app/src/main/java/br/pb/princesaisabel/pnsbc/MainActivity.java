package br.pb.princesaisabel.pnsbc;

import android.Manifest;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageManager;
import android.media.AudioAttributes;
import android.os.Build;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import java.util.Locale;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

public class MainActivity extends BridgeActivity {

    private boolean keepScreenOnForVideo = false;
    private boolean webViewPaused = false;
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private volatile String lastBingoJson = "";
    private volatile boolean lastBingoActive = false;
    private ScheduledExecutorService bgBingoPoller;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        tts = new TextToSpeech(this, status -> {
            if (status == TextToSpeech.SUCCESS) {
                tts.setAudioAttributes(
                        new AudioAttributes.Builder()
                                .setUsage(AudioAttributes.USAGE_MEDIA)
                                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                                .build()
                );
                Locale ptBr = new Locale("pt", "BR");
                int res = tts.setLanguage(ptBr);
                if (res == TextToSpeech.LANG_MISSING_DATA || res == TextToSpeech.LANG_NOT_SUPPORTED) {
                    tts.setLanguage(new Locale("pt"));
                }
                selectBestPortugueseVoice();
                tts.setPitch(1.0f);
                tts.setSpeechRate(1.0f);
                ttsReady = true;
                tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override
                    public void onStart(String utteranceId) {}

                    @Override
                    public void onDone(String utteranceId) {
                        notifyTtsEvent("pnsbc-tts-done", utteranceId);
                    }

                    @Override
                    public void onError(String utteranceId) {
                        notifyTtsEvent("pnsbc-tts-error", utteranceId);
                    }
                });
            }
        });

        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            WebSettings settings = webView.getSettings();
            settings.setMediaPlaybackRequiresUserGesture(false);
            settings.setJavaScriptEnabled(true);
            settings.setDomStorageEnabled(true);
            webView.addJavascriptInterface(new PNSBCNativeBridge(), "PNSBCNative");
        }

        BingoNotificationHelper.ensureChannel(this);
        if (Build.VERSION.SDK_INT >= 33) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                    != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(
                        this,
                        new String[]{Manifest.permission.POST_NOTIFICATIONS},
                        1001
                );
            }
        }
    }

    @Override
    public void onResume() {
        super.onResume();
        stopBgBingoPoller();
        stopService(new Intent(this, BingoLiveService.class));
        BingoNotificationHelper.cancel(this);

        if (keepScreenOnForVideo) {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        }
        if (webViewPaused && getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            webView.onResume();
            webView.resumeTimers();
            webViewPaused = false;
        }
    }

    @Override
    public void onPause() {
        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            webView.onPause();
            webView.pauseTimers();
            webViewPaused = true;
        }
        super.onPause();
        if (lastBingoActive) {
            Intent serviceIntent = new Intent(this, BingoLiveService.class);
            serviceIntent.putExtra(BingoLiveService.EXTRA_BINGO_JSON, lastBingoJson);
            ContextCompat.startForegroundService(this, serviceIntent);
        } else {
            startBgBingoPoller();
        }
    }

    private void startBgBingoPoller() {
        stopBgBingoPoller();
        bgBingoPoller = Executors.newSingleThreadScheduledExecutor();
        bgBingoPoller.scheduleWithFixedDelay(() -> {
            BingoNotificationHelper.BingoData data = BingoNotificationHelper.fetchFromServer(this);
            if (data == null) return;
            lastBingoActive = data.active;
            if (data.active) {
                BingoNotificationHelper.showOrUpdate(this, data);
            } else {
                BingoNotificationHelper.cancel(this);
            }
        }, 5, 5, TimeUnit.SECONDS);
    }

    private void stopBgBingoPoller() {
        if (bgBingoPoller != null) {
            bgBingoPoller.shutdownNow();
            bgBingoPoller = null;
        }
    }

    @Override
    public void onDestroy() {
        stopBgBingoPoller();
        if (tts != null) {
            tts.stop();
            tts.shutdown();
            tts = null;
        }
        super.onDestroy();
    }

    private void selectBestPortugueseVoice() {
        if (tts == null || tts.getVoices() == null) return;
        Voice best = null;
        int bestScore = -1;
        for (Voice v : tts.getVoices()) {
            Locale loc = v.getLocale();
            if (loc == null || !"pt".equalsIgnoreCase(loc.getLanguage())) continue;
            int score = v.getQuality();
            if ("BR".equalsIgnoreCase(loc.getCountry())) score += 1000;
            if (!v.isNetworkConnectionRequired()) score += 50;
            String name = v.getName() != null ? v.getName().toLowerCase(Locale.ROOT) : "";
            if (name.contains("network") || name.contains("wavenet") || name.contains("neural")) {
                score += 200;
            }
            if (score > bestScore) {
                bestScore = score;
                best = v;
            }
        }
        if (best != null) {
            tts.setVoice(best);
        }
    }

    private void notifyTtsEvent(final String eventName, final String utteranceId) {
        runOnUiThread(() -> {
            if (getBridge() != null && getBridge().getWebView() != null) {
                String safeId = utteranceId == null ? "" : utteranceId.replace("'", "");
                getBridge().getWebView().evaluateJavascript(
                        "window.dispatchEvent(new CustomEvent('" + eventName + "', { detail: { id: '" + safeId + "' } }));",
                        null
                );
            }
        });
    }

    private void applyFullscreenState(final boolean enterLandscape) {
        runOnUiThread(() -> {
            keepScreenOnForVideo = enterLandscape;
            if (enterLandscape) {
                setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
                getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
                View decorView = getWindow().getDecorView();
                WindowInsetsControllerCompat controller =
                        WindowCompat.getInsetsController(getWindow(), decorView);
                if (controller != null) {
                    controller.setSystemBarsBehavior(
                            WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                    );
                    controller.hide(WindowInsetsCompat.Type.systemBars());
                }
            } else {
                getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
                WindowCompat.setDecorFitsSystemWindows(getWindow(), true);
                View decorView = getWindow().getDecorView();
                WindowInsetsControllerCompat controller =
                        WindowCompat.getInsetsController(getWindow(), decorView);
                if (controller != null) {
                    controller.show(WindowInsetsCompat.Type.systemBars());
                }
            }
        });
    }

    public class PNSBCNativeBridge {
        @JavascriptInterface
        public void enterLandscapeFullscreen() {
            applyFullscreenState(true);
        }

        @JavascriptInterface
        public void exitFullscreen() {
            applyFullscreenState(false);
        }

        @JavascriptInterface
        public boolean isTtsAvailable() {
            return tts != null;
        }

        @JavascriptInterface
        public void speakTts(final String text, final float rate, final String utteranceId) {
            runOnUiThread(() -> {
                if (tts != null && ttsReady) {
                    tts.setPitch(1.0f);
                    tts.setSpeechRate(rate > 0 ? rate : 1.0f);
                    Bundle params = new Bundle();
                    tts.speak(text, TextToSpeech.QUEUE_FLUSH, params, utteranceId);
                } else {
                    notifyTtsEvent("pnsbc-tts-error", utteranceId);
                }
            });
        }

        @JavascriptInterface
        public void stopTts() {
            runOnUiThread(() -> {
                if (tts != null) {
                    tts.stop();
                }
            });
        }

        @JavascriptInterface
        public void setApiBaseUrl(final String url) {
            BingoNotificationHelper.saveApiBaseUrl(MainActivity.this, url);
        }

        @JavascriptInterface
        public void syncBingoState(final String json) {
            lastBingoJson = json == null ? "" : json;
            BingoNotificationHelper.BingoData parsed = BingoNotificationHelper.parseJson(lastBingoJson);
            lastBingoActive = parsed.active;
            if (!parsed.active) {
                BingoNotificationHelper.cancel(MainActivity.this);
            }
        }
    }
}
