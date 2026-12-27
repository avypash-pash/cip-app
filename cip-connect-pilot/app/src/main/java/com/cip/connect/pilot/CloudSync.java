package com.cip.connect.pilot;

import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import java.nio.charset.StandardCharsets;
import java.util.UUID;

/** Opt-in Spark sync; store only an encrypted refresh token, never a password. */
final class CloudSync {
    private static final String KEY="cip.connect.spark.v1";
    static final int PERIODIC=40501, IMMEDIATE=40502;
    static SharedPreferences prefs(Context c){return c.getSharedPreferences("spark_aggregate",Context.MODE_PRIVATE);}
    static boolean configured(Context c){return prefs(c).getBoolean("consent",false);}
    static String project(Context c){return prefs(c).getString("project","");}
    static String apiKey(Context c){return prefs(c).getString("apiKey","");}
    static String generation(Context c){return prefs(c).getString("generation","");}
    static long last(Context c){return prefs(c).getLong("last",0);}
    static String state(Context c){return configured(c)?prefs(c).getString("state","pending"):"off";}
    static boolean current(Context c,String generation){return configured(c)&&generation.equals(generation(c));}
    private static SecretKey key() throws Exception {
        KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);
        if(ks.containsAlias(KEY))return (SecretKey)ks.getKey(KEY,null);
        KeyGenerator gen=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,"AndroidKeyStore");
        gen.init(new KeyGenParameterSpec.Builder(KEY,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
        return gen.generateKey();
    }
    private static void encrypt(SharedPreferences.Editor edit,String refresh) throws Exception{
        Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");cipher.init(Cipher.ENCRYPT_MODE,key());
        edit.putString("cipher",Base64.encodeToString(cipher.doFinal(refresh.getBytes(StandardCharsets.UTF_8)),Base64.NO_WRAP))
            .putString("iv",Base64.encodeToString(cipher.getIV(),Base64.NO_WRAP));
    }
    static synchronized void configure(Context c,String project,String apiKey,FirebaseWire.Session session) throws Exception {
        if(!FirebaseWire.valid(project,apiKey))throw new IllegalArgumentException("invalid config");
        stop(c);
        SharedPreferences.Editor edit=prefs(c).edit().putString("project",project).putString("apiKey",apiKey)
            .putString("generation",UUID.randomUUID().toString()).putBoolean("consent",true).putString("state","pending");
        encrypt(edit,session.refreshToken);
        if(!edit.commit())throw new IllegalStateException("configuration unavailable");
        schedule(c);
    }
    static synchronized String token(Context c,String generation) throws Exception{
        if(!current(c,generation))throw new IllegalStateException("disconnected");
        SharedPreferences p=prefs(c);Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.DECRYPT_MODE,key(),new GCMParameterSpec(128,Base64.decode(p.getString("iv",""),Base64.NO_WRAP)));
        return new String(cipher.doFinal(Base64.decode(p.getString("cipher",""),Base64.NO_WRAP)),StandardCharsets.UTF_8);
    }
    static synchronized boolean rotate(Context c,String generation,String refresh) throws Exception{
        if(!current(c,generation))return false;SharedPreferences.Editor edit=prefs(c).edit();
        encrypt(edit,refresh);return edit.commit();
    }
    static synchronized void report(Context c,String generation,String state,boolean success){
        if(!current(c,generation))return;SharedPreferences.Editor edit=prefs(c).edit().putString("state",state);
        if(success)edit.putLong("last",System.currentTimeMillis());edit.apply();
    }
    static synchronized void stop(Context c){
        prefs(c).edit().clear().commit();
        try{JobScheduler j=c.getSystemService(JobScheduler.class);if(j!=null){j.cancel(PERIODIC);j.cancel(IMMEDIATE);}}catch(RuntimeException ignored){}
        try{KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);if(ks.containsAlias(KEY))ks.deleteEntry(KEY);}catch(Exception ignored){}
    }
    static void schedule(Context c){
        if(!configured(c))return;
        try{
            JobScheduler j=c.getSystemService(JobScheduler.class);if(j==null)return;
            ComponentName component=new ComponentName(c,CloudJob.class);
            if(j.getPendingJob(PERIODIC)==null&&j.schedule(new JobInfo.Builder(PERIODIC,component)
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPeriodic(15*60*1000L).setPersisted(true).build())!=JobScheduler.RESULT_SUCCESS)
                report(c,generation(c),"error",false);
            now(c);
        }catch(RuntimeException e){report(c,generation(c),"error",false);}
    }
    static void now(Context c){
        if(!configured(c))return;
        try{JobScheduler j=c.getSystemService(JobScheduler.class);if(j==null)return;
            if(j.getPendingJob(IMMEDIATE)==null&&j.schedule(new JobInfo.Builder(IMMEDIATE,new ComponentName(c,CloudJob.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setMinimumLatency(1000).build())!=JobScheduler.RESULT_SUCCESS)
                report(c,generation(c),"error",false);
        }catch(RuntimeException e){report(c,generation(c),"error",false);}
    }
}
