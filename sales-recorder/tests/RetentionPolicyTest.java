package com.cip.sales.recorder;
public final class RetentionPolicyTest {
    public static void main(String[] args){
        long t=1000000;
        if(RetentionPolicy.expired(t,t+RetentionPolicy.TTL-1))throw new AssertionError("early deletion");
        if(!RetentionPolicy.expired(t,t+RetentionPolicy.TTL))throw new AssertionError("expired");
        if(!RetentionPolicy.expired(0,t)||!RetentionPolicy.expired(t+1,t))throw new AssertionError("invalid timestamps");
        System.out.println("Retention boundary and invalid timestamp tests passed");
    }
}
