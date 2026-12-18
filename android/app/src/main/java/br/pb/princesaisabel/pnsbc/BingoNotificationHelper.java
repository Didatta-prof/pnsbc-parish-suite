package br.pb.princesaisabel.pnsbc;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.view.View;
import android.widget.RemoteViews;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

public class BingoNotificationHelper {

    public static final String CHANNEL_ID = "pnsbc_bingo_live_v1";
    public static final int NOTIFICATION_ID = 7501;
    private static final String PREFS_NAME = "pnsbc_bingo_prefs";
    private static final String KEY_API_URL = "api_base_url";
    private static final String DEFAULT_API_URL = "https://pnsbc-parish-suite.onrender.com";

    public static class BingoData {
        public boolean active;
        public String title = "Bingo Paroquial";
        public String prize = "";
        public List<Integer> calledNumbers = new ArrayList<>();
        public Integer lastNumber = null;
        public String updatedAt = "";
    }

    public static void saveApiBaseUrl(Context context, String url) {
        if (url == null || url.trim().isEmpty()) return;
        String cleaned = url.trim().replaceAll("/+$", "");
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().putString(KEY_API_URL, cleaned).apply();
    }

    public static String getApiBaseUrl(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        return prefs.getString(KEY_API_URL, DEFAULT_API_URL);
    }

    public static BingoData parseJson(String jsonStr) {
        BingoData data = new BingoData();
        if (jsonStr == null || jsonStr.trim().isEmpty()) return data;
        try {
            JSONObject obj = new JSONObject(jsonStr);
            data.active = obj.optBoolean("active", false);
            String title = obj.optString("title", "").trim();
            if (!title.isEmpty()) data.title = title;
            data.prize = obj.optString("prize", "").trim();
            data.updatedAt = obj.optString("updatedAt", "");
            if (!obj.isNull("lastNumber")) {
                data.lastNumber = obj.optInt("lastNumber");
            }
            JSONArray arr = obj.optJSONArray("calledNumbers");
            if (arr != null) {
                for (int i = 0; i < arr.length(); i++) {
                    data.calledNumbers.add(arr.getInt(i));
                }
            }
        } catch (Exception ignored) {
        }
        return data;
    }

    public static BingoData fetchFromServer(Context context) {
        String baseUrl = getApiBaseUrl(context);
        HttpURLConnection conn = null;
        try {
            URL url = new URL(baseUrl + "/api/bingo");
            conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("GET");
            conn.setConnectTimeout(3500);
            conn.setReadTimeout(3500);
            conn.setUseCaches(false);
            int code = conn.getResponseCode();
            if (code >= 200 && code < 300) {
                BufferedReader reader = new BufferedReader(new InputStreamReader(conn.getInputStream()));
                StringBuilder sb = new StringBuilder();
                String line;
                while ((line = reader.readLine()) != null) {
                    sb.append(line);
                }
                reader.close();
                return parseJson(sb.toString());
            }
        } catch (Exception ignored) {
        } finally {
            if (conn != null) conn.disconnect();
        }
        return null;
    }

