package com.cip.connect.pilot;

import android.content.ContentValues;
import android.content.Context;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.List;

final class PilotStore extends SQLiteOpenHelper {
    static final String PREF="pilot_settings";
    static final String[] DIAGNOSTICS={"groups","uncertain","allowed","errors","received","noExtras","summary","noGroupFlag","noMessages","noSelf","ambiguousSender","noFreshText"};
    private static volatile PilotStore instance;
    final SharedPreferences prefs;
    // Listener callbacks and the activity are in the same app process. A persisted
    // flag is stale after a process kill; start disconnected on each process start.
    private volatile boolean listenerConnected;
    static PilotStore get(Context c) {
        if(instance==null) synchronized(PilotStore.class){if(instance==null)instance=new PilotStore(c.getApplicationContext());}
        return instance;
    }
    private PilotStore(Context c) {
        super(c,"connect_pilot.db",null,1);prefs=c.getSharedPreferences(PREF,Context.MODE_PRIVATE);
    }
    @Override public void onConfigure(SQLiteDatabase db) {
        super.onConfigure(db);
        // This PRAGMA returns a result row. execSQL is for non-query statements.
        try(Cursor c=db.rawQuery("PRAGMA secure_delete=ON",null)){
            if(!c.moveToFirst()||c.getInt(0)!=1){
                throw new IllegalStateException("secure_delete unavailable");
            }
        }
    }
    @Override public void onCreate(SQLiteDatabase db) {
        db.execSQL("CREATE TABLE evidence(id TEXT PRIMARY KEY, chat TEXT NOT NULL, notice TEXT NOT NULL, name TEXT NOT NULL, body TEXT NOT NULL, time INTEGER NOT NULL, outgoing INTEGER NOT NULL, active INTEGER NOT NULL DEFAULT 1)");
        db.execSQL("CREATE INDEX evidence_chat_time ON evidence(chat,time)");
        db.execSQL("CREATE INDEX evidence_notice ON evidence(notice)");
    }
    @Override public void onUpgrade(SQLiteDatabase db,int old,int next){throw new IllegalStateException("No database migration defined");}
    boolean enabled(){return prefs.getBoolean("enabled",false);}
    long start(){return prefs.getLong("start",Long.MAX_VALUE);}
    synchronized void enable(){
        prefs.edit().putBoolean("enabled",true).putLong("start",System.currentTimeMillis()).apply();touch();
    }
    synchronized void pause(){prefs.edit().putBoolean("enabled",false).apply();touch();}
    synchronized void count(String key){
        if(!enabled())return;
        prefs.edit().putInt(key,prefs.getInt(key,0)+1).apply();touch();
    }
    synchronized void touch(){prefs.edit().putLong("changed",System.currentTimeMillis()).apply();}
    synchronized void connected(boolean connected){
        listenerConnected=connected;
    }
    boolean connected(){return listenerConnected;}
    synchronized void checkStorage(){cleanup();}
    int countOf(String k){return prefs.getInt(k,0);}
    long changed(){return prefs.getLong("changed",0);}
    synchronized void save(String chatKey,String noticeKey,String name,String body,long time,boolean outgoing) {
        if(!enabled() || !PilotLogic.validTime(time,start(),System.currentTimeMillis()))return;
        String chat=hash(chatKey),notice=hash(noticeKey);
        // Notification reposts often contain the same messages. Never duplicate the same evidence.
        String id=hash(chat+"|"+time+"|"+outgoing+"|"+body);
        ContentValues v=new ContentValues();
        v.put("id",id);v.put("chat",chat);v.put("notice",notice);
        v.put("name",PilotLogic.shortText(name,80));v.put("body",PilotLogic.shortText(body,320));
        v.put("time",time);v.put("outgoing",outgoing?1:0);v.put("active",1);
        SQLiteDatabase db=getWritableDatabase();
        if(db.insertWithOnConflict("evidence",null,v,SQLiteDatabase.CONFLICT_IGNORE)!=-1)touch();
        cleanup();
    }
    synchronized void removed(String noticeKey) {
        if(!enabled())return;
        ContentValues v=new ContentValues();v.put("active",0);
        if(getWritableDatabase().update("evidence",v,"notice=? AND active=1",new String[]{hash(noticeKey)})>0)touch();
    }
    synchronized void cleanup() {
        SQLiteDatabase db=getWritableDatabase();
        int deleted=db.delete("evidence","time<?",new String[]{Long.toString(System.currentTimeMillis()-PilotLogic.RETAIN_MS)});
        db.execSQL("DELETE FROM evidence WHERE id IN (SELECT id FROM evidence ORDER BY time DESC,id DESC LIMIT -1 OFFSET "+PilotLogic.MAX_ROWS+")");
        if(deleted>0)touch();
    }
    synchronized List<Row> rows(){
        cleanup(); List<Row> rows=new ArrayList<>();
        // Latest observed event per conversation. Prefer incoming when timestamps tie.
        try(Cursor c=getReadableDatabase().rawQuery("SELECT name,body,time,outgoing,active,chat FROM evidence ORDER BY time DESC,outgoing ASC,id DESC",null)){
            java.util.HashSet<String> seen=new java.util.HashSet<>();
            while(c.moveToNext())if(seen.add(c.getString(5)))rows.add(new Row(c.getString(0),c.getString(1),c.getLong(2),c.getInt(3)==1,c.getInt(4)==1));
        }return rows;
    }
    synchronized int events(boolean outgoing) {
        cleanup();
        try(Cursor c=getReadableDatabase().rawQuery("SELECT COUNT(*) FROM evidence WHERE outgoing=?",new String[]{outgoing?"1":"0"})){
            return c.moveToFirst()?c.getInt(0):0;
        }
    }
    synchronized void clearAll(){
        pause(); getWritableDatabase().delete("evidence",null,null);
        getWritableDatabase().execSQL("VACUUM");
        SharedPreferences.Editor edit=prefs.edit().remove("start");for(String k:DIAGNOSTICS)edit.remove(k);edit.apply();
        touch();
    }
    private static String hash(String s){
        try{byte[] b=MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8));StringBuilder h=new StringBuilder();for(byte x:b)h.append(String.format(java.util.Locale.ROOT,"%02x",x&255));return h.toString();}
        catch(Exception e){throw new IllegalStateException(e);}
    }
    static final class Row{
        final String name,body;final long time;final boolean outgoing,active;
        Row(String n,String b,long t,boolean o,boolean a){name=n;body=b;time=t;outgoing=o;active=a;}
    }
}
