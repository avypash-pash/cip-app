package com.cip.sales.recorder;
public final class MeetingPolicyTest {
    static void check(boolean b){if(!b)throw new AssertionError();}
    public static void main(String[] args){
        String id="cip-field-visit-abc_123";
        check(MeetingPolicy.visit(id)); check(!MeetingPolicy.visit(null));check(!MeetingPolicy.visit("../secret"));check(!MeetingPolicy.visit("cip-field-visit-x/../../secret"));
        check(MeetingPolicy.mode("start"));check(MeetingPolicy.mode("stop"));check(!MeetingPolicy.mode("auto"));
        check(MeetingPolicy.canStart(id,null,true,true,true));check(!MeetingPolicy.canStart(id,null,false,true,true));
        check(!MeetingPolicy.canStart(id,null,true,false,true));check(!MeetingPolicy.canStart(id,null,true,true,false));check(!MeetingPolicy.canStart(id,id,true,true,true));
        check(MeetingPolicy.same(id,id)); check(!MeetingPolicy.same(id,"cip-field-visit-other"));
        check(MeetingPolicy.remaining(10,10)==MeetingPolicy.MAX_MS);check(MeetingPolicy.remaining(10,10+MeetingPolicy.MAX_MS)==0);check(MeetingPolicy.remaining(10,9)==0);
        System.out.println("MeetingPolicy: 16 checks passed");
    }
}
