package com.cip.sales.recorder;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.media.MediaRecorder;
import android.os.*;
import java.io.File;

/** Captures only after an explicit visible activity action. Never auto-starts or uploads. */
public final class RecorderService extends Service {
    static final String START="com.cip.sales.START", STOP="com.cip.sales.STOP", PAUSE="com.cip.sales.PAUSE", RESUME="com.cip.sales.RESUME";
    static final String EXTRA_VISIT="visit";
    private static final int NOTICE=501;
    private static final String CHANNEL="sales_recording";
    static volatile String activeVisit=null;
    static volatile String message="אין הקלטה פעילה";
    static volatile boolean paused=false;
    private MediaRecorder recorder;
    private File part;
    private long began;
    private PowerManager.WakeLock wake;
    private final Handler handler=new Handler(Looper.getMainLooper());
    private final Runnable limit=()->finish("מגבלת משך ההקלטה הושגה");
    private final Runnable rotate=()->{
        if(activeVisit==null||paused||recorder==null)return;
        if(!closeSegment()){finish("קטע לא נשמר; ההקלטה הופסקה");return;}
        try{startSegment();}catch(Exception e){finish("לא ניתן להמשיך לקטע הבא");}
    };
    private void acquireWake(){
        releaseWake();
        wake=getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK,"CIPSales:Recording");
        wake.acquire(MeetingPolicy.MAX_MS+5000);
    }
    private void releaseWake(){if(wake!=null){if(wake.isHeld())wake.release();wake=null;}}
    @Override public IBinder onBind(Intent i){return null;}
    @Override public void onCreate(){super.onCreate();
        getSystemService(NotificationManager.class).createNotificationChannel(new NotificationChannel(CHANNEL,"הקלטת פגישת מכירה",NotificationManager.IMPORTANCE_LOW));
    }
    private boolean permitted(){
        return checkSelfPermission(Manifest.permission.RECORD_AUDIO)==PackageManager.PERMISSION_GRANTED &&
          getSystemService(NotificationManager.class).areNotificationsEnabled() &&
          getSystemService(NotificationManager.class).getNotificationChannel(CHANNEL).getImportance()!=NotificationManager.IMPORTANCE_NONE &&
          (Build.VERSION.SDK_INT<33 || checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)==PackageManager.PERMISSION_GRANTED);
    }
    private PendingIntent control(String action,int request) {
        Intent i=new Intent(this,RecorderService.class).setAction(action).putExtra(EXTRA_VISIT,activeVisit);
        return PendingIntent.getService(this,request,i,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
    }
    private Notification notification() {
        Intent open=new Intent(this,MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP|Intent.FLAG_ACTIVITY_CLEAR_TOP)
                .putExtra(EXTRA_VISIT,activeVisit);
        PendingIntent content=PendingIntent.getActivity(this,1,open,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder n=new Notification.Builder(this,CHANNEL).setSmallIcon(android.R.drawable.ic_btn_speak_now)
          .setContentTitle(paused?"C.I.P Sales — הקלטה מושהית":"C.I.P Sales — פגישה מוקלטת")
          .setContentText(paused?"המיקרופון סגור. פתח את האפליקציה להמשך.":"לחץ להשהיה או לסיום ההקלטה")
          .setVisibility(Notification.VISIBILITY_PUBLIC).setOngoing(true).setOnlyAlertOnce(true).setContentIntent(content)
          .addAction(android.R.drawable.ic_menu_close_clear_cancel,"עצור",control(STOP,2));
        if(!paused)n.addAction(android.R.drawable.ic_media_pause,"השהה",control(PAUSE,3));
        return n.build();
    }
    private Notification preparingNotice(){
        return new Notification.Builder(this,CHANNEL).setSmallIcon(android.R.drawable.ic_btn_speak_now)
            .setContentTitle("C.I.P Sales — בודק הרשאות").setContentText("המיקרופון עדיין לא פעיל")
            .setOngoing(true).setOnlyAlertOnce(true).build();
    }
    private void showNotice(){getSystemService(NotificationManager.class).notify(NOTICE,notification());}
    @Override public int onStartCommand(Intent i,int flags,int startId){
        if(i==null){finish("הקלטה הופסקה — לא הופעלה מחדש");return START_NOT_STICKY;}
        String id=i.getStringExtra(EXTRA_VISIT), action=i.getAction();
        if(START.equals(action)){
            if(activeVisit!=null)return START_NOT_STICKY;
            try{
                // Satisfy startForegroundService immediately even if the user revoked
                // microphone permission. API 34+ enforces microphone type permissions.
                int preparingType=Build.VERSION.SDK_INT>=34?ServiceInfo.FOREGROUND_SERVICE_TYPE_SHORT_SERVICE:0;
                startForeground(NOTICE,preparingNotice(),preparingType);
                RetentionJob.schedule(this);RecordingFiles.purgeExpired(this);
                if(!MeetingPolicy.visit(id)||!i.getBooleanExtra("consent",false)||!permitted()){
                    finish("לא התחילה הקלטה: נדרשות הסכמה והרשאות");return START_NOT_STICKY;
                }
                activeVisit=id;paused=false;began=SystemClock.elapsedRealtime();
                startForeground(NOTICE,notification(),ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE);
                acquireWake();startSegment();
                message="מקליט ברקע — אפשר לנעול את המסך";
                handler.postDelayed(limit,MeetingPolicy.MAX_MS);
            }catch(Exception e){finish("לא הצלחנו להתחיל הקלטה. בדוק הרשאות, נפח אחסון וזמינות מיקרופון.");}
        }else if(MeetingPolicy.same(id,activeVisit)){
            if(STOP.equals(action))finish("ההקלטה הסתיימה");
            else if(PAUSE.equals(action)&&!paused){
                boolean ok=closeSegment();releaseWake();paused=true;
                message=ok?"הקלטה מושהית — אין האזנה":"הקלטה מושהית — קטע לא נשמר כראוי";
                showNotice();
            }else if(RESUME.equals(action)&&paused){
                if(!i.getBooleanExtra("consent",false)||!permitted()){message="אין הרשאה להמשך";return START_NOT_STICKY;}
                try{acquireWake();startSegment();paused=false;message="מקליט ברקע";showNotice();}
                catch(Exception e){finish("לא ניתן לחדש את ההקלטה");}
            }
        }else if(activeVisit==null)stopSelf(startId);
        return START_NOT_STICKY;
    }
    @SuppressWarnings("deprecation")
    private void startSegment() throws Exception {
        long remaining=MeetingPolicy.remaining(began,SystemClock.elapsedRealtime());
        if(remaining<1000)throw new IllegalStateException("limit");
        part=RecordingFiles.next(this,activeVisit);
        recorder=Build.VERSION.SDK_INT>=31?new MediaRecorder(this):new MediaRecorder();
        recorder.setAudioSource(MediaRecorder.AudioSource.MIC);
        recorder.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4);
        recorder.setAudioEncoder(MediaRecorder.AudioEncoder.AAC);
        recorder.setAudioSamplingRate(16000);
        recorder.setAudioEncodingBitRate(64000);
        recorder.setMaxDuration((int)remaining);
        recorder.setMaxFileSize(80L*1024*1024);
        recorder.setOnInfoListener((r,what,extra)->{
            if(what==MediaRecorder.MEDIA_RECORDER_INFO_MAX_DURATION_REACHED||what==MediaRecorder.MEDIA_RECORDER_INFO_MAX_FILESIZE_REACHED)
                handler.post(()->{if(r==recorder)finish("ההקלטה הסתיימה במגבלת זמן או גודל");});
        });
        recorder.setOnErrorListener((r,what,extra)->handler.post(()->{if(r==recorder)finish("שגיאת מיקרופון — בדוק הקטעים שנשמרו");}));
        recorder.setOutputFile(part.getAbsolutePath());
        recorder.prepare();recorder.start();
        if(remaining>MeetingPolicy.SEGMENT_MS+1000)handler.postDelayed(rotate,MeetingPolicy.SEGMENT_MS);
    }
    private boolean closeSegment(){
        handler.removeCallbacks(rotate);
        if(recorder==null)return true;
        MediaRecorder r=recorder;recorder=null;
        boolean success=false;
        try{r.stop();success=true;}catch(RuntimeException ignored){}
        finally{try{r.release();}catch(RuntimeException ignored){}}
        File p=part;part=null;
        boolean completed=success&&RecordingFiles.finalizePart(p);
        // Do not leave an unreadable partial clip when recorder setup/stop failed.
        if(!completed&&p!=null&&p.isFile())p.delete();
        return completed;
    }
    private void finish(String reason){
        handler.removeCallbacks(limit);
        boolean ok=closeSegment();releaseWake();
        activeVisit=null;paused=false;
        message=ok?reason:reason+" — קטע אחרון לא הושלם";
        stopForeground(STOP_FOREGROUND_REMOVE);stopSelf();
    }
    @Override public void onTimeout(int startId){finish("זמן בדיקת ההרשאות הסתיים");}
    @Override public void onDestroy(){
        handler.removeCallbacks(limit);
        if(activeVisit!=null){
            boolean ok=closeSegment();activeVisit=null;paused=false;
            message=ok?"ההקלטה הופסקה על ידי המערכת":"ההקלטה הופסקה — קטע לא הושלם";
        }
        releaseWake();super.onDestroy();
    }
}
