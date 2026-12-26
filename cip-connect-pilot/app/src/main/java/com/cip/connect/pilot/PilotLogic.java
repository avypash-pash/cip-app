package com.cip.connect.pilot;

import java.util.Locale;

/** Pure rules for notification-based evidence; not a WhatsApp message database. */
public final class PilotLogic {
    public static final String BUSINESS_PACKAGE="com.whatsapp.w4b";
    public static final long RETAIN_MS=7L*24*60*60*1000;
    public static final int MAX_ROWS=500;
    public enum Verdict { ACCEPT, NOT_BUSINESS, GROUP, UNCERTAIN }
    public static Verdict verdict(String pkg, boolean summary, boolean groupKnown, boolean group,
                                  boolean hasMessages, int remoteParticipants) {
        if (!BUSINESS_PACKAGE.equals(pkg)) return Verdict.NOT_BUSINESS;
        if (groupKnown && group) return Verdict.GROUP;
        if (summary || !groupKnown || !hasMessages || remoteParticipants != 1) return Verdict.UNCERTAIN;
        return Verdict.ACCEPT;
    }
    public static boolean validTime(long sent, long started, long now) {
        return sent > 0 && sent >= started && sent >= now-RETAIN_MS && sent <= now+60_000L;
    }
    public static String category(String message) {
        String m=message==null?"":message.toLowerCase(Locale.ROOT);
        if (includes(m,"הצעת מחיר","כמה עולה","מחיר","עלות","quote","price","estimate")) return "הצעת מחיר אפשרית";
        if (includes(m,"תקלה","לא עובד","לא עובדת","תיקון","שירות","מצלמה לא","בעיה","broken","repair","not working","service")) return "שירות / תקלה אפשרית";
        if (includes(m,"תשלום","חשבונית","קבלה","העברה","חוב","invoice","payment")) return "תשלום / מסמכים";
        return "הודעה";
    }
    private static boolean includes(String s,String... words) {
        for (String w:words) if (s.contains(w)) return true; return false;
    }
    public static String shortText(CharSequence input,int max) {
        if(input==null)return "";
        String s=input.toString().replaceAll("[\\p{Cntrl}&&[^\\n\\t]]","").trim();
        return s.length()>max?s.substring(0,max):s;
    }
    public static String status(boolean selfObserved, boolean active) {
        if (selfObserved) return "מענה יוצא נצפה • אין אישור מסירה";
        return active ? "הודעה נכנסת • מענה לא ידוע" : "ההתראה הוסרה • מענה לא ידוע";
    }
}
