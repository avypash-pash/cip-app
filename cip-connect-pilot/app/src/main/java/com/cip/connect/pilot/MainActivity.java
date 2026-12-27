package com.cip.connect.pilot;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.NotificationManager;
import android.content.ComponentName;
import android.content.Intent;
import android.os.Bundle;
import android.provider.Settings;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.LinearLayout;
import org.json.JSONArray;
import org.json.JSONObject;

/** Local HTML UI. The bridge is never exposed to network pages. */
public final class MainActivity extends Activity {
    private PilotStore store;
    private WebView web;
    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        store=PilotStore.get(this);
        CloudSync.schedule(this);
        LinearLayout root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);
        root.setOnApplyWindowInsetsListener((v,insets)->{
            android.graphics.Insets x=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());
            v.setPadding(x.left,x.top,x.right,x.bottom);return insets;
        });
        web=new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setBlockNetworkLoads(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.getSettings().setDomStorageEnabled(false);
        web.getSettings().setAllowFileAccessFromFileURLs(false);
        web.getSettings().setAllowUniversalAccessFromFileURLs(false);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req){return true;}
            @Override public boolean shouldOverrideUrlLoading(WebView v,String url){return true;}
        });
        web.addJavascriptInterface(new LocalBridge(),"CIPNative");
        root.addView(web,new LinearLayout.LayoutParams(-1,-1));setContentView(root);
        web.loadUrl("file:///android_asset/index.html");
    }
    // A null result means the OS check failed, not that the user denied access.
    private Boolean access(){
        try {
            NotificationManager nm=getSystemService(NotificationManager.class);
            return nm==null?null:nm.isNotificationListenerAccessGranted(new ComponentName(this,WhatsAppListener.class));
        } catch(RuntimeException e){return null;}
    }
    private boolean canEnable(){
        if(!Boolean.TRUE.equals(access())||!store.connected())return false;
        try {store.checkStorage();return true;} catch(RuntimeException e){
            new AlertDialog.Builder(this).setMessage("האחסון המקומי אינו זמין. המעקב לא הופעל. אין צורך למחוק נתונים או לשנות הרשאות.").setPositiveButton("סגור",null).show();
            return false;
        }
    }
    private final class LocalBridge {
        @JavascriptInterface public String snapshot(){
            JSONObject result=new JSONObject();
            try {
                result.put("mode","native");
                Boolean granted=access();
                result.put("access",granted==null?JSONObject.NULL:granted);
                result.put("listenerConnected",store.connected());
                result.put("enabled",store.enabled());
                result.put("cloud",CloudSync.state(MainActivity.this));result.put("cloudLast",CloudSync.last(MainActivity.this));
                // A database failure must never overwrite permission/connection state.
                try {
                    JSONArray rows=new JSONArray();
                    for(PilotStore.Row row:store.rows()){
                        if(rows.length()>=100)break;
                        JSONObject data=new JSONObject();
                        data.put("name",row.name);data.put("body",row.body);data.put("time",row.time);
                        data.put("outgoing",row.outgoing);data.put("active",row.active);
                        data.put("category",PilotLogic.category(row.body));rows.put(data);
                    }
                    JSONObject stats=new JSONObject();
                    stats.put("incoming",store.events(false));stats.put("outgoing",store.events(true));
                    for(String k:PilotStore.DIAGNOSTICS)stats.put(k,store.countOf(k));
                    result.put("rows",rows);result.put("stats",stats);result.put("storageReady",true);
                } catch(Exception e){
                    // Generic diagnostic only; never disclose exception payload or message content.
                    result.put("rows",new JSONArray());result.put("stats",new JSONObject());result.put("storageReady",false);
                }
                return result.toString();
            } catch(Exception e){return "{\"mode\":\"native\",\"access\":null,\"listenerConnected\":null,\"storageReady\":null,\"enabled\":null,\"rows\":[],\"stats\":{}}";}
        }
        @JavascriptInterface public void command(String action){
            if(action==null)return;
            runOnUiThread(()->{
                if(isFinishing()||isDestroyed())return;
                switch(action){
                    case "permission":
                        new AlertDialog.Builder(MainActivity.this).setTitle("גישה להתראות")
                        .setMessage("אנדרואיד מעניק גישה כללית להתראות. C.I.P Connect מסנן לפי מקור לפני קריאת תוכן, אינו שולח הודעות. סנכרון מספרים בלבד מחייב אישור נפרד. לאחר מתן ההרשאה חזור לכאן והפעל את הניסיון.")
                        .setNegativeButton("ביטול",null).setPositiveButton("להגדרות",(d,w)->{
                            try{startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS));}
                            catch(RuntimeException e){new AlertDialog.Builder(MainActivity.this).setMessage("הגדרות גישה להתראות אינן זמינות במכשיר.").setPositiveButton("סגור",null).show();}
                        }).show();break;
                    case "enable":
                        if(store.enabled()||!canEnable())return;
                        new AlertDialog.Builder(MainActivity.this).setTitle("הפעלת מעקב מקומי")
                        .setMessage("יישמרו במכשיר שם, קטעי הודעות וזמן של התראות המזוהות כפרטיות. הטקסט והשמות אינם מועברים לענן. אפשר להשהות או למחוק בכל עת. להתחיל?")
                        .setNegativeButton("ביטול",null).setPositiveButton("הפעל",(d,w)->{if(canEnable()){store.enable();CloudSync.now(MainActivity.this); }}).show();break;
                    case "pause":
                        store.pause();CloudSync.now(MainActivity.this);break;
                    case "clear":
                        new AlertDialog.Builder(MainActivity.this).setTitle("מחיקת נתוני ניסיון")
                        .setMessage("המידע שנקלט באפליקציית הניסיון יימחק והמעקב יושהה. לא יימחק דבר מוואטסאפ.")
                        .setNegativeButton("ביטול",null).setPositiveButton("מחק",(d,w)->{
                            try {store.clearAll();CloudSync.now(MainActivity.this); } catch(RuntimeException e){new AlertDialog.Builder(MainActivity.this).setMessage("לא הצלחנו להשלים את המחיקה. המעקב הושהה.").setPositiveButton("סגור",null).show();}
                        }).show();break;
                    case "cloudConfigure": cloudDialog();break;
                    case "cloudNow": CloudSync.now(MainActivity.this);break;
                    case "cloudStop":
                        new AlertDialog.Builder(MainActivity.this).setTitle("ניתוק סנכרון ענן")
                          .setMessage("יפסיק סנכרון חדש. התקציר האחרון בענן יוצג עד שיפוג (45 דקות). מידע מקומי לא יימחק.")
                          .setNegativeButton("ביטול",null).setPositiveButton("נתק",(d,w)->CloudSync.stop(MainActivity.this)).show();break;
                    default: break;
                }
            });
        }
    }
    private void cloudDialog(){
        LinearLayout form=new LinearLayout(this);form.setOrientation(LinearLayout.VERTICAL);
        int pad=(int)(20*getResources().getDisplayMetrics().density);form.setPadding(pad,0,pad,0);
        android.widget.EditText url=new android.widget.EditText(this);url.setSingleLine(true);
        url.setHint("https://…/upload");url.setInputType(android.text.InputType.TYPE_CLASS_TEXT|android.text.InputType.TYPE_TEXT_VARIATION_URI);
        url.setText(CloudSync.endpoint(this));form.addView(url);
        android.widget.EditText token=new android.widget.EditText(this);token.setSingleLine(true);
        token.setHint("מפתח כתיבה ייעודי");token.setInputType(android.text.InputType.TYPE_CLASS_TEXT|android.text.InputType.TYPE_TEXT_VARIATION_PASSWORD);form.addView(token);
        AlertDialog dialog=new AlertDialog.Builder(this).setTitle("חיבור לענן — תקציר מספרי בלבד")
            .setMessage("סנכרון אוטומטי בערך כל 15 דקות כאשר Android מאפשר. לא יישלחו שמות, טקסט, מספרי טלפון או מזהי שיחות. הזן רק את השרת הפרטי שאישרת ואת מפתח הכתיבה שלו.")
            .setView(form).setNegativeButton("ביטול",null).setPositiveButton("אשר והפעל",null).create();
        dialog.setOnShowListener(d->dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v->{
            String e=url.getText().toString().trim(),t=token.getText().toString().trim();
            if(!CloudSync.valid(e,t)){token.setError("נדרשת כתובת HTTPS עם /upload ומפתח 64 תווי hex");return;}
            try{CloudSync.configure(this,e,t);token.setText("");dialog.dismiss();}
            catch(Exception ex){token.setError("לא ניתן לשמור חיבור מאובטח");}
        }));dialog.show();
    }
    @Override protected void onDestroy(){
        if(web!=null){web.removeJavascriptInterface("CIPNative");web.stopLoading();web.destroy();web=null;}
        super.onDestroy();
    }
}
