# Review: case 6, The Borrowed Face

Nothing here is in the game until you run the command at the end. Check each new line and answer against the rule text and its source. This is not a legal opinion.

**This case cannot be approved yet: its rule carries a re-check notice.**

## Plain lines for every rule this case offers

### RBI: video KYC must be run by the lender's own trained staff, with liveness checks (this case’s rule)

- **New plain line:** Video KYC needs the firm’s own trained officials, face liveness and spoof checks, varied questions, and a concurrent audit before accounts go live.
- **Fuller summary now in the rule book:**

> A regulated entity may open accounts by video-based customer identification (V-CIP) only if the call is operated by its own officials specially trained for it, the application has face liveness and spoof detection, questions are varied so the call is real-time and not pre-recorded, and accounts go live only after a concurrent audit. AI may be used to make V-CIP robust, but the entity keeps the responsibility.

- Source: https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=11566
- V-CIP rules in force since 2020; text as updated on 14 Aug 2025; checked 2026-11-28
- **Re-check notice:** Citation under re-check: RBI now publishes separate KYC Directions for small finance banks, dated 2025, and we have not yet read their text. The 14 Aug 2025 amendment, the same date as the wording summarised here, is on RBI's list of withdrawn circulars. Treat this citation and paragraph number as unconfirmed.

### RBI: NBFC lending apps need consent, only needed data, and no access to contacts or files

- **New plain line:** NBFC lending apps may collect only needed data, with prior explicit consent and an audit trail. No access to contacts, files, call logs or telephony.
- **Fuller summary now in the rule book:**

> A non-bank lender (NBFC) must ensure that data collected by its lending app, or its lending service provider's app, is need-based, with the borrower's prior and explicit consent and an audit trail. These apps must not access phone resources such as files and media, contact lists, call logs or telephony. One-time access to the camera, microphone, location or another facility needed only for onboarding or KYC is allowed with explicit consent. Borrowers can give or deny consent for specific data, withdraw it and, if required, have data deleted. Sharing with third parties needs explicit consent unless the law requires the sharing.

- Source: https://www.rbi.org.in/scripts/NotificationUser.aspx?Id=12957&Mode=0
- In force since 28 Nov 2025; replaced the Digital Lending Directions, 2025, now on RBI's withdrawn list; checked 2026-11-29

### CERT-In: report a data leak within 6 hours of noticing it

- **New plain line:** Covered organisations must report listed cyber incidents, like data leaks, to CERT-In within 6 hours of noticing, and keep 180 days’ logs in India.
- **Fuller summary now in the rule book:**

> Service providers, intermediaries, data centres and body corporates must report the cyber incidents listed in Annexure I, which include data breaches and data leaks, to CERT-In within 6 hours of noticing them, and keep logs securely for a rolling 180 days within India.

- Source: https://www.cert-in.org.in/PDF/CERT-In_Directions_70B_28.04.2022.pdf
- In force since June 2022; checked 2026-11-28

### DPDP: consent is limited to the purpose stated in the notice

- **New plain line:** From 13 May 2027, notice states data and purpose; consent covers only data needed. New uses need fresh notice and consent or other lawful basis.
- **Fuller summary now in the rule book:**

> A data fiduciary must give a notice saying what personal data it processes and why, and rely on consent that is limited to the data needed for that specified purpose. Using data for a new purpose, such as training a model, needs a fresh notice and consent or another lawful basis. Under the DPDP Rules, 2025 these duties apply from 13 May 2027.

- Source: https://www.meity.gov.in/static/uploads/2024/06/2bf1f0e9f04e6fb4f8fef35e82c42aa5.pdf
- Applies from 13 May 2027 (DPDP Rules, 2025); checked 2026-11-28

## Linking

Parts (the quoted words must say what the label says):

- **Who must run the video call** stands for “operated by its own officials specially trained for it”
- **Checks that the face is live and not faked** stands for “face liveness and spoof detection”
- **When the account may go live** stands for “accounts go live only after a concurrent audit”

