package com.cip.sales.recorder;

import java.util.regex.Pattern;

/** No Android dependencies: the same validation is used for all entry paths. */
public final class MeetingPolicy {
    private MeetingPolicy() {}
    private static final Pattern VISIT = Pattern.compile("cip-field-visit-[A-Za-z0-9_-]{1,140}");
    public static final long MAX_MS = 90L * 60 * 1000;
    public static final long SEGMENT_MS = 8L * 60 * 1000;
    public static final int MAX_SEGMENTS = 20;
    public static boolean visit(String id) { return id != null && VISIT.matcher(id).matches(); }
    public static boolean mode(String m) { return "start".equals(m) || "stop".equals(m) || "review".equals(m); }
    public static boolean canStart(String requested, String active, boolean consent, boolean microphone, boolean notifications) {
        return visit(requested) && active == null && consent && microphone && notifications;
    }
    public static boolean same(String requested, String active) { return visit(requested) && requested.equals(active); }
    public static long remaining(long began, long now) {
        if (began < 0 || now < began) return 0;
        return Math.max(0, MAX_MS - (now - began));
    }
}
