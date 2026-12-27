# תקציר ענן 0.4.0
החיבור דורש הסכמה נפרדת במכשיר ושרת HTTPS עצמאי; טרם פרוס או הופעל.
POST /upload עם Bearer write token: {version:1,observedAt:epochMillis,status:{access,listener,storage,enabled},counts:{incoming,outgoing,unknownChats,outgoingChats,received,groups,uncertain,allowed,errors}}. כאשר אחד ממצבי המערכת אינו true, counts=null. כל שדה נוסף נדחה. אין שמות, תוכן, טלפונים, מזהים או hashes. GET /snapshot דורש מפתח קריאה שונה ומקור דפדפן מאושר. פלט whatsappSummary פג לאחר 45 דקות. לא מסיקים "לא ענית" מהתראה.
