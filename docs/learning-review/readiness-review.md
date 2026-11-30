# Review: case 5, The Readiness Review

Nothing here is in the game until you run the command at the end. Check each new line and answer against the rule text and its source. This is not a legal opinion.

## Plain lines for every rule this case offers

### DPDP: consent is limited to the purpose stated in the notice (this case’s rule)

- **New plain line:** From 13 May 2027, notice states data and purpose; consent covers only data needed. New uses need fresh notice and consent or other lawful basis.
- **Fuller summary now in the rule book:**

> A data fiduciary must give a notice saying what personal data it processes and why, and rely on consent that is limited to the data needed for that specified purpose. Using data for a new purpose, such as training a model, needs a fresh notice and consent or another lawful basis. Under the DPDP Rules, 2025 these duties apply from 13 May 2027.

- Source: https://www.meity.gov.in/static/uploads/2024/06/2bf1f0e9f04e6fb4f8fef35e82c42aa5.pdf
- Applies from 13 May 2027 (DPDP Rules, 2025); checked 2026-11-28

### DPDP: tell the Data Protection Board about a breach within 72 hours

- **New plain line:** From 13 May 2027, tell affected people and the Data Protection Board of breaches without delay, and give it details within 72 hours unless extended.
- **Fuller summary now in the rule book:**

> On becoming aware of a personal data breach, the data fiduciary must tell each affected person without delay, and tell the Data Protection Board without delay. Within 72 hours, or any longer period the Board allows on written request, it must give the Board updated and detailed information. This duty applies from 13 May 2027.

- Source: https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf
- Applies from 13 May 2027; checked 2026-11-29

### SEBI: a regulated firm is solely responsible for its AI tools' output

- **New plain line:** Anyone SEBI regulates who uses AI, built or bought, is solely responsible for investor data privacy and security, the AI’s output and following the law.
- **Fuller summary now in the rule book:**

> Every person regulated by SEBI that uses AI or machine-learning tools, built in-house or bought from a third party, is solely responsible for the privacy and security of investor data, for the output of those tools, and for compliance with the law, whatever the scale of use.

- Source: https://www.sebi.gov.in/legal/regulations/feb-2025/securities-and-exchange-board-of-india-intermediaries-amendment-regulations-2025_91809.html
- In force since 10 Feb 2025; checked 2026-11-29

### RBI: NBFC lending apps need consent, only needed data, and no access to contacts or files

- **New plain line:** NBFC lending apps may collect only needed data, with prior explicit consent and an audit trail. No access to contacts, files, call logs or telephony.
- **Fuller summary now in the rule book:**

> A non-bank lender (NBFC) must ensure that data collected by its lending app, or its lending service provider's app, is need-based, with the borrower's prior and explicit consent and an audit trail. These apps must not access phone resources such as files and media, contact lists, call logs or telephony. One-time access to the camera, microphone, location or another facility needed only for onboarding or KYC is allowed with explicit consent. Borrowers can give or deny consent for specific data, withdraw it and, if required, have data deleted. Sharing with third parties needs explicit consent unless the law requires the sharing.

- Source: https://www.rbi.org.in/scripts/NotificationUser.aspx?Id=12957&Mode=0
- In force since 28 Nov 2025; replaced the Digital Lending Directions, 2025, now on RBI's withdrawn list; checked 2026-11-29

## Linking

Parts (the quoted words must say what the label says):

- **Consent is limited to the data the stated purpose needs** stands for “consent that is limited to the data needed for that specified purpose”
- **A new use needs fresh notice and consent, or another lawful basis** stands for “Using data for a new purpose, such as training a model, needs a fresh notice and consent or another lawful basis”
- **The date these duties start to apply** stands for “these duties apply from 13 May 2027”

### Card: No anonymisation

> Removing names, PAN and folio numbers was considered and dropped to save two weeks.

