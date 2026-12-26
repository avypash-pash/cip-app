package com.cip.connect.pilot;

public final class PilotLogicTest {
    private static int n;
    private static void check(boolean b,String msg){if(!b)throw new AssertionError(msg);n++;}
    public static void main(String[] args){
        using(PilotLogic.BUSINESS_PACKAGE,false,true,false,true,1,PilotLogic.Verdict.ACCEPT);
        using("com.whatsapp",false,true,false,true,1,PilotLogic.Verdict.NOT_BUSINESS);
        using("com.example.bank",false,true,false,true,1,PilotLogic.Verdict.NOT_BUSINESS);
        using(PilotLogic.BUSINESS_PACKAGE,false,true,true,true,1,PilotLogic.Verdict.GROUP);
        using(PilotLogic.BUSINESS_PACKAGE,true,true,false,true,1,PilotLogic.Verdict.UNCERTAIN);
        using(PilotLogic.BUSINESS_PACKAGE,false,false,false,true,1,PilotLogic.Verdict.UNCERTAIN);
        using(PilotLogic.BUSINESS_PACKAGE,false,true,false,false,1,PilotLogic.Verdict.UNCERTAIN);
        using(PilotLogic.BUSINESS_PACKAGE,false,true,false,true,0,PilotLogic.Verdict.UNCERTAIN);
        using(PilotLogic.BUSINESS_PACKAGE,false,true,false,true,2,PilotLogic.Verdict.UNCERTAIN);
        long now=1_800_000_000_000L,start=now-10_000;
        check(PilotLogic.validTime(now-100,start,now),"current message");
        check(!PilotLogic.validTime(start-1,start,now),"pre-consent history rejected");
        check(!PilotLogic.validTime(0,start,now),"invalid timestamp rejected");
        check(!PilotLogic.validTime(now-8*24*3600_000L,0,now),"expired history rejected");
        check(!PilotLogic.validTime(now+120_000,start,now),"future timestamp rejected");
        check(PilotLogic.category("צריך הצעת מחיר ל 4 מצלמות").contains("מחיר"),"quote");
        check(PilotLogic.category("מצלמה לא עובדת").contains("תקלה"),"service");
        check(PilotLogic.category("שלח חשבונית").contains("תשלום"),"financial document");
        check(PilotLogic.status(false,false).contains("מענה לא ידוע"),"dismiss not reply");
        check(PilotLogic.status(true,false).contains("נצפה"),"outgoing evidence");
        check(PilotLogic.shortText("123456",3).equals("123"),"truncate");
        System.out.println("Passed "+n+" assertions");
    }
    private static void using(String p,boolean s,boolean k,boolean g,boolean m,int r,PilotLogic.Verdict v){
        check(PilotLogic.verdict(p,s,k,g,m,r)==v,"verdict "+v);
    }
}