### Card: Exhibit B: partner contract

> Suraagly Verify supplies the video KYC platform and the call agents. Agents are Suraagly employees working from Suraagly's centre.

- Accepted answer: **Who must run the video call**
- Reason shown: The call agents are the partner’s employees.

### Card: Liveness setting

> Platform change log, 1 Nov: face liveness and spoof detection switched to 'off' to cut average call time from 6 minutes to 4.

- Accepted answer: **Checks that the face is live and not faked**
- Reason shown: The checks were switched off to shorten calls.

### Card: Account activation

> Accounts went live the moment the call ended. The concurrent audit queue was paused in November because of a staff shortage.

- Accepted answer: **When the account may go live**
- Reason shown: Accounts went live before any audit.

## Fixes

- **[FIXES THE CAUSE]** Have the bank’s own trained officials run every call, with liveness checks that cannot be switched off
  - Reason shown: This puts the right people on the call and keeps the checks on.
- [does not] Freeze the flagged accounts and carry on as before
  - Reason shown: The next accounts would be opened the same way.
- [does not] Ask the partner to promise better deepfake protection in its contract
  - Reason shown: A promise changes neither who runs the calls nor the settings the file shows.
- **[FIXES THE CAUSE]** Let no account go live until the concurrent audit has passed it
  - Reason shown: This restores the check that was paused.

## Review questions

### Day 1: Under the rule in that case, who may operate the video identification call?

- **[RIGHT]** Only the entity’s own officials who are specially trained for it
  - Reason shown: This is the rule’s requirement.
- [wrong] Any trained agent of a technology partner
  - Reason shown: The rule asks for the entity’s own officials.
- [wrong] An AI model on its own, if it is accurate
  - Reason shown: AI may help make the process robust, but the entity keeps the responsibility and its officials operate the call.

### New situation

> Barsaatpeth Bank, a fictional bank, opens accounts by video call. Its own trained officials run the calls with liveness and spoof checks on, and accounts wait for a concurrent audit. To save time, officials play one recorded set of questions in the same order on every call.

### A week later: Which condition from your finished case is at risk?

- [wrong] Who operates the call
  - Reason shown: The bank’s own trained officials are running it.
- [wrong] When the account goes live
  - Reason shown: Accounts here wait for the concurrent audit.
- **[RIGHT]** Varied questions, so that the call is real-time and not pre-recorded
  - Reason shown: The same recorded questions every time cut against this.

What it shares with the case: In both, a speed-saving habit removes something that shows the call is live and not rehearsed.

### Two weeks after that: Under the same rule, when may an account opened by video identification go live?

- [wrong] As soon as the call ends
  - Reason shown: An audit has to come first.
- **[RIGHT]** Only after a concurrent audit
  - Reason shown: This is the rule’s condition.
- [wrong] After the first customer complaint is cleared
  - Reason shown: The rule does not tie this to complaints.

**Names:** if the new situation names a firm or person, it must be coined (CLAUDE.md rule 5). Search each name before approving.

## The case facts these rely on

- **Exhibit A: fraud monitoring alert:** 16 Nov: 40 accounts opened by video KYC between 2 and 13 Nov received scam-victim transfers within 5 days. Review: the faces on the calls were synthetic.
- **Exhibit B: partner contract:** Suraagly Verify supplies the video KYC platform and the call agents. Agents are Suraagly employees working from Suraagly's centre.
- **Liveness setting:** Platform change log, 1 Nov: face liveness and spoof detection switched to 'off' to cut average call time from 6 minutes to 4.
- **Call script:** Agents read the same five questions in the same order on every call.
- **Account activation:** Accounts went live the moment the call ended. The concurrent audit queue was paused in November because of a staff shortage.

Case lesson: You can outsource the tool, not the duty.

## Approve

```
npm run learning:approve -- borrowed-face
```
