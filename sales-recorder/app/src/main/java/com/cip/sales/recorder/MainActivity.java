package com.cip.sales.recorder;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.widget.*;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;

public final class MainActivity extends Activity {
    private static final int EXPORT=51, PERMISSIONS=52;
    private static final int BLUE=0xff0d4055, RED=0xff983f2b;
    private String visit, mode="review", exportVisit;
    private CheckBox consent;
    private TextView status;
    private LinearLayout body;
    private final Handler timer=new Handler(Looper.getMainLooper());
    private String lastUi="";
    private boolean exporting=false;
    private final Runnable refresh=new Runnable(){public void run(){
        if(!isFinishing()){
            String next=uiKey();
            if(!next.equals(lastUi))draw();
            timer.postDelayed(this,800);
        }
    }};
    @Override public void onCreate(Bundle state){super.onCreate(state);RetentionJob.schedule(this);RecordingFiles.purgeExpired(this);accept(getIntent());
        if(state!=null){
            String x=state.getString("visit"),m=state.getString("mode");if(MeetingPolicy.visit(x))visit=x;if(MeetingPolicy.mode(m))mode=m;
            x=state.getString("exportVisit");if(MeetingPolicy.visit(x))exportVisit=x;
        }
        stopOnCheckout();draw();
    }
    @Override protected void onNewIntent(Intent i){super.onNewIntent(i);setIntent(i);accept(i);stopOnCheckout();draw();}
    @Override protected void onSaveInstanceState(Bundle b){super.onSaveInstanceState(b);b.putString("visit",visit);b.putString("mode",mode);b.putString("exportVisit",exportVisit);}
    @Override protected void onResume(){super.onResume();RecordingFiles.purgeExpired(this);draw();timer.removeCallbacks(refresh);timer.post(refresh);}
    @Override protected void onPause(){timer.removeCallbacks(refresh);super.onPause();}
    private void accept(Intent i){
        visit=null;mode="review";
        Uri u=i==null?null:i.getData();
        if(u!=null&&"cipsales".equals(u.getScheme())&&"meeting".equals(u.getHost())&&u.getPathSegments().size()==1){
            String id=u.getPathSegments().get(0),m=u.getQueryParameter("mode");
            if(MeetingPolicy.visit(id)&&"purge".equals(m)){
                visit=id;mode="review";
                boolean deleted=RecordingFiles.consumeReceipt(this,id,u.getQueryParameter("receipt"));
                toast(deleted?"התמלול הושלם וההקלטה המקומית נמחקה":"לא התקבלה אסמכתת מחיקה תקפה, או שהקבצים כבר אינם זמינים");
                setIntent(new Intent(this,MainActivity.class)); // do not retain a receipt in the activity intent
            }else if(MeetingPolicy.visit(id)&&MeetingPolicy.mode(m)){visit=id;mode=m;}
        }else if(RecorderService.activeVisit!=null){
            // Launcher/notification only selects the active visit; never executes a command.
            visit=RecorderService.activeVisit;mode="review";
        }
    }
    // A checkout link may stop only its matching active visit; it can never start a recording.
    private void stopOnCheckout(){
        if("stop".equals(mode)&&MeetingPolicy.same(visit,RecorderService.activeVisit))send(RecorderService.STOP,false);
    }
    private int dp(int v){return Math.round(v*getResources().getDisplayMetrics().density);}
    private TextView label(String t,int size,int color){TextView x=new TextView(this);x.setText(t);x.setTextSize(size);x.setTextColor(color);x.setPadding(0,dp(5),0,dp(5));return x;}
    private void text(String s,int size,int color){body.addView(label(s,size,color));}
    private void button(String s,int color,Runnable action){Button b=new Button(this);b.setText(s);b.setAllCaps(false);b.setTextSize(17);b.setTextColor(Color.WHITE);b.setBackgroundTintList(android.content.res.ColorStateList.valueOf(color));b.setMinHeight(dp(48));b.setOnClickListener(v->action.run());LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,-2);p.topMargin=dp(7);body.addView(b,p);}
    private boolean mic(){return checkSelfPermission(Manifest.permission.RECORD_AUDIO)==PackageManager.PERMISSION_GRANTED;}
    private boolean notice(){return getSystemService(NotificationManager.class).areNotificationsEnabled()&&(Build.VERSION.SDK_INT<33||checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)==PackageManager.PERMISSION_GRANTED);}
    private String uiKey(){return String.valueOf(visit)+"|"+mode+"|"+RecorderService.activeVisit+"|"+RecorderService.paused+"|"+RecorderService.message+"|"+mic()+"|"+notice()+"|"+exporting;}
    private void draw(){
        lastUi=uiKey();
        ScrollView sc=new ScrollView(this);sc.setFillViewport(true);sc.setBackgroundColor(Color.rgb(246,249,250));
        body=new LinearLayout(this);body.setOrientation(LinearLayout.VERTICAL);body.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);body.setPadding(dp(20),dp(24),dp(20),dp(30));
        sc.addView(body);setContentView(sc);
        sc.setOnApplyWindowInsetsListener((v,insets)->{android.graphics.Insets b=insets.getInsets(WindowInsets.Type.systemBars());v.setPadding(b.left,b.top,b.right,b.bottom);return insets;});
        text("C.I.P Sales",30,BLUE);text("מקליט פגישות מכירה · ניסוי מקומי",17,BLUE);
        String active=RecorderService.activeVisit;
        if(visit==null){
            text("פתח פגישת הצעת מחיר ביומן השטח ולחץ על פתח מקליט. ניתן גם לבחור הקלטה שנשמרה במכשיר.",17,BLUE);
            if(active!=null)button("חזור להקלטה הפעילה",RED,()->{visit=active;mode="review";draw();});
            for(String id:RecordingFiles.visits(this))button("פגישה "+id.substring(Math.max(0,id.length()-8))+" · "+RecordingFiles.completed(this,id).length+" קטעים",BLUE,()->{visit=id;mode="review";draw();});
            return;
        }
        text("מזהה ביקור: "+visit.substring(Math.max(0,visit.length()-12)),14,BLUE);
        status=label(RecorderService.message,18,active==null?BLUE:RED);body.addView(status);
        boolean own=MeetingPolicy.same(visit,active);
        if(own){
            if(RecorderService.paused){
                text("המיקרופון אינו מקליט כעת. אם יש פרטים רגישים, השאר את ההקלטה מושהית.",16,BLUE);
                button("חדש הקלטה בהסכמה",BLUE,()->new AlertDialog.Builder(this).setTitle("חידוש הקלטה").setMessage("האם כל המשתתפים עדיין מסכימים להקלטה ואין סיסמאות או פרטים רגישים בשיחה?").setNegativeButton("ביטול",null).setPositiveButton("כן, המשך",(d,w)->send(RecorderService.RESUME,true)).show());
            }else button("השהה לפני פרטים רגישים",RED,()->send(RecorderService.PAUSE,false));
            button("סיים ושמור הקלטה",RED,()->send(RecorderService.STOP,false));
            text("אפשר לעבור לאפליקציות אחרות או לנעול את המסך. בדוק שההתראה של ההקלטה נשארת פעילה. ללא הפעלה חוזרת לאחר כיבוי או עצירה כפויה.",14,BLUE);
        }else if(active!=null){
            text("קיימת פגישה אחרת שמוקלטת כרגע. אין לפתוח הקלטה מקבילה.",17,RED);
            button("פתח את הפגישה הפעילה",RED,()->{visit=active;mode="review";draw();});
        }else if("start".equals(mode)){
            consent=new CheckBox(this);consent.setText("כל המשתתפים הסכימו להקלטה. אשהה בזמן מסירת סיסמאות או מידע רגיש.");consent.setTextSize(17);consent.setChecked(false);body.addView(consent);
            text("משך מרבי: 90 דקות להפעלה. הקלטה נשמרת במרחב הפרטי של האפליקציה, ללא גישה לרשת וללא גיבוי ענן.",15,BLUE);
            button("התחל הקלטה",RED,this::start);
        }else text("אין הקלטה פעילה בפגישה זו.",17,BLUE);
        int count=RecordingFiles.completed(this,visit).length, broken=RecordingFiles.unfinished(this,visit);
        text("קטעים שמורים: "+count+(broken>0?" · קטעים שלא הושלמו: "+broken:""),17,BLUE);
        if(active==null&&!exporting){
            if(count>0&&broken==0)button("שתף את כל הקטעים ל-C.I.P לתמלול",BLUE,this::shareForTranscription);
            if(count>0)button("ייצוא קטעים באישור",BLUE,this::chooseExport);
            if(count+broken>0)button("מחק הקלטות מהטאבלט",RED,this::confirmDelete);
        }
        text("שתף פעם אחת אל C.I.P המותקן. הקטעים יועברו מקומית; תמלול רק לאחר הסכמה נוספת. קטעים מקומיים מיועדים למחיקה אוטומטית אחרי הצלחה או בתום 24 שעות (אנדרואיד עשוי לדחות ניקוי ברקע).",14,BLUE);
        button("רשימת פגישות",BLUE,()->{visit=null;mode="review";draw();});
    }
    private void start(){
        if(consent==null||!consent.isChecked()){toast("נדרשת הסכמת כל המשתתפים");return;}
        if(!mic()||!notice()){
            List<String> missing=new ArrayList<>();
            if(!mic())missing.add(Manifest.permission.RECORD_AUDIO);
            if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)missing.add(Manifest.permission.POST_NOTIFICATIONS);
            if(missing.isEmpty()){toast("יש לאפשר התראות לאפליקציה בהגדרות אנדרואיד");return;}
            requestPermissions(missing.toArray(new String[0]),PERMISSIONS);return;
        }
        if(!MeetingPolicy.canStart(visit,RecorderService.activeVisit,true,mic(),notice())){toast("לא ניתן להתחיל הקלטה");return;}
        send(RecorderService.START,true);
    }
    @Override public void onRequestPermissionsResult(int request,String[] permissions,int[] result){
        super.onRequestPermissionsResult(request,permissions,result);
        if(request==PERMISSIONS){draw();toast("בדוק הרשאות וסמן הסכמה מחדש. ההקלטה עדיין לא התחילה.");}
    }
    private void send(String action,boolean consented){
        if(!MeetingPolicy.visit(visit))return;
        if(!RecorderService.START.equals(action)&&!MeetingPolicy.same(visit,RecorderService.activeVisit))return;
        Intent i=new Intent(this,RecorderService.class).setAction(action).putExtra(RecorderService.EXTRA_VISIT,visit).putExtra("consent",consented);
        try{if(RecorderService.START.equals(action)){startForegroundService(i);}else startService(i);}
        catch(RuntimeException ex){toast("אנדרואיד לא אפשר את הפעולה. בדוק הרשאות.");}
    }
    private void shareForTranscription(){
        final String id=visit;
        if(!MeetingPolicy.visit(id)||RecorderService.activeVisit!=null)return;
        new AlertDialog.Builder(this).setTitle("שיתוף לתמלול")
          .setMessage("בחר רק באפליקציית C.I.P המותקנת. לאחר תמלול כל הקטעים, הקלטת המקור תימחק. השיתוף אינו מפעיל תמלול ללא הסכמה נוספת ב-CRM.")
          .setNegativeButton("ביטול",null).setPositiveButton("שתף",(dialog,which)->{
            try{
                if(RecorderService.activeVisit!=null)return;
                String token=RecordingFiles.receipt(this,id);
                ArrayList<Uri> uris=new ArrayList<>();
                ArrayList<String> manifest=new ArrayList<>();
                ClipData clip=null;
                for(java.io.File f:RecordingFiles.completed(this,id)){
                    Uri uri=android.provider.DocumentsContract.buildDocumentUri("com.cip.sales.recorder.documents",id+"/"+f.getName());
                    uris.add(uri);manifest.add(f.getName().substring(8,11)+"."+f.length());
                    if(clip==null)clip=ClipData.newUri(getContentResolver(),"C.I.P Sales",uri);
                    else clip.addItem(new ClipData.Item(uri));
                }
                if(uris.isEmpty())throw new IllegalStateException("no clips");
                Intent send=new Intent(Intent.ACTION_SEND_MULTIPLE).setType("audio/mp4")
                    .putParcelableArrayListExtra(Intent.EXTRA_STREAM,uris)
                    .putExtra(Intent.EXTRA_TEXT,"CIP-SALES-RECEIPT:"+token+":"+String.join(",",manifest))
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                send.setClipData(clip);
                startActivity(Intent.createChooser(send,"בחר C.I.P"));
            }catch(Exception e){toast("לא ניתן לשתף. בדוק את הקטעים ובחר שוב.");}
          }).show();
    }
    private void chooseExport(){
        final String id=visit;
        if(id==null||RecorderService.activeVisit!=null)return;
        new AlertDialog.Builder(this).setTitle("ייצוא הקלטה").setMessage("הקובץ כולל קול של משתתפים. ייצוא רק להסכמה לכך ולמיקום מאובטח. אין כאן העלאה אוטומטית ל-AI.").setNegativeButton("ביטול",null)
          .setPositiveButton("בחר יעד",(d,w)->{
              if(RecorderService.activeVisit!=null)return;
              exportVisit=id;Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/zip").putExtra(Intent.EXTRA_TITLE,"CIP-Sales-"+id+".zip");
              try{startActivityForResult(i,EXPORT);}catch(ActivityNotFoundException e){exportVisit=null;toast("אין בורר קבצים זמין");}
          }).show();
    }
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(request!=EXPORT)return;
        final String id=exportVisit;exportVisit=null;
        if(result!=RESULT_OK||data==null||data.getData()==null||!MeetingPolicy.visit(id)||RecorderService.activeVisit!=null)return;
        Uri dest=data.getData();exporting=true;draw();
        new Thread(()->{
            boolean ok=false;
            try(OutputStream out=getContentResolver().openOutputStream(dest,"w")){
                if(out==null)throw new java.io.IOException("no stream");
                RecordingFiles.zip(this,id,out);ok=true;
            }catch(Exception ignored){}
            final boolean success=ok;
            runOnUiThread(()->{exporting=false;if(!isFinishing()){toast(success?"הייצוא הושלם":"הייצוא נכשל. ייתכן שקיים קובץ חלקי ביעד.");draw();}});
        },"cip-sales-export").start();
    }
    private void confirmDelete(){
        final String id=visit;if(id==null||RecorderService.activeVisit!=null||exporting)return;
        new AlertDialog.Builder(this).setTitle("מחיקת הקלטות").setMessage("למחוק את כל קטעי הפגישה מהמכשיר? לא ניתן לשחזר. עותקים שייצאת אינם נמחקים.").setNegativeButton("ביטול",null).setPositiveButton("מחק",(d,w)->{
            if(RecorderService.activeVisit==null&&!exporting){toast(RecordingFiles.deleteVisit(this,id)?"נמחק":"לא כל הקבצים נמחקו");draw();}
        }).show();
    }
    private void toast(String t){Toast.makeText(this,t,Toast.LENGTH_LONG).show();}
}
