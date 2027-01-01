package com.cip.sales.recorder;

import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.app.job.JobParameters;
import android.content.ComponentName;
import android.content.Context;

/** OS-managed local cleanup; no network. Also runs on direct app and provider access. */
public final class RetentionJob extends JobService {
    private static final int ID=9031;
    static void schedule(Context c){
        JobScheduler scheduler=c.getSystemService(JobScheduler.class);
        try{
            if(scheduler!=null&&scheduler.getPendingJob(ID)==null)
                scheduler.schedule(new JobInfo.Builder(ID,new ComponentName(c,RetentionJob.class))
                    .setPeriodic(60L*60*1000).setPersisted(true).build());
        }catch(RuntimeException ignored){/* Direct app/provider access still enforces expiration. */}
    }
    @Override public boolean onStartJob(JobParameters p){RecordingFiles.purgeExpired(this);return false;}
    @Override public boolean onStopJob(JobParameters p){return true;}
}
