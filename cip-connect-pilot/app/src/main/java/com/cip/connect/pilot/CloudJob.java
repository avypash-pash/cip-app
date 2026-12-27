package com.cip.connect.pilot;

import android.app.NotificationManager;
import android.app.job.JobParameters;
import android.app.job.JobService;
import android.content.ComponentName;
import org.json.JSONObject;

/** Only fixed aggregate counters are transmitted. No chat, text, name, phone or ID. */
public final class CloudJob extends JobService {
    private final java.util.concurrent.ConcurrentHashMap<Integer,Thread> running=new java.util.concurrent.ConcurrentHashMap<>();
    @Override public boolean onStartJob(JobParameters params){
        int id=params.getJobId();
        Thread worker=new Thread(()->{
            boolean retry=false;
            String generation=CloudSync.generation(this);
            try{
                synchronized(CloudJob.class){
                    if(Thread.currentThread().isInterrupted()||!CloudSync.current(this,generation))return;
                    String project=CloudSync.project(this),key=CloudSync.apiKey(this);
                    FirebaseWire.Session session=FirebaseWire.refresh(project,key,CloudSync.token(this,generation));
                    if(Thread.currentThread().isInterrupted()||!CloudSync.rotate(this,generation,session.refreshToken))return;
                    JSONObject data=summary();
                    if(Thread.currentThread().isInterrupted()||!CloudSync.current(this,generation))return;
                    FirebaseWire.upload(project,session.idToken,data);
                    if(!Thread.currentThread().isInterrupted())CloudSync.report(this,generation,"ok",true);
                }
            }catch(FirebaseWire.Failure e){
                if(!Thread.currentThread().isInterrupted())CloudSync.report(this,generation,e.status==400||e.status==401||e.status==403?"auth":"error",false);
                retry=e.status==429||e.status>=500;
            }catch(Exception e){if(!Thread.currentThread().isInterrupted()){CloudSync.report(this,generation,"error",false);retry=true;}}
            finally{if(running.remove(id,Thread.currentThread()))jobFinished(params,retry);}
        },"cip-aggregate-sync");
        // Android can run the periodic and manual job concurrently. Firebase Rules reject older timestamps.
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
