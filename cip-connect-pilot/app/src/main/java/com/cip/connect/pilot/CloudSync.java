package com.cip.connect.pilot;

import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.net.URI;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import java.nio.charset.StandardCharsets;

/** The WebView never receives the URL, auth token or network permission. */
final class CloudSync {
    private static final String KEY="cip.connect.aggregate.v1";
    static final int PERIODIC=40501, IMMEDIATE=40502;
    static SharedPreferences prefs(Context c){return c.getSharedPreferences("cloud_aggregate",Context.MODE_PRIVATE);}
    static boolean configured(Context c){return prefs(c).getBoolean("consent",false);}
    static String endpoint(Context c){return prefs(c).getString("endpoint","");}
    static long last(Context c){return prefs(c).getLong("last",0);}
    static String state(Context c){return configured(c)?prefs(c).getString("state","pending"):"off";}
    static boolean valid(String endpoint,String token){
        try{
            URI u=URI.create(endpoint);
            String host=u.getHost();
            return "https".equals(u.getScheme())&&host!=null&&host.contains(".")&&host.matches("[A-Za-z0-9.-]+")
                &&u.getUserInfo()==null&&u.getQuery()==null&&u.getFragment()==null
                &&(u.getPort()==-1||u.getPort()==443)&&"/upload".equals(u.getPath())
                &&token.matches("[a-f0-9]{64}");
        }catch(RuntimeException e){return false;}
    }
    private static SecretKey key() throws Exception {
        KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);
        if(ks.containsAlias(KEY))return (SecretKey)ks.getKey(KEY,null);
        KeyGenerator gen=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,"AndroidKeyStore");
        gen.init(new KeyGenParameterSpec.Builder(KEY,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
        return gen.generateKey();
    }
    static void configure(Context c,String url,String token) throws Exception {
        if(!valid(url,token))throw new IllegalArgumentException("invalid endpoint");
        Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");cipher.init(Cipher.ENCRYPT_MODE,key());
        byte[] ciphertext=cipher.doFinal(token.getBytes(StandardCharsets.UTF_8));
        stop(c);
        if(!prefs(c).edit().putString("endpoint",url).putString("cipher",Base64.encodeToString(ciphertext,Base64.NO_WRAP))
            .putString("iv",Base64.encodeToString(cipher.getIV(),Base64.NO_WRAP)).putBoolean("consent",true).putString("state","pending").commit())
            throw new IllegalStateException("configuration unavailable");
        schedule(c);
    }
    static String token(Context c) throws Exception{
        SharedPreferences p=prefs(c);Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.DECRYPT_MODE,key(),new GCMParameterSpec(128,Base64.decode(p.getString("iv",""),Base64.NO_WRAP)));
        return new String(cipher.doFinal(Base64.decode(p.getString("cipher",""),Base64.NO_WRAP)),StandardCharsets.UTF_8);
    }
    static void stop(Context c){
        prefs(c).edit().clear().commit();
        JobScheduler j=c.getSystemService(JobScheduler.class);if(j!=null){j.cancel(PERIODIC);j.cancel(IMMEDIATE);}
    }
    static void schedule(Context c){
        if(!configured(c))return;
        JobScheduler j=c.getSystemService(JobScheduler.class);if(j==null)return;
        ComponentName component=new ComponentName(c,CloudJob.class);
        if(j.getPendingJob(PERIODIC)==null)j.schedule(new JobInfo.Builder(PERIODIC,component)
            .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPeriodic(15*60*1000L).setPersisted(true).build());
        now(c);
    }
    static void now(Context c){
        if(!configured(c))return;
        JobScheduler j=c.getSystemService(JobScheduler.class);if(j==null)return;
        if(j.getPendingJob(IMMEDIATE)==null)j.schedule(new JobInfo.Builder(IMMEDIATE,new ComponentName(c,CloudJob.class))
            .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setMinimumLatency(1000).build());
    }
}
