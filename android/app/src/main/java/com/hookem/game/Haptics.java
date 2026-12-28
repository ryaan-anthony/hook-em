package com.hookem.game;

import android.content.Context;
import android.media.AudioAttributes;
import android.os.Build;
import android.os.VibrationAttributes;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.webkit.JavascriptInterface;
import java.util.Arrays;

/** Plays the game's vibration patterns. The page sends "ms,strength,ms,strength,..." with strength 0-255. */
final class Haptics {
    private static final int MAX_STEPS = 256, MAX_MS = 2000;
    private final Vibrator motor;
    private final boolean strength;

    Haptics(Context c) {
        motor = Build.VERSION.SDK_INT >= 31
            ? c.getSystemService(VibratorManager.class).getDefaultVibrator()
            : c.getSystemService(Vibrator.class);
        strength = motor != null && motor.hasAmplitudeControl();
    }

    @JavascriptInterface
    public boolean available() { return motor != null && motor.hasVibrator(); }

    @JavascriptInterface
    public void play(String pattern) {
        long[][] p = parse(pattern, strength);
        if (p == null || !available()) return;
        int[] power = new int[p[1].length];
        for (int i = 0; i < power.length; i++) power[i] = (int) p[1][i];
        VibrationEffect e = strength
            ? VibrationEffect.createWaveform(p[0], power, -1)
            : VibrationEffect.createWaveform(onOff(p[0], p[1]), -1);
        // counted as media in a game, so the phone's own vibration settings are respected
        if (Build.VERSION.SDK_INT >= 33) {
            motor.vibrate(e, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_MEDIA));
        } else {
            motor.vibrate(e, new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
        }
    }

    @JavascriptInterface
    public void stop() { if (motor != null) motor.cancel(); }

    /** Returns {milliseconds, strengths}, or null when there is nothing to feel. */
    static long[][] parse(String s, boolean strength) {
        if (s == null || s.isEmpty() || s.length() > MAX_STEPS * 10) return null;
        String[] f = s.split(",");
        int n = f.length / 2;
        if (n == 0 || n > MAX_STEPS || f.length % 2 != 0) return null;
        long[] ms = new long[n], power = new long[n];
        long total = 0;
        boolean any = false;
        try {
            for (int i = 0; i < n; i++) {
                ms[i] = Math.max(1, Math.min(MAX_MS, Integer.parseInt(f[2 * i])));
                power[i] = Math.max(0, Math.min(255, Integer.parseInt(f[2 * i + 1])));
                any |= power[i] > 0;
                total += ms[i];
            }
        } catch (NumberFormatException e) { return null; }
        return any && total <= 5L * MAX_MS ? new long[][] {ms, power} : null;
    }

    /** Motors that only know on and off: a weaker pulse becomes a shorter one. Starts with a pause, as Android expects. */
    static long[] onOff(long[] ms, long[] power) {
        long[] out = new long[ms.length * 2 + 1];
        int n = 0;
        long rest = 0;
        for (int i = 0; i < ms.length; i++) {
            long on = power[i] < 18 ? 0 : Math.min(ms[i], Math.max(8, Math.round(ms[i] * Math.min(1, .35 + power[i] / 340.0))));
            if (on == 0) { rest += ms[i]; continue; }
            out[n++] = rest;
            out[n++] = on;
            rest = ms[i] - on;
        }
        return Arrays.copyOf(out, n);
    }
}
