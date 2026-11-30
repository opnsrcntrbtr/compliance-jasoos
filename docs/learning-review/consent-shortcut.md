# Review: case 3, The Consent Shortcut

Nothing here is in the game until you run the command at the end. Check each new line and answer against the rule text and its source. This is not a legal opinion.

## Plain lines for every rule this case offers

### RBI: NBFC lending apps need consent, only needed data, and no access to contacts or files (this case’s rule)

- **New plain line:** NBFC lending apps may collect only needed data, with prior explicit consent and an audit trail. No access to contacts, files, call logs or telephony.
- **Fuller summary now in the rule book:**

> A non-bank lender (NBFC) must ensure that data collected by its lending app, or its lending service provider's app, is need-based, with the borrower's prior and explicit consent and an audit trail. These apps must not access phone resources such as files and media, contact lists, call logs or telephony. One-time access to the camera, microphone, location or another facility needed only for onboarding or KYC is allowed with explicit consent. Borrowers can give or deny consent for specific data, withdraw it and, if required, have data deleted. Sharing with third parties needs explicit consent unless the law requires the sharing.

- Source: https://www.rbi.org.in/scripts/NotificationUser.aspx?Id=12957&Mode=0
- In force since 28 Nov 2025; replaced the Digital Lending Directions, 2025, now on RBI's withdrawn list; checked 2026-11-29

### RBI: NBFC digital lending needs grievance officers; after 30 days, the Ombudsman

- **New plain line:** NBFC digital lending needs named grievance officers. A borrower rejected, unsatisfied, or unanswered within 30 days can use RBI’s complaint system, as applicable.
- **Fuller summary now in the rule book:**

> An NBFC, and its lending service provider that deals with borrowers, must name nodal grievance redressal officers for digital lending complaints, with contact details shown prominently on their websites, the lending app and the Key Fact Statement. If a complaint is rejected in whole or part, the borrower is not satisfied with the reply, or no reply comes within 30 days, the borrower can complain through RBI's Complaint Management System under the Ombudsman Scheme, as applicable. The NBFC stays responsible for grievance redress.

- Source: https://www.rbi.org.in/scripts/NotificationUser.aspx?Id=12957&Mode=0
- In force since 28 Nov 2025; checked 2026-11-29

### SEBI: a regulated firm is solely responsible for its AI tools' output

- **New plain line:** Anyone SEBI regulates who uses AI, built or bought, is solely responsible for investor data privacy and security, the AI’s output and following the law.
- **Fuller summary now in the rule book:**

> Every person regulated by SEBI that uses AI or machine-learning tools, built in-house or bought from a third party, is solely responsible for the privacy and security of investor data, for the output of those tools, and for compliance with the law, whatever the scale of use.

- Source: https://www.sebi.gov.in/legal/regulations/feb-2025/securities-and-exchange-board-of-india-intermediaries-amendment-regulations-2025_91809.html
- In force since 10 Feb 2025; checked 2026-11-29

### CERT-In: report a data leak within 6 hours of noticing it

- **New plain line:** Covered organisations must report listed cyber incidents, like data leaks, to CERT-In within 6 hours of noticing, and keep 180 days’ logs in India.
- **Fuller summary now in the rule book:**

> Service providers, intermediaries, data centres and body corporates must report the cyber incidents listed in Annexure I, which include data breaches and data leaks, to CERT-In within 6 hours of noticing them, and keep logs securely for a rolling 180 days within India.

- Source: https://www.cert-in.org.in/PDF/CERT-In_Directions_70B_28.04.2022.pdf
- In force since June 2022; checked 2026-11-28

## Linking

Parts (the quoted words must say what the label says):

- **No access to the phone’s contacts, files or call records** stands for “These apps must not access phone resources such as files and media, contact lists, call logs or telephony”
- **There must be a trail showing what was consented to** stands for “an audit trail”

### Card: Exhibit A: permission screen

> "Allow Mittirin to access contacts, photos and SMS to give you a better offer. [Continue]" There is no option to decline and still apply.

- Accepted answer: **No access to the phone’s contacts, files or call records**
- Reason shown: The screen asks for access to contacts and photos, which the app must not access.

