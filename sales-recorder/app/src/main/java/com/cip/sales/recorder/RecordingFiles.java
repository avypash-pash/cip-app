package com.cip.sales.recorder;

import android.content.Context;
import java.io.*;
import java.util.*;
import java.util.zip.*;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.nio.charset.StandardCharsets;

final class RecordingFiles {
    private RecordingFiles() {}
    static File root(Context c) { return new File(c.getFilesDir(), "sales-recordings"); }
    static File folder(Context c, String id) {
        if (!MeetingPolicy.visit(id)) throw new IllegalArgumentException("Invalid visit");
        return new File(root(c), id);
    }
    static File[] completed(Context c, String id) {
        File[] files = folder(c,id).listFiles(f -> f.isFile() && f.getName().matches("segment-[0-9]{3}\\.m4a"));
        if (files == null) return new File[0];
        Arrays.sort(files, Comparator.comparing(File::getName));
        return files;
    }
    static String[] visits(Context c) {
        File[] fs = root(c).listFiles(f -> f.isDirectory() && MeetingPolicy.visit(f.getName()));
        if (fs == null) return new String[0];
        Arrays.sort(fs, Comparator.comparingLong(File::lastModified).reversed());
        return Arrays.stream(fs).map(File::getName).toArray(String[]::new);
    }
    static synchronized File next(Context c,String id) throws IOException {
        purgeExpired(c);
        c.getSharedPreferences("sales-receipts",Context.MODE_PRIVATE).edit().remove(id).apply();
        File dir = folder(c,id);
        if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException("storage");
        int count = 0;
        File[] fs=dir.listFiles();
        if(fs!=null) for(File f:fs) if(f.getName().matches("segment-[0-9]{3}\\.(m4a|part)")){
            count=Math.max(count,Integer.parseInt(f.getName().substring(8,11)));
        }
        if(count>=MeetingPolicy.MAX_SEGMENTS) throw new IOException("limit");
        return new File(dir,String.format(Locale.ROOT,"segment-%03d.part",count+1));
    }
    static synchronized boolean finalizePart(File part) {
        if (part == null || !part.isFile() || part.length() == 0) return false;
        File done = new File(part.getParentFile(), part.getName().replaceFirst("\\.part$", ".m4a"));
        return !done.exists() && part.renameTo(done);
    }
    static int unfinished(Context c,String id) {
        File[] fs=folder(c,id).listFiles(f -> f.isFile()&&f.getName().matches("segment-[0-9]{3}\\.part"));
        return fs==null?0:fs.length;
    }
    static synchronized boolean deleteVisit(Context c,String id) {
        if(MeetingPolicy.same(id,RecorderService.activeVisit))return false;
        File dir=folder(c,id);
        File[] fs=dir.listFiles();
        if(fs==null)return !dir.exists();
        boolean ok=true;
        for(File f:fs) {
            if(!f.isFile()||!f.getName().matches("segment-[0-9]{3}\\.(m4a|part)"))return false;
            // Revoke explicit picker grants before deleting; a re-recording must not reuse old access.
            android.net.Uri uri=android.provider.DocumentsContract.buildDocumentUri("com.cip.sales.recorder.documents",id+"/"+f.getName());
            c.revokeUriPermission(uri,android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION|android.content.Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
            ok=f.delete()&&ok;
        }
        boolean deleted=ok&&dir.delete();
        if(deleted)c.getSharedPreferences("sales-receipts",Context.MODE_PRIVATE).edit().remove(id).apply();
        return deleted;
    }
    static synchronized void purgeExpired(Context c){
        for(String id:visits(c)){
            if(MeetingPolicy.same(id,RecorderService.activeVisit))continue;
            File[] fs=folder(c,id).listFiles();
            if(fs==null||fs.length==0)continue;
            long oldest=Long.MAX_VALUE;
            for(File f:fs)if(f.isFile())oldest=Math.min(oldest,f.lastModified());
            if(RetentionPolicy.expired(oldest,System.currentTimeMillis()))deleteVisit(c,id);
        }
    }
    private static String digest(String s){
        try{
            byte[] a=MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8));
            StringBuilder b=new StringBuilder();for(byte v:a)b.append(String.format(Locale.ROOT,"%02x",v&255));return b.toString();
        }catch(Exception e){throw new IllegalStateException("digest unavailable",e);}
    }
    private static String fingerprint(Context c,String id){
        StringBuilder s=new StringBuilder();
        for(File f:completed(c,id))s.append(f.getName()).append(':').append(f.length()).append(':').append(f.lastModified()).append(';');
        return digest(s.toString());
    }
    static synchronized String receipt(Context c,String id){
        purgeExpired(c);
        if(!MeetingPolicy.visit(id)||RecorderService.activeVisit!=null||completed(c,id).length==0||unfinished(c,id)!=0)throw new IllegalStateException("no completed visit");
        byte[] bytes=new byte[32];new SecureRandom().nextBytes(bytes);
        StringBuilder b=new StringBuilder();for(byte v:bytes)b.append(String.format(Locale.ROOT,"%02x",v&255));
        String token=b.toString();
        if(!c.getSharedPreferences("sales-receipts",Context.MODE_PRIVATE).edit()
            .putString(id,digest(token)+":"+System.currentTimeMillis()+":"+fingerprint(c,id)).commit())throw new IllegalStateException("receipt storage");
        return token;
    }
    static synchronized boolean consumeReceipt(Context c,String id,String token){
        if(!MeetingPolicy.visit(id)||token==null||!token.matches("[a-f0-9]{64}")||RecorderService.activeVisit!=null)return false;
        purgeExpired(c);
        String saved=c.getSharedPreferences("sales-receipts",Context.MODE_PRIVATE).getString(id,"");
        String[] fields=saved.split(":");
        if(fields.length!=3||!MessageDigest.isEqual(fields[0].getBytes(StandardCharsets.UTF_8),digest(token).getBytes(StandardCharsets.UTF_8))
            ||!fields[2].equals(fingerprint(c,id))||unfinished(c,id)!=0)return false;
        try{if(RetentionPolicy.expired(Long.parseLong(fields[1]),System.currentTimeMillis()))return false;}catch(NumberFormatException e){return false;}
        return deleteVisit(c,id);
    }
    static void zip(Context c,String id,OutputStream out) throws IOException {
        File[] fs=completed(c,id);
        if(fs.length==0) throw new IOException("no complete recording");
        try(ZipOutputStream z=new ZipOutputStream(out)){
            byte[] buffer=new byte[32*1024];
            for(File f:fs){
                z.putNextEntry(new ZipEntry(f.getName()));
                try(InputStream in=new FileInputStream(f)){
                    int n;while((n=in.read(buffer))!=-1)z.write(buffer,0,n);
                }
                z.closeEntry();
            }
        }
    }
}
