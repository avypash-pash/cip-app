package com.cip.sales.recorder;
final class RetentionPolicy {
    static final long TTL=24L*60*60*1000;
    static boolean expired(long created,long now){
        return created<=0 || created>now || now-created>=TTL;
    }
}
