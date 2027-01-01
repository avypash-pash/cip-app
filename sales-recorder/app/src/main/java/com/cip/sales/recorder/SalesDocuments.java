package com.cip.sales.recorder;

import android.database.Cursor;
import android.database.MatrixCursor;
import android.os.CancellationSignal;
import android.os.ParcelFileDescriptor;
import android.provider.DocumentsContract.Document;
import android.provider.DocumentsContract.Root;
import android.provider.DocumentsProvider;
import java.io.File;
import java.io.FileNotFoundException;

/** Read-only local picker. Only the system document picker can grant access to selected completed clips. */
public final class SalesDocuments extends DocumentsProvider {
    static final String ROOT="sales";
    static final String[] ROOT_COLS={Root.COLUMN_ROOT_ID,Root.COLUMN_DOCUMENT_ID,Root.COLUMN_TITLE,Root.COLUMN_FLAGS,Root.COLUMN_MIME_TYPES};
    static final String[] DOC_COLS={Document.COLUMN_DOCUMENT_ID,Document.COLUMN_DISPLAY_NAME,Document.COLUMN_MIME_TYPE,Document.COLUMN_FLAGS,Document.COLUMN_SIZE,Document.COLUMN_LAST_MODIFIED};
    @Override public boolean onCreate(){return true;}
    private static MatrixCursor cursor(String[] projection,String[] defaults){return new MatrixCursor(projection!=null?projection:defaults);}
    private static void put(MatrixCursor c, java.util.Map<String,Object> v){MatrixCursor.RowBuilder r=c.newRow();for(String k:c.getColumnNames())r.add(v.get(k));}
    @Override public Cursor queryRoots(String[] projection){
        MatrixCursor c=cursor(projection,ROOT_COLS);
        put(c,java.util.Map.of(Root.COLUMN_ROOT_ID,ROOT,Root.COLUMN_DOCUMENT_ID,ROOT,Root.COLUMN_TITLE,"C.I.P Sales",Root.COLUMN_FLAGS,Root.FLAG_LOCAL_ONLY,Root.COLUMN_MIME_TYPES,"audio/*"));
        return c;
    }
    private boolean available(String visit){RecordingFiles.purgeExpired(getContext());return MeetingPolicy.visit(visit)&&!MeetingPolicy.same(visit,RecorderService.activeVisit)&&RecordingFiles.completed(getContext(),visit).length>0;}
    private static String visitOf(String id){int i=id.indexOf('/');return i<0?id:id.substring(0,i);}
    private File file(String id) throws FileNotFoundException{
        if(id==null)throw new FileNotFoundException();
        String visit=visitOf(id);String name=id.substring(Math.min(id.length(),visit.length()+1));
        if(!available(visit)||!name.matches("segment-[0-9]{3}\\.m4a"))throw new FileNotFoundException();
        File f=new File(RecordingFiles.folder(getContext(),visit),name);
        if(!f.isFile())throw new FileNotFoundException();return f;
    }
    private void row(MatrixCursor c,String id) throws FileNotFoundException{
        boolean directory=ROOT.equals(id)||MeetingPolicy.visit(id);
        if(!ROOT.equals(id)&&directory&&!available(id))throw new FileNotFoundException();
        File f=directory?null:file(id);
        String name=ROOT.equals(id)?"C.I.P Sales":directory?id:"CIP-Sales-"+visitOf(id)+"--"+f.getName();
        java.util.Map<String,Object> v=new java.util.HashMap<>();
        v.put(Document.COLUMN_DOCUMENT_ID,id);v.put(Document.COLUMN_DISPLAY_NAME,name);
        v.put(Document.COLUMN_MIME_TYPE,directory?Document.MIME_TYPE_DIR:"audio/mp4");v.put(Document.COLUMN_FLAGS,0);
        if(f!=null){v.put(Document.COLUMN_SIZE,f.length());v.put(Document.COLUMN_LAST_MODIFIED,f.lastModified());}
        put(c,v);
    }
    @Override public Cursor queryDocument(String id,String[] projection) throws FileNotFoundException{
        MatrixCursor c=cursor(projection,DOC_COLS);row(c,id);return c;
    }
    @Override public Cursor queryChildDocuments(String parent,String[] projection,String sortOrder) throws FileNotFoundException{
        MatrixCursor c=cursor(projection,DOC_COLS);
        if(ROOT.equals(parent)){for(String id:RecordingFiles.visits(getContext()))if(available(id))row(c,id);}
        else if(available(parent)){for(File f:RecordingFiles.completed(getContext(),parent))row(c,parent+"/"+f.getName());}
        else throw new FileNotFoundException();
        return c;
    }
    @Override public ParcelFileDescriptor openDocument(String id,String mode,CancellationSignal signal) throws FileNotFoundException{
        if(!"r".equals(mode))throw new FileNotFoundException();
        return ParcelFileDescriptor.open(file(id),ParcelFileDescriptor.MODE_READ_ONLY);
    }
}
