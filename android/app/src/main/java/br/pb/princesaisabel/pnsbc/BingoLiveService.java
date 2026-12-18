package br.pb.princesaisabel.pnsbc;

import android.app.Notification;
import android.app.Service;
import android.content.Intent;
import android.os.Build;
import android.os.IBinder;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

public class BingoLiveService extends Service {

    public static final String EXTRA_BINGO_JSON = "bingo_json";
    private ScheduledExecutorService scheduler;
    private String lastSignature = "";

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        BingoNotificationHelper.BingoData initial = null;
        if (intent != null && intent.hasExtra(EXTRA_BINGO_JSON)) {
            initial = BingoNotificationHelper.parseJson(intent.getStringExtra(EXTRA_BINGO_JSON));
        }
        if (initial == null) {
            initial = new BingoNotificationHelper.BingoData();
            initial.active = true;
        }

        if (!initial.active) {
            stopAndClear();
            return START_NOT_STICKY;
        }

        Notification notification = BingoNotificationHelper.buildNotification(this, initial);
        startForeground(BingoNotificationHelper.NOTIFICATION_ID, notification);
        lastSignature = buildSignature(initial);

        startPolling();
        return START_STICKY;
    }

    private void startPolling() {
        if (scheduler != null && !scheduler.isShutdown()) return;
        scheduler = Executors.newSingleThreadScheduledExecutor();
        scheduler.scheduleWithFixedDelay(() -> {
            BingoNotificationHelper.BingoData data = BingoNotificationHelper.fetchFromServer(this);
            if (data == null) return;
            if (!data.active) {
                stopAndClear();
                return;
            }
            String sig = buildSignature(data);
            if (!sig.equals(lastSignature)) {
                lastSignature = sig;
                BingoNotificationHelper.showOrUpdate(this, data);
            }
        }, 3, 3, TimeUnit.SECONDS);
    }

    private String buildSignature(BingoNotificationHelper.BingoData data) {
        return data.active + "|" + data.title + "|" + data.prize + "|" +
                data.calledNumbers.size() + "|" + data.lastNumber + "|" + data.updatedAt;
    }

    private void stopAndClear() {
        if (scheduler != null) {
            scheduler.shutdownNow();
            scheduler = null;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            stopForeground(STOP_FOREGROUND_REMOVE);
        } else {
            stopForeground(true);
        }
        BingoNotificationHelper.cancel(this);
        stopSelf();
    }

    @Override
    public void onDestroy() {
        if (scheduler != null) {
            scheduler.shutdownNow();
            scheduler = null;
        }
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