    public static void ensureChannel(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = context.getSystemService(NotificationManager.class);
            if (nm == null) return;
            if (nm.getNotificationChannel(CHANNEL_ID) == null) {
                NotificationChannel channel = new NotificationChannel(
                        CHANNEL_ID,
                        "Bingo Paroquial ao Vivo",
                        NotificationManager.IMPORTANCE_LOW
                );
                channel.setDescription("Mostra em tempo real as bolas sorteadas no bingo");
                channel.setSound(null, null);
                channel.enableVibration(false);
                channel.setShowBadge(false);
                channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
                nm.createNotificationChannel(channel);
            }
        }
    }

    public static Notification buildNotification(Context context, BingoData data) {
        ensureChannel(context);

        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent pendingIntent = PendingIntent.getActivity(context, 0, openIntent, flags);

        String pkg = context.getPackageName();
        int total = data.calledNumbers.size();
        String countLabel = total == 1 ? "1 bola" : total + " bolas";

        // Collapsed RemoteViews
        RemoteViews collapsed = new RemoteViews(pkg, R.layout.notification_bingo_collapsed);
        collapsed.setTextViewText(R.id.bingo_title, data.title);
        collapsed.setTextViewText(R.id.bingo_count, countLabel);
        collapsed.removeAllViews(R.id.bingo_balls_row_collapsed);

        if (total == 0) {
            collapsed.setViewVisibility(R.id.bingo_empty_hint, View.VISIBLE);
        } else {
            collapsed.setViewVisibility(R.id.bingo_empty_hint, View.GONE);
            int maxCollapsed = Math.min(total, 7);
            for (int i = 0; i < maxCollapsed; i++) {
                int ballNum = data.calledNumbers.get(total - 1 - i);
                boolean isLatest = (i == 0);
                RemoteViews ballView = new RemoteViews(
                        pkg,
                        isLatest ? R.layout.notification_bingo_ball_latest : R.layout.notification_bingo_ball
                );
                ballView.setTextViewText(R.id.bingo_ball_text, String.valueOf(ballNum));
                collapsed.addView(R.id.bingo_balls_row_collapsed, ballView);
            }
        }

        // Expanded RemoteViews
        RemoteViews expanded = new RemoteViews(pkg, R.layout.notification_bingo_expanded);
        expanded.setTextViewText(R.id.bingo_title, data.title);
        expanded.setTextViewText(R.id.bingo_count, countLabel);
        if (data.prize != null && !data.prize.isEmpty()) {
            expanded.setTextViewText(R.id.bingo_prize, data.prize);
            expanded.setViewVisibility(R.id.bingo_prize, View.VISIBLE);
        } else {
            expanded.setViewVisibility(R.id.bingo_prize, View.GONE);
        }

        expanded.removeAllViews(R.id.bingo_balls_row_1);
        expanded.removeAllViews(R.id.bingo_balls_row_2);
        expanded.removeAllViews(R.id.bingo_balls_row_3);

        if (total == 0) {
            expanded.setViewVisibility(R.id.bingo_empty_hint, View.VISIBLE);
            expanded.setViewVisibility(R.id.bingo_balls_row_1, View.GONE);
            expanded.setViewVisibility(R.id.bingo_balls_row_2, View.GONE);
            expanded.setViewVisibility(R.id.bingo_balls_row_3, View.GONE);
        } else {
            expanded.setViewVisibility(R.id.bingo_empty_hint, View.GONE);
            expanded.setViewVisibility(R.id.bingo_balls_row_1, View.VISIBLE);
            int perRow = 8;
            int maxExpanded = Math.min(total, 24);
            for (int i = 0; i < maxExpanded; i++) {
                int ballNum = data.calledNumbers.get(total - 1 - i);
                boolean isLatest = (i == 0);
                RemoteViews ballView = new RemoteViews(
                        pkg,
                        isLatest ? R.layout.notification_bingo_ball_latest : R.layout.notification_bingo_ball
                );
                ballView.setTextViewText(R.id.bingo_ball_text, String.valueOf(ballNum));
                if (i < perRow) {
                    expanded.addView(R.id.bingo_balls_row_1, ballView);
                } else if (i < perRow * 2) {
                    expanded.setViewVisibility(R.id.bingo_balls_row_2, View.VISIBLE);
                    expanded.addView(R.id.bingo_balls_row_2, ballView);
                } else {
                    expanded.setViewVisibility(R.id.bingo_balls_row_3, View.VISIBLE);
                    expanded.addView(R.id.bingo_balls_row_3, ballView);
                }
            }
            if (maxExpanded <= perRow) {
                expanded.setViewVisibility(R.id.bingo_balls_row_2, View.GONE);
                expanded.setViewVisibility(R.id.bingo_balls_row_3, View.GONE);
            } else if (maxExpanded <= perRow * 2) {
                expanded.setViewVisibility(R.id.bingo_balls_row_3, View.GONE);
            }
        }

        String summary = total > 0
                ? "Última bola: " + data.calledNumbers.get(total - 1) + " (" + countLabel + ")"
                : "Sorteio ao vivo iniciado";

        return new NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_bingo_notification)
                .setContentTitle(data.title)
                .setContentText(summary)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setSilent(true)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setStyle(new NotificationCompat.DecoratedCustomViewStyle())
                .setCustomContentView(collapsed)
                .setCustomBigContentView(expanded)
                .setContentIntent(pendingIntent)
                .build();
    }

    public static void showOrUpdate(Context context, BingoData data) {
        if (data == null || !data.active) {
            cancel(context);
            return;
        }
        try {
            Notification notification = buildNotification(context, data);
            NotificationManagerCompat.from(context).notify(NOTIFICATION_ID, notification);
        } catch (SecurityException ignored) {
            // POST_NOTIFICATIONS permission not granted
        }
    }

    public static void cancel(Context context) {
        NotificationManagerCompat.from(context).cancel(NOTIFICATION_ID);
    }
}