- Accepted answer: **Consent is limited to the data the stated purpose needs**
- Reason shown: The plan keeps personal details that it considered removing. That bears on how much data is used.

### Card: Commencement date

> Under the DPDP Rules, 2025, notice and consent duties for data fiduciaries apply from 13 May 2027, a month after the assistant is due to launch.

- Accepted answer: **The date these duties start to apply**
- Reason shown: It records when the duties start, compared with the planned launch.

### Card: No fresh consent

> The team plans to rely on the existing notice; no new notice or consent request is planned.

- Accepted answer: **A new use needs fresh notice and consent, or another lawful basis**
- Reason shown: The team plans no new notice or consent for a use the existing notice does not mention.

## Fixes

- [does not] Train now and rely on the existing service notice
  - Reason shown: The notice says nothing about training, and the assistant will still be in use after the duties apply.
- **[FIXES THE CAUSE]** Remove names, PAN, folio numbers and phone numbers before training
  - Reason shown: This stops using personal details that the plan had considered removing.
- **[FIXES THE CAUSE]** Before launch, settle a fresh notice and consent for training, or another lawful basis
  - Reason shown: This deals with the new purpose the existing notice never mentioned.
- [does not] Leave the question until May 2027, when the duties apply
  - Reason shown: The model would already be trained and in use by then. Waiting leaves both gaps in place.

## Review questions

### Day 1: In that case’s rule, if training a model is a new purpose for the data, what does it need?

- [wrong] Nothing new, if the data was collected lawfully
  - Reason shown: The rule treats a new purpose as needing its own basis.
- **[RIGHT]** A fresh notice and consent, or another lawful basis
  - Reason shown: This is what the rule asks for a new purpose.
- [wrong] A line added to the terms after training
  - Reason shown: The rule is about the basis for the new use, which a later line does not supply.

### New situation

> Phuhaarpul Wealth, a fictional investment firm, collected customers’ chat messages under a notice that says they are used to answer their questions. It now plans to use them to train a model that suggests products, and the model will stay in use after 13 May 2027.

### A week later: What does your finished case suggest the firm should settle?

- [wrong] Nothing, because training happens before the duties apply
  - Reason shown: The model stays in use after the date, so the plan has to look past it.
- [wrong] Only whether the model is accurate
  - Reason shown: Accuracy does not give a basis for the new use of the data.
- **[RIGHT]** A basis for the new use: fresh notice and consent, or another lawful basis
  - Reason shown: Training is a new purpose that the notice does not mention.

What it shares with the case: In both, data given for service is to be used to train a model that will outlast the date the duties start.

### Two weeks after that: From when do those notice and consent duties apply?

- **[RIGHT]** From 13 May 2027
  - Reason shown: The rule states this date under the DPDP Rules, 2025.
- [wrong] From the day a model is launched
  - Reason shown: The date is set by the rules, not by a product’s launch.
- [wrong] Only after a user complains
  - Reason shown: The date does not depend on a complaint.

**Names:** if the new situation names a firm or person, it must be coined (CLAUDE.md rule 5). Search each name before approving.

## The case facts these rely on

- **Exhibit A: project plan:** Project Echo: fine-tune on 1.8 million investor service chats (Nov 2024 to Nov 2026). Fields kept: names, PAN, folio numbers, phone numbers. Training starts 14 Dec 2026; launch April 2027.
- **Exhibit B: privacy notice wording:** "We use your information to service your account and respond to your requests." Nothing about model training.
- **No fresh consent:** The team plans to rely on the existing notice; no new notice or consent request is planned.
- **No anonymisation:** Removing names, PAN and folio numbers was considered and dropped to save two weeks.
- **Commencement date:** Under the DPDP Rules, 2025, notice and consent duties for data fiduciaries apply from 13 May 2027, a month after the assistant is due to launch.

Case lesson: A readiness review looks at the date a rule starts and the date your product will still be running.

## Approve

```
npm run learning:approve -- readiness-review
```
