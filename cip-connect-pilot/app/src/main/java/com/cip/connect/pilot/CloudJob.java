package com.cip.connect.pilot;

import android.app.NotificationManager;
import android.app.job.JobParameters;
import android.app.job.JobService;
import android.content.ComponentName;
import org.json.JSONObject;
import java.net.URL;
import javax.net.ssl.HttpsURLConnection;
import java.nio.charset.StandardCharsets;

/** Only fixed aggregate counters are transmitted. No chat, text, name, phone or ID. */
public final class CloudJob extends JobService {
    private final java.util.concurrent.ConcurrentHashMap<Integer,Thread> running=new java.util.concurrent.ConcurrentHashMap<>();
    @Override public boolean onStartJob(JobParameters params){
        int id=params.getJobId();
        Thread worker=new Thread(()->{
            boolean retry=false; HttpsURLConnection conn=null;
            try{
                if(!CloudSync.configured(this))return;
                String endpoint=CloudSync.endpoint(this),token=CloudSync.token(this);
                if(!CloudSync.valid(endpoint,token))throw new IllegalStateException("invalid configuration");
                JSONObject summary=summary();
                if(Thread.currentThread().isInterrupted()||!CloudSync.configured(this)||!endpoint.equals(CloudSync.endpoint(this)))return;
                conn=(HttpsURLConnection)new URL(endpoint).openConnection();
                conn.setInstanceFollowRedirects(false);conn.setConnectTimeout(10000);conn.setReadTimeout(10000);
                conn.setRequestMethod("POST");conn.setRequestProperty("Authorization","Bearer "+token);
                conn.setRequestProperty("Content-Type","application/json");conn.setDoOutput(true);
                byte[] bytes=summary.toString().getBytes(StandardCharsets.UTF_8);conn.setFixedLengthStreamingMode(bytes.length);
                try(java.io.OutputStream out=conn.getOutputStream()){out.write(bytes);}
                int code=conn.getResponseCode();
                if(!Thread.currentThread().isInterrupted()&&CloudSync.configured(this)&&endpoint.equals(CloudSync.endpoint(this))){
                    if(code==200)CloudSync.prefs(this).edit().putString("state","ok").putLong("last",System.currentTimeMillis()).apply();
                    else if(code==401||code==403)CloudSync.prefs(this).edit().putString("state","auth").apply();
                    else {CloudSync.prefs(this).edit().putString("state","error").apply();retry=code>=500;}
                }
            }catch(Exception e){if(!Thread.currentThread().isInterrupted()&&CloudSync.configured(this)){CloudSync.prefs(this).edit().putString("state","error").apply();retry=true;}}
            finally{if(conn!=null)conn.disconnect();if(running.remove(id,Thread.currentThread()))jobFinished(params,retry);}
        },"cip-aggregate-sync");
        // Android can run the periodic and manual job concurrently. Backend rejects older timestamps.
        running.put(id,worker);worker.start();return true;
    }
    @Override public boolean onStopJob(JobParameters params){
        Thread t=running.remove(params.getJobId());if(t!=null)t.interrupt();return CloudSync.configured(this);
    }
    private JSONObject summary() throws Exception {
        PilotStore store=PilotStore.get(this);
        boolean access=false;
        try{NotificationManager nm=getSystemService(NotificationManager.class);access=nm!=null&&nm.isNotificationListenerAccessGranted(new ComponentName(this,WhatsAppListener.class));}catch(RuntimeException ignored){}
        boolean listener=store.connected(),enabled=store.enabled(),storage=false;
        JSONObject counts=null;
        synchronized(store){
            try{
                store.checkStorage();storage=true;
                if(access&&listener&&enabled){
                    counts=new JSONObject();int unknown=0,outgoing=0;
                    for(PilotStore.Row row:store.rows()){if(row.outgoing)outgoing++;else unknown++;}
                    counts.put("unknownChats",unknown).put("outgoingChats",outgoing).put("incoming",store.events(false)).put("outgoing",store.events(true));
                    for(String k:new String[]{"received","groups","uncertain","allowed","errors"})counts.put(k,store.countOf(k));
                }
            }catch(Exception e){storage=false;counts=null;}
        }
        return new JSONObject().put("version",1).put("observedAt",System.currentTimeMillis())
            .put("status",new JSONObject().put("access",access).put("listener",listener).put("storage",storage).put("enabled",enabled))
            .put("counts",counts==null?JSONObject.NULL:counts);
    }
}
