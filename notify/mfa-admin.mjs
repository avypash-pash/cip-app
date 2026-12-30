// ניהול אימות דו־שלבי לחשבון הבעלים: status | enable | reset | verify-email | revoke (ניתוק כל המכשירים).
// reset הוא רשת הביטחון במקרה שהטלפון אבד: מוחק את גורם האימות, והכניסה חוזרת לסיסמה בלבד.
// אין סודות בקוד. לא מדפיסים אימייל או מזהים ללוג.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const action = process.argv[2] || process.env.ACTION || 'status';
const uid = process.env.OWNER_UID;
if (!uid) { console.error('חסר OWNER_UID'); process.exit(1); }
const admin = require('firebase-admin');
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const auth = admin.auth();
const state = async () => {
  const u = await auth.getUser(uid);
  return { emailVerified: u.emailVerified, mfaFactors: (u.multiFactor?.enrolledFactors || []).length };
};
try {
  if (action === 'enable') {
    await auth.projectConfigManager().updateProjectConfig({ multiFactorConfig: { state: 'ENABLED', providerConfigs: [{ state: 'ENABLED', totpProviderConfig: { adjacentIntervals: 1 } }] } });
    console.log('TOTP הופעל ברמת הפרויקט');
  } else if (action === 'reset') {
    await auth.updateUser(uid, { multiFactor: { enrolledFactors: null } });
    await auth.revokeRefreshTokens(uid);
    console.log('האימות הדו־שלבי אופס. הכניסה חזרה לסיסמה בלבד');
  } else if (action === 'revoke') {
    await auth.revokeRefreshTokens(uid);
    console.log('כל ההתחברויות בוטלו. בכל מכשיר תידרש כניסה מחדש');
  } else if (action === 'verify-email') {
    await auth.updateUser(uid, { emailVerified: true });
    console.log('האימייל סומן כמאומת');
  }
  console.log('מצב:', JSON.stringify(await state()));
  const c = await auth.projectConfigManager().getProjectConfig();
  console.log('הגדרת MFA בפרויקט:', c.multiFactorConfig?.state || 'לא מוגדר');
} catch (e) { console.error('נכשל:', e.code || e.message); process.exit(1); }