### Card: No consent record

> The app logs that permissions were granted but keeps no record of what the borrower was told or when; withdrawing consent is not possible in the app.

- Accepted answer: **There must be a trail showing what was consented to**
- Reason shown: Only the fact of a permission is logged. There is no record of what the borrower was told or when.

### Card: Grievance officer

> The app and the Key Fact Statement list a generic support email. No nodal grievance redressal officer is named.

- Accepted answer: **None of these**
- Reason shown: A missing grievance officer concerns a different digital lending duty, not either of these parts.

## Fixes

- [does not] Rewrite the permission screen in friendlier, clearer words
  - Reason shown: Clearer words still ask for the same access, with no way to say no.
- [does not] Keep reading contacts, but delete them once the loan is decided
  - Reason shown: The app must not access contact lists at all. Deleting them afterwards does not change that.
- **[FIXES THE CAUSE]** Stop the app reading contacts and photos, and remove those inputs from the scorer
  - Reason shown: This ends the access the rule bars. The file shows these inputs added very little.
- **[FIXES THE CAUSE]** Record what each borrower was told and agreed to, and let them withdraw consent in the app
  - Reason shown: This gives the missing trail and lets a borrower take consent back.

## Review questions

### Day 1: Under the rule in that case, may the lending app read a borrower’s contact list if the borrower agrees?

- [wrong] Yes, if the borrower’s consent is prior and explicit
  - Reason shown: The ban on reaching into contact lists is separate from the consent requirement.
- [wrong] Yes, if the contacts make the credit score more accurate
  - Reason shown: Being useful to the model does not lift the ban.
- **[RIGHT]** No: these apps must not access contact lists
  - Reason shown: The rule names contact lists among the phone resources the app must not access.

### New situation

> Tarangpul Finance, a fictional non-bank lender, has a lending app. At sign-up it asks, with explicit consent, to use the camera once for the borrower’s identity check. It also asks to read call logs, to judge how settled the borrower’s life is.

### A week later: Which of these requests does the rule from your finished case rule out?

- [wrong] Both, because a lending app may never use anything on the phone
  - Reason shown: The rule can allow one-time access needed only for onboarding or KYC, with explicit consent.
- **[RIGHT]** Reading the call logs; the one-time camera use for the identity check can be allowed
  - Reason shown: Call logs are barred. One-time access needed only for onboarding or KYC can be allowed with explicit consent.
- [wrong] Neither, as long as the borrower agrees to both
  - Reason shown: Agreement does not allow access to call logs.

What it shares with the case: In both, a lender wanted extra phone data for scoring. What a model could learn from it does not make the access allowed.

### Two weeks after that: What kind of phone access can that rule allow, with explicit consent?

- **[RIGHT]** One-time access to something like the camera, microphone or location, needed only for onboarding or KYC
  - Reason shown: The rule allows this narrow, one-time access with explicit consent.
- [wrong] Ongoing access to call logs for fraud checks
  - Reason shown: Call logs are among the resources the app must not access.
- [wrong] Any access the borrower accepts on the first screen
  - Reason shown: Consent does not open every kind of access.

**Names:** if the new situation names a firm or person, it must be coined (CLAUDE.md rule 5). Search each name before approving.

## The case facts these rely on

- **Exhibit A: permission screen:** "Allow Mittirin to access contacts, photos and SMS to give you a better offer. [Continue]" There is no option to decline and still apply.
- **Exhibit B: borrower complaint:** Filed 4 Oct 2026 through the app: "Why do you need my photos and contacts? Delete them." Status today: open, no reply.
- **Scorer features:** The scorer uses contact-list size, the share of contacts saved with a lender's name, and photo metadata as features. Removing them changed accuracy by less than 1%.
- **No consent record:** The app logs that permissions were granted but keeps no record of what the borrower was told or when; withdrawing consent is not possible in the app.
- **Grievance officer:** The app and the Key Fact Statement list a generic support email. No nodal grievance redressal officer is named.

Case lesson: An AI model's appetite for data is not a reason to collect it. Ask what each feature is worth, then ask for consent.

## Approve

```
npm run learning:approve -- consent-shortcut
```
