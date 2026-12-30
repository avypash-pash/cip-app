#!/usr/bin/env bash
# בדיקות אבטחה אוטומטיות: סודות בקוד, שאריות בדיקה בקבצים החיים, כללי Firestore, וטסטים
set -u
fail=0
bad(){ echo "FAIL: $1"; fail=1; }
ok(){ echo "OK:   $1"; }

# 1. סודות בקוד (לא כולל מפתח Firebase לווב, שהוא ציבורי מעצם תכנונו)
pat='-----BEGIN [A-Z ]*PRIVATE KEY-----|"type": *"service_account"|ghp_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|sk-ant-[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{10,}'
if git grep -I -n -E "$pat" -- . ':!scripts/security-check.sh' ':!.github/workflows/security-checks.yml' >/tmp/sec1.txt 2>/dev/null && [ -s /tmp/sec1.txt ]; then bad "נמצאו דפוסי סודות (מיקום בלבד, בלי ערכים)"; cut -d: -f1,2 /tmp/sec1.txt | head; else ok "אין דפוסי סודות בקוד"; fi

# 2. שאריות בדיקה בקבצים החיים
for w in __wbSets __portalSim __gis fakefb; do
  if grep -l "$w" index.html q.html c.html >/dev/null 2>&1; then bad "נמצא סימן בדיקה '$w' בקבצים החיים"; else ok "אין '$w' בקבצים החיים"; fi
done

# 3. כללי Firestore: אסור גישה פתוחה לכולם
if [ -f source/firestore.rules ]; then
  # מותר רק "get" ציבורי (קישורי הצעה/פורטל עם טוקן אקראי). אסור רשימה, כתיבה או קריאה כללית
  if grep -E "allow[^;]*(read|list|write|create|update|delete)[^;]*:[[:space:]]*if[[:space:]]+true" source/firestore.rules >/dev/null; then bad "בכללי Firestore יש גישה פתוחה לרשימה/כתיבה"; else ok "אין גישה פתוחה לרשימה או כתיבה בכללי Firestore"; fi
  if grep -q "owners/{uid}" source/firestore.rules && grep -q "request.auth.uid == uid" source/firestore.rules; then ok "כללי הבעלים קיימים"; else bad "כללי הבעלים חסרים או שונו"; fi
fi

# 4. טסטים של השרת והתראות
if command -v node >/dev/null; then
  if node --test functions/*.test.js notify/*.test.mjs >/tmp/sec4.txt 2>&1; then ok "טסטים עברו ($(grep -E '^# pass' /tmp/sec4.txt | tr -dc '0-9') עברו)"; else bad "טסטים נכשלו"; tail -20 /tmp/sec4.txt; fi
fi

# 5. סינטקס של הסקריפט הראשי
if command -v python3 >/dev/null && command -v node >/dev/null; then
  python3 - <<'PY' && node --check /tmp/main_check.js && ok "סינטקס הסקריפט הראשי תקין" || bad "סינטקס הסקריפט הראשי שגוי"
import re
s=open('index.html',encoding='utf-8').read()
m=re.findall(r'<script[^>]*text/plain[^>]*>(.*?)</script>',s,re.S)
open('/tmp/main_check.js','w',encoding='utf-8').write(m[0] if m else 'syntax error here')
PY
fi
exit $fail
