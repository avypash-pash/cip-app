# C.I.P Sales — pilot 0.2
**Not deployed.** No merge, cloud activation, or production APK release without CEO and security review.

## Flow
1. Select customer and sales quote meeting; the existing CRM shows open quotes. Open the recorder and confirm participant consent. The Android service records with a persistent stop/pause notification.
2. Explicit checkout requests stop for the matching visit and opens the CRM checkout form. The Android recorder does not start from a link. If the browser blocks a launch, stop via the notification.
3. Return to CRM, select the completed matching clips from the Android document picker (C.I.P Sales). This deliberate selection is still required: the app has no Internet and no CRM credentials. The picker is read-only, uses Android's system URI grants, and rejects active/incomplete recordings.
4. After specific consent to cloud processing, press transcribe/analyze. The callable sends the audio only to the configured Gemini endpoint; the app itself has no Internet permission. Each clip is processed sequentially. The transcript is processed through the existing configured text AI. Results and task title are a draft; selecting task creation and its due date in OneClick is mandatory.
5. Explicit sales outcome is saved only in the normal approved visit report. Board reader exposes daily Israel-time counts and links to approved follow-up tasks, not raw notes/audio. The actual boardroom's 20:00 consumer still needs integration/readback after approved deployment.

## Before enabling
- Review and approve provider terms, data handling, retention and cost for customer audio; don't use an account/tier unsuitable for confidential material. Obtain participants' recording and cloud-processing consent. Never record access codes or private credentials.
- New callable is disabled by default. Only after review, set `CIP_SALES_AUDIO_ENABLED=true` in Functions runtime config and deploy with existing owner/MFA protection and existing Gemini secret. Do not put keys in Android/browser/repository. No new document writes in transcription.
- Verify actual Gemini model availability and M4A transcription with a non-customer Hebrew test recording; tests use a mock and do not demonstrate provider availability or accuracy.
- Test on the actual Samsung tablet with the screen locked for at least 15 minutes, including segment rotation, notification, pause/resume, interruption, and explicit checkout. Test picker and multiple files, wrong visit rejection, force-stop, permissions disabled, no network, canceled upload and invalid model response. Confirm no audio after exit. Check battery usage.
- Build test APK from branch-only CI; no distribution or production signing. No generated HTML changed.
- Review security and regressions with Claude. Verify boardroom 20:00 display and readback before declaring complete.
