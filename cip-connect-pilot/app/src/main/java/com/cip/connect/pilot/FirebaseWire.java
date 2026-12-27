package com.cip.connect.pilot;

import org.json.JSONObject;
import org.json.JSONArray;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.URL;
import java.net.URLEncoder;
import javax.net.ssl.HttpsURLConnection;
import java.nio.charset.StandardCharsets;

/** Firebase REST over fixed HTTPS Google endpoints. No API secrets, passwords or chat content are logged. */
final class FirebaseWire {
    static final String PROJECT_ID="cip-connect-835d6";
    static final String DEVICE_UID="rSNM6gC7LGgNUU3hHjcT3XFVYvm2";
    static boolean valid(String project,String apiKey){
        return PROJECT_ID.equals(project)
            &&apiKey!=null&&apiKey.matches("[A-Za-z0-9_-]{30,80}");
    }
    static final class Failure extends Exception {
        final int status;
        Failure(int status){super("Firebase request failed");this.status=status;}
    }
    static final class Session {
        final String idToken,refreshToken;
        Session(String id,String refresh){idToken=id;refreshToken=refresh;}
    }
    static Session signIn(String project,String key,String email,String password) throws Exception {
        if(!valid(project,key))throw new IllegalArgumentException("invalid Firebase project configuration");
        JSONObject result=post("https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key="+key,
            "application/json",new JSONObject().put("email",email).put("password",password).put("returnSecureToken",true).toString(),null);
        if(!DEVICE_UID.equals(result.optString("localId")))throw new Failure(403);
        return session(project,result.getString("idToken"),result.getString("refreshToken"));
    }
    static Session refresh(String project,String key,String token) throws Exception {
        if(!valid(project,key))throw new IllegalArgumentException("invalid configuration");
        JSONObject result=post("https://securetoken.googleapis.com/v1/token?key="+key,"application/x-www-form-urlencoded",
            "grant_type=refresh_token&refresh_token="+URLEncoder.encode(token,"UTF-8"),null);
        if(!DEVICE_UID.equals(result.optString("user_id")))throw new Failure(403);
        return session(project,result.getString("id_token"),result.getString("refresh_token"));
    }
    // The response arrives over authenticated HTTPS; Firestore verifies the token.
    // Check project and UID before storing it or attempting any write.
    private static Session session(String project,String id,String refresh) throws Exception{
        String[] parts=id.split("\\.");
        if(parts.length!=3||refresh.isEmpty())throw new Failure(403);
        JSONObject jwt=new JSONObject(new String(android.util.Base64.decode(parts[1],android.util.Base64.URL_SAFE|android.util.Base64.NO_WRAP),StandardCharsets.UTF_8));
        if(!project.equals(jwt.optString("aud"))||!DEVICE_UID.equals(jwt.optString("sub"))||!("https://securetoken.google.com/"+project).equals(jwt.optString("iss")))throw new Failure(403);
        return new Session(id,refresh);
    }
    static void upload(String project,String idToken,JSONObject summary) throws Exception{
        String root="projects/"+project+"/databases/(default)/documents";
        JSONObject doc=new JSONObject().put("name",root+"/connectAggregate/latest").put("fields",fields(summary));
        JSONObject write=new JSONObject().put("update",doc).put("updateTransforms",new JSONArray()
            .put(new JSONObject().put("fieldPath","updatedAt").put("setToServerValue","REQUEST_TIME")));
        post("https://firestore.googleapis.com/v1/"+root+":commit","application/json",
            new JSONObject().put("writes",new JSONArray().put(write)).toString(),idToken);
    }
    private static JSONObject fields(JSONObject source) throws Exception{
        JSONObject result=new JSONObject();
        java.util.Iterator<String> keys=source.keys();
        while(keys.hasNext()){String key=keys.next();result.put(key,encode(source.get(key)));}
        return result;
    }
    private static JSONObject encode(Object value) throws Exception{
        JSONObject out=new JSONObject();
        if(value==JSONObject.NULL)return out.put("nullValue",JSONObject.NULL);
        if(value instanceof Boolean)return out.put("booleanValue",value);
        if(value instanceof Integer||value instanceof Long)return out.put("integerValue",value.toString());
        if(value instanceof JSONObject)return out.put("mapValue",new JSONObject().put("fields",fields((JSONObject)value)));
        throw new IllegalArgumentException("unexpected field");
    }
    private static JSONObject post(String url,String type,String body,String token) throws Exception{
        HttpsURLConnection conn=(HttpsURLConnection)new URL(url).openConnection();
        try{
            conn.setInstanceFollowRedirects(false);conn.setConnectTimeout(10000);conn.setReadTimeout(10000);
            conn.setRequestMethod("POST");conn.setRequestProperty("Content-Type",type);
            if(token!=null)conn.setRequestProperty("Authorization","Bearer "+token);
            conn.setDoOutput(true);byte[] bytes=body.getBytes(StandardCharsets.UTF_8);conn.setFixedLengthStreamingMode(bytes.length);
            try(java.io.OutputStream out=conn.getOutputStream()){out.write(bytes);}
            int status=conn.getResponseCode();if(status!=200)throw new Failure(status);
            ByteArrayOutputStream buffer=new ByteArrayOutputStream();
            try(InputStream in=conn.getInputStream()){byte[] chunk=new byte[4096];int n;while((n=in.read(chunk))!=-1){if(buffer.size()+n>65536)throw new IllegalStateException("large response");buffer.write(chunk,0,n);}}
            return new JSONObject(buffer.toString("UTF-8"));
        }finally{conn.disconnect();}
    }
}
