# Review: case 7, The Autopilot Strategy

Nothing here is in the game until you run the command at the end. Check each new line and answer against the rule text and its source. This is not a legal opinion.

## Plain lines for every rule this case offers

### SEBI: retail algo strategies go through the exchange and the broker (this case’s rule)

- **New plain line:** From 1 April 2026, the broker is principal for retail API algos: get exchange permission per algo, tag orders, use empanelled providers, handle complaints.
- **Fuller summary now in the rule book:**

> For retail algorithmic trading through APIs, the broker is the principal and an algo provider or vendor acts as its agent. A broker may offer algo trading only after getting the exchange's permission for each algo, must tag algo orders with the exchange's identifier, must deal only with algo providers empanelled with exchanges, and handles related investor complaints. The framework applies to all stock brokers from 1 April 2026.

- Source: https://www.sebi.gov.in/legal/master-circulars/jun-2025/master-circular-for-stock-brokers_94623.html
- Applies to all stock brokers from 1 Apr 2026; checked 2026-11-29

### SEBI: a regulated firm is solely responsible for its AI tools' output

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

## Linking

Parts (the quoted words must say what the label says):

- **Algo orders must be marked with the exchange’s identifier** stands for “tag algo orders with the exchange's identifier”
- **The date from which the framework applies** stands for “applies to all stock brokers from 1 April 2026”

### Card: How orders were sent

> Chamakbit Labs' server sends orders straight into Toofanpeth's API using customers' API keys. Toofanpeth's systems do not tag or check them as algo orders.

- Accepted answer: **Algo orders must be marked with the exchange’s identifier**
- Reason shown: Orders go straight in from the partner, and the broker does not tag them as algo orders.

### Card: Internal legal memo

> Sept 2026: "The new retail algo framework applies to all brokers from 1 April 2026. Autopilot must be registered before launch." Marked: read by product.

- Accepted answer: **The date from which the framework applies**
- Reason shown: The memo records when the framework starts to apply to brokers.

## Fixes

- [does not] Add a risk warning before a customer switches Autopilot on
  - Reason shown: A warning leaves the strategy without permission and its orders unmarked.
- **[FIXES THE CAUSE]** Do not offer the algo until the exchange has given permission for it
  - Reason shown: This stops an algo reaching customers without the permission the rule requires.
- [does not] Limit Autopilot to customers who trade often
  - Reason shown: Fewer customers would still get the same unpermitted algo.
- **[FIXES THE CAUSE]** Send the partner’s orders through the broker’s own systems, tagged with the exchange’s identifier
  - Reason shown: This gives the broker the orders and marks them as the rule asks.

## Review questions

### Day 1: In that case’s rule for retail algo trading through APIs, who is the principal?

- [wrong] The algo provider, because it wrote the strategy
  - Reason shown: The rule makes the provider or vendor the broker’s agent.
- **[RIGHT]** The broker
  - Reason shown: The rule makes the broker the principal.
- [wrong] The customer who switches the algo on
  - Reason shown: The rule does not make the customer the principal.

### New situation

> Bauchhaar Broking, a fictional stockbroker, wants to offer retail customers an algo through its API. It comes from a vendor that no exchange has empanelled. The vendor says its record is excellent.

### A week later: What does the rule from your finished case say about this vendor?

- **[RIGHT]** The broker must deal only with algo providers empanelled with exchanges
  - Reason shown: So this vendor cannot be used as things stand.
- [wrong] A strong record is enough, if the broker tags the orders
  - Reason shown: Tagging does not replace the empanelment requirement.
- [wrong] The vendor carries the duty, so the broker need not check
  - Reason shown: The broker is the principal.

What it shares with the case: In both, a partner’s strategy does not get round what the broker must do before it reaches customers.

### Two weeks after that: Under the same rule, what must a broker have before offering an algo?

- [wrong] The vendor’s own test results
  - Reason shown: Testing by the vendor does not replace the exchange’s permission.
- [wrong] A signed risk warning from each customer
  - Reason shown: A warning does not replace the exchange’s permission.
- **[RIGHT]** The exchange’s permission for that algo
  - Reason shown: Permission is needed for each algo.

**Names:** if the new situation names a firm or person, it must be coined (CLAUDE.md rule 5). Search each name before approving.

## The case facts these rely on

- **Exhibit A: launch page:** "Autopilot: let our AI trade options for you. Switch it on in one tap." Launched 12 Oct 2026 to retail customers.
- **Exhibit B: order log:** 23 Nov, 14:02 to 14:09: Autopilot sent 41,000 orders for 3,000 customers. Average loss per active customer that day: about 2% of their capital.
- **Exchange registration:** The Autopilot strategy was never submitted to the exchange for registration and has no exchange-issued algo identifier.
- **How orders were sent:** Chamakbit Labs' server sends orders straight into Toofanpeth's API using customers' API keys. Toofanpeth's systems do not tag or check them as algo orders.
- **Internal legal memo:** Sept 2026: "The new retail algo framework applies to all brokers from 1 April 2026. Autopilot must be registered before launch." Marked: read by product.

Case lesson: An AI that trades for customers is a regulated algo first and a feature second.

## Approve

```
npm run learning:approve -- autopilot-strategy
```
