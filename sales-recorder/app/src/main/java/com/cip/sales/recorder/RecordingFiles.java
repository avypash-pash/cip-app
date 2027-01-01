package com.cip.sales.recorder;

import android.content.Context;
import java.io.*;
import java.util.*;
import java.util.zip.*;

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
    static File next(Context c,String id) throws IOException {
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
    static boolean finalizePart(File part) {
        if (part == null || !part.isFile() || part.length() == 0) return false;
        File done = new File(part.getParentFile(), part.getName().replaceFirst("\\.part$", ".m4a"));
        return !done.exists() && part.renameTo(done);
    }
    static int unfinished(Context c,String id) {
        File[] fs=folder(c,id).listFiles(f -> f.isFile()&&f.getName().matches("segment-[0-9]{3}\\.part"));
        return fs==null?0:fs.length;
    }
    static boolean deleteVisit(Context c,String id) {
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
        return ok&&dir.delete();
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
