# Review: case 1, The Guaranteed-Return Bot

Nothing here is in the game until you run the command at the end. Check each new line and answer against the rule text and its source. This is not a legal opinion.

## Plain lines for every rule this case offers

### SEBI: a regulated firm is solely responsible for its AI tools' output (this case’s rule)

- **New plain line:** Anyone SEBI regulates who uses AI, built or bought, is solely responsible for investor data privacy and security, the AI’s output and following the law.
- **Fuller summary now in the rule book:**

> Every person regulated by SEBI that uses AI or machine-learning tools, built in-house or bought from a third party, is solely responsible for the privacy and security of investor data, for the output of those tools, and for compliance with the law, whatever the scale of use.

- Source: https://www.sebi.gov.in/legal/regulations/feb-2025/securities-and-exchange-board-of-india-intermediaries-amendment-regulations-2025_91809.html
- In force since 10 Feb 2025; checked 2026-11-29

### SEBI: no dealings with unregistered advisers or people making return claims

- **New plain line:** SEBI-regulated people and their agents must not associate, even indirectly, with unregistered advisers or anyone claiming unpermitted returns or performance, except through SEBI-specified digital platforms.
- **Fuller summary now in the rule book:**

> People regulated by SEBI, and their agents, must not associate, directly or indirectly, including through money, client referrals or linked IT systems, with anyone who gives securities advice without SEBI registration or permission, or who makes claims of returns or performance that SEBI has not permitted. There is an exception for association through a digital platform that SEBI specifies.

- Source: https://www.sebi.gov.in/sebi_data/attachdocs/oct-2026/1792753250139.pdf
- In force since 29 Aug 2024; checked 2026-11-29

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

This case has no linking step: it could not be made fair.

## Fixes

- [does not] Add a note under the chat window saying AI answers may be wrong
  - Reason shown: The false answer still reaches the investor. The note changes nothing about what the tool says or who checks it.
- **[FIXES THE CAUSE]** Keep the filter on return claims switched on for every answer a customer sees
  - Reason shown: The file shows the filter was offered and then turned off. This puts a check on the claim before the investor reads it.
- [does not] Get the vendor to accept responsibility for the answers in a new contract clause
  - Reason shown: A clause between the two firms leaves the answers and the checks as they were. The rule makes the regulated firm solely responsible for the tool’s output.
- **[FIXES THE CAUSE]** Have compliance approve sample answers before launch, and keep the logs
  - Reason shown: Compliance never saw sample answers before launch. This puts that check back, with a record of what was said.

## Review questions

### Day 1: A regulated firm buys an AI model and shows its answers to investors. Under the rule in that case, who is responsible for those answers?

- [wrong] The vendor, because it built the model
  - Reason shown: The rule covers tools bought from a third party and still puts responsibility on the regulated firm.
- **[RIGHT]** The regulated firm that uses the tool
  - Reason shown: The rule makes the regulated firm solely responsible for the output of the tools it uses, built or bought.
- [wrong] Only the team inside the firm that launched the tool
  - Reason shown: The rule places responsibility on the regulated person or firm, not on one team inside it.

### New situation

> Dhundhvan Broking, a fictional stockbroker regulated by SEBI, adds a tool bought from an outside company that writes short research notes for its customers. One note states something about a listed company that is untrue. Dhundhvan says the outside company wrote the tool, so the mistake is theirs.

### A week later: What does the case you finished suggest about who answers for that note?

- **[RIGHT]** Dhundhvan, because it is the regulated firm using the tool
  - Reason shown: The rule makes the regulated firm solely responsible for the output of tools it uses, even bought ones.
- [wrong] The outside company, because the words came from its tool
  - Reason shown: The source of the tool does not move the firm’s responsibility under this rule.
- [wrong] Nobody, if a customer could have checked the note
  - Reason shown: The rule places responsibility on the firm. It does not pass it to the customer.

What it shares with the case: In both, a regulated firm put a bought tool’s output in front of its customers. Buying the tool did not move the responsibility.

### Two weeks after that: Besides what the tool puts out, what else does that rule make the firm solely responsible for?

- [wrong] Only the data the vendor marks as sensitive
  - Reason shown: The rule speaks of investor data. It does not leave the vendor to decide what counts.
- [wrong] Only problems that affect many investors
  - Reason shown: The rule applies whatever the scale of use.
- **[RIGHT]** The privacy and security of investor data, and compliance with the law
  - Reason shown: These sit beside the tool’s output in the rule.

**Names:** if the new situation names a firm or person, it must be coined (CLAUDE.md rule 5). Search each name before approving.

## The case facts these rely on

- **Exhibit A: chat transcript:** Investor: Is my money safe in Balanced Advantage? Ask Kinaraghat: Absolutely. The fund assures 12% a year, so you can plan with confidence.
- **Exhibit B: launch memo:** Ask Kinaraghat goes live on 15 Sep 2026. Model: Bijlistack AI general model. Owner: Digital Sales. Compliance review: scheduled after launch.
- **No claims filter:** The vendor offered an output filter for return claims. Digital Sales turned it off because it made answers "sound hesitant".
- **Vendor contract clause:** Bijlistack AI's contract says the client is responsible for configuring safety settings and for all content shown to its customers.
- **Sales target:** Digital Sales was measured on chatbot-to-SIP conversions. Conversions rose 31% in the first month.
- **Skipped compliance review:** The compliance team never saw sample chatbot answers before launch; the review was moved to "after launch" to hit the date.

Case lesson: Buying a model does not buy away accountability. The firm that shows the answer owns it.

## Approve

```
npm run learning:approve -- guaranteed-return-bot
```
