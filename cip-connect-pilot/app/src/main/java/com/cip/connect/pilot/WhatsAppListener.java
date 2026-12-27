package com.cip.connect.pilot;

import android.app.Notification;
import android.app.Person;
import android.os.Bundle;
import android.os.Parcelable;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class WhatsAppListener extends NotificationListenerService {
    @Override public void onListenerConnected(){super.onListenerConnected();PilotStore.get(this).connected(true);}
    @Override public void onListenerDisconnected(){PilotStore.get(this).connected(false);super.onListenerDisconnected();}
    @Override public void onDestroy(){PilotStore.get(this).connected(false);super.onDestroy();}
    @Override public void onNotificationPosted(StatusBarNotification sbn){
        // Filter by source BEFORE reading any notification extras. No other apps are recorded.
        if(sbn==null||!PilotLogic.BUSINESS_PACKAGE.equals(sbn.getPackageName()))return;
        PilotStore store=PilotStore.get(this);if(!store.enabled())return;
        store.count("received");
        try {
            Notification n=sbn.getNotification();if(n==null||n.extras==null){reject(store,"noExtras");return;}
            Bundle extras=n.extras;
            boolean known=extras.containsKey(Notification.EXTRA_IS_GROUP_CONVERSATION);
            boolean group=extras.getBoolean(Notification.EXTRA_IS_GROUP_CONVERSATION,false);
            boolean summary=(n.flags&Notification.FLAG_GROUP_SUMMARY)!=0;
            if(known&&group){store.count("groups");return;}
            if(summary){reject(store,"summary");return;}
            if(!known){reject(store,"noGroupFlag");return;}
            Parcelable[] raw=extras.getParcelableArray(Notification.EXTRA_MESSAGES);
            if(raw==null||raw.length==0){reject(store,"noMessages");return;}
            List<Notification.MessagingStyle.Message> messages=Notification.MessagingStyle.Message.getMessagesFromBundleArray(raw);
            Person me=extras.getParcelable(Notification.EXTRA_MESSAGING_PERSON);
            if(me==null){reject(store,"noSelf");return;}
            Map<String,String> remotes=new LinkedHashMap<>();
            List<Item> items=new ArrayList<>();
            long now=System.currentTimeMillis();
            for(Notification.MessagingStyle.Message msg:messages){
                Person sender=msg.getSenderPerson();
                boolean self=sender==null||sameExplicitPerson(sender,me);
                if(!self){
                    String name=PilotLogic.shortText(sender.getName(),80);
                    if(name.isEmpty()){reject(store,"ambiguousSender");return;}
                    String identity=personId(sender);
                    if(identity.isEmpty())identity="name:"+name;
                    remotes.put(identity,name);
                }
                if(PilotLogic.validTime(msg.getTimestamp(),store.start(),now)){
                    String body=PilotLogic.shortText(msg.getText(),320);
                    if(!body.isEmpty())items.add(new Item(body,msg.getTimestamp(),self));
                }
            }
            if(PilotLogic.verdict(sbn.getPackageName(),summary,known,group,!messages.isEmpty(),remotes.size())!=PilotLogic.Verdict.ACCEPT){
                reject(store,"ambiguousSender");return;
            }
            if(items.isEmpty()){store.count("noFreshText");return;}
            Map.Entry<String,String> remote=remotes.entrySet().iterator().next();
            String shortcut=n.getShortcutId();
            String identity=(shortcut!=null&&!shortcut.isEmpty()?"shortcut:"+shortcut:"notification:"+sbn.getKey())+"|"+remote.getKey();
            for(Item item:items)store.save(identity,sbn.getKey(),remote.getValue(),item.body,item.timestamp,item.self);
            store.count("allowed");
        } catch(RuntimeException e) {
            // Only a numeric failure counter; never log private message or exception payload.
            store.count("errors");
        }
    }
    @Override public void onNotificationRemoved(StatusBarNotification sbn){
        if(sbn==null||!PilotLogic.BUSINESS_PACKAGE.equals(sbn.getPackageName()))return;
        PilotStore store=PilotStore.get(this);
        try {store.removed(sbn.getKey());} catch(RuntimeException e){store.count("errors");}
    }
    private static void reject(PilotStore store,String reason){store.count("uncertain");store.count(reason);}
    private static String personId(Person p){
        if(p==null)return "";
        if(p.getKey()!=null&&!p.getKey().isEmpty())return "key:"+p.getKey();
        if(p.getUri()!=null&&!p.getUri().isEmpty())return "uri:"+p.getUri();
        return "";
    }
    private static boolean sameExplicitPerson(Person a,Person b){
        String x=personId(a),y=personId(b);return !x.isEmpty()&&x.equals(y);
    }
    private static final class Item{
        final String body;final long timestamp;final boolean self;
        Item(String b,long t,boolean s){body=b;timestamp=t;self=s;}
    }
}
