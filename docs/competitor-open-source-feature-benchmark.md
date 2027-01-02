# MediGo competitor and open-source feature benchmark

Research date: 2027-01-02

## Executive conclusion

MediGo should not try to clone the largest Indian healthcare apps feature-for-feature. Their breadth is backed by large pharmacy networks, doctors, diagnostics, fulfilment operations and compliance teams. MediGo's defensible early product should be a trustworthy, pharmacy-led local discovery and fulfilment experience: correct medicine identity, transparent pack and price evidence, current local availability, safe prescription review, clear order communication and continuity tools.

This document is a research and prioritisation baseline, not a claim that these features are implemented or that MediGo is ready to dispense medicines.

## Competitor benchmark

| Platform | Publicly described capabilities | Useful product lesson | MediGo opportunity / caution |
|---|---|---|---|
| Tata 1mg | Verified/licensed pharmacy sourcing, pharmacist review for prescription orders, medicine and health information, affordable substitute discovery, lab tests, doctor consultations, Care Plan and trust/safety disclosures. | Trust and evidence must be visible at the decision point, not buried in legal pages. | Show exact brand/generic/strength/form/pack, manufacturer, source and last verification; pharmacist-led clarification; no automatic therapeutic substitution. |
| PharmEasy | Prescription upload, retailer confirmation, pharmacist packing, order tracking, scheduled reminders, notify-me for unavailable products, quality checks, delivery and subscription benefits. | Close the loop when an item is unavailable and make order status understandable. | Back-in-stock interest, verified stock freshness, order timeline and customer-controlled reminders. Do not claim a quality-check programme until operating SOPs exist. |
| Netmeds | Prescription upload, call and WhatsApp ordering, pharmacist validation, monthly medicine subscriptions/refills, reorder from history, lab tests, doctor consultations, health library and self-care tools. | Support customers who prefer assisted ordering and repeat purchases. | Optional call/WhatsApp enquiry handoff; reorder from confirmed history; refill reminders that never auto-place a medicine order without explicit consent and valid prescription review. |
| Apollo 24|7 | Prescription upload and pharmacist verification, prescription-to-cart workflow after consultation, order tracking, rescheduling/cancellation support, online doctors, home diagnostics, digital health records and chronic-care workflows. | Healthcare journeys become more useful when prescriptions, reports, orders and reminders connect. | Start with a secure document vault and family profiles only after access controls and privacy review; integrate external services only through real qualified partners. |

### Primary competitor sources

- Tata 1mg trust, pharmacy sourcing, pharmacist review and curated health information: https://www.1mg.com/trust-transparency and https://www.1mg.com/help
- PharmEasy medicine ordering, prescription workflow, order tracking, scheduled reminders and notify-me: https://pharmeasy.in/online-medicine-order
- Netmeds subscriptions and refill controls: https://www.netmeds.com/faq/subscriptions
- Netmeds prescription, call/WhatsApp, pharmacist review and health services: https://www.netmeds.com/sections/generic-med
- Apollo prescription upload, review, order tracking, cancellation and rescheduling: https://www.apollopharmacy.in/faq
- Apollo integrated records, e-prescriptions, diagnostics and pharmacy journey: https://www.apollopharmacy.in/blogs/article/integrated-healthcare-app-apollo

Competitor feature availability, geography, membership terms and operational claims can change. Recheck live terms before implementation or marketing.

## Open-source project review

The following public repositories were inspected at README and repository-metadata level. Repository claims are not independent proof of production quality. Do not copy their code or assets wholesale; use them as design references and perform a deeper code, test, dependency and licence review before adapting any implementation.

| Repository | Publicly described useful ideas | Licence / maintenance signal | Decision |
|---|---|---|---|
| https://github.com/radubotchway/stockalert | Batch-level stock, FEFO allocation, barcode lookup, expiry/low-stock alerts, supplier purchase-order lifecycle, stock movement audit, CSV reports and tests. | MIT; non-archived; README documents tests. Small project; inspect code and tests before adapting. | Strong reference for pharmacy operations and inventory domain modelling. |
| https://github.com/Kitty-Hivens/Pharmacy | FEFO batches, server-side stock validation, optimistic locking, RBAC, auditability, contract-first OpenAPI, generated client and migration discipline. | MIT; non-archived; recent repository activity; README documents JUnit/Mockito and CI. | Strong architecture reference for concurrency and API contracts, not a frontend feature donor. |
| https://github.com/ishaanpadashetty/pharmacare-erp | FEFO, multi-unit inventory conversion, expiry, billing, supplier and purchase workflows. | Repository page did not expose a confirmed SPDX licence in this review. | Learn from workflow descriptions only; no code reuse until licence is confirmed. |
| https://github.com/AnyInnoe/pharmacy-inventory | Branch-scoped roles, lot inventory, FEFO, prescription/controlled medicine workflows, purchasing and reconciliation. | Licence was not confirmed in this review. | Candidate for further audit; no code reuse until licence is confirmed. |
| https://github.com/keshavpranav/E-Pharms | Medicine discovery, prescription upload and review, cart, order history and demo checkout. | Educational/demo positioning; licence not confirmed in this review. | Useful UX reference only; not a production backend template. |

### Open-source adoption rules

1. Confirm the repository licence and the licence of every asset/dependency before reusing code.
2. Inspect actual implementation, tests, security posture, dependency health, open issues and recent commits. README feature lists alone are insufficient.
3. Preserve copyright and licence notices where required.
4. Never import demo medicine data, generated pack images, patient records, or unverified compositions into MediGo.
5. Prefer reimplementing domain patterns in MediGo's existing React/TypeScript + Supabase architecture over transplanting a different stack.

## Prioritised MediGo feature roadmap

### P0 — trust, correctness and operational foundations

1. **Evidence-backed medicine identity:** brand, generic name, active ingredients, strength, dosage form, manufacturer, exact pack size, front/back pack images, image rights, source URL and review date as separate fields. Unknown values remain explicitly unverified.
2. **Real pharmacy availability:** pharmacy-specific stock, last stock check, opening status, service area, quantity, pack/variant matching and stale-stock suppression.
3. **Price integrity:** separate printed MRP, pharmacy selling price, online indicative reference and discount. Show the source and timestamp; never imply one national/local fixed price.
4. **Prescription review workflow:** private uploads, pharmacist/admin decisions, rejection reason, audit trail, role-based access and prescription-required gating.
5. **Order timeline and customer communication:** requested → pharmacy reviewing → accepted/rejected → preparing → dispatched → delivered/cancelled, with timestamps and clear next action.
6. **Pharmacy operations:** batch/lot tracking, expiry, FEFO, low-stock alerts, stock movement ledger, supplier purchase orders and safe receiving workflow.
7. **Security and privacy:** RLS tests with separate customer/pharmacy/admin accounts, private storage, least privilege, rate limiting, audit logs and retention policy.

### P1 — high-value customer experience

8. **Notify me / availability watch:** allow a signed-in customer to request an alert for an exact medicine + strength + pack variant when a verified local pharmacy reports stock. Avoid exposing customer details to pharmacies until a valid request is made. Do not send false alerts from stale stock.
9. **Reorder from order history:** repeat a prior order as a draft cart, rechecking current product identity, pack, price, availability and prescription validity. Never blindly duplicate a previous prescription order.
10. **Refill reminders:** opt-in, editable and cancellable reminders based on customer-entered or pharmacist-confirmed schedule. Remind only; do not calculate treatment duration, change dosage, or auto-place orders.
11. **Assisted ordering:** phone/WhatsApp contact handoff with consent, structured enquiry ID and clear distinction between enquiry and confirmed order.
12. **Family profiles:** separate profiles and permissions for each family member; no shared prescription/health data by default.
13. **Better search:** brand/generic/ingredient synonyms, spelling tolerance, English/Hindi/Marathi, exact strength/form/pack filters, barcode lookup and transparent no-result suggestions.

### P2 — differentiated healthcare ecosystem

14. **Medicine comparison and substitute education:** compare exact ingredients, strength, dosage form, manufacturer and pack. Any therapeutic alternative must be reviewed by a qualified pharmacist and, where appropriate, the prescriber; never automatically switch the cart.
15. **Health information library:** sourced, reviewed articles with author/reviewer, references, review date and clear educational-not-diagnostic wording.
16. **Diagnostics and doctor consultations:** partner-led only, with verified provider credentials, appointment/report workflows and privacy controls.
17. **Accessibility and localisation:** low-bandwidth mode, readable type, screen-reader support, regional language UI, large touch targets and assisted support.
18. **Service quality analytics:** stock accuracy, cancellation reasons, order response time, expired-stock prevention, complaint resolution and customer feedback.

## Critical product decisions

- Symptom search remains discovery-only. It must not diagnose, recommend a medicine, or convert symptoms into a treatment cart.
- No medicine substitution based only on similarity, AI or price.
- Prescription and controlled-medicine workflows require a qualified legal/compliance review for the launch jurisdiction. The product must not enable prohibited sale/delivery.
- A unit/loose quantity request is not a confirmed dispensing promise. Pharmacy must confirm applicable rules, packaging integrity and availability.
- Do not promise delivery times until there is a verified local fulfilment network and measured service-level data.
- Do not display fabricated stock, ratings, reviews, quality badges or manufacturer images.

## Suggested implementation sequence

1. Complete a security and data-model audit of existing Supabase customer, pharmacy, inventory, order and prescription flows.
2. Build stock freshness + availability watch (P1 #8) against verified pharmacy inventory, with consent and notification delivery logs.
3. Build order timeline and notification events (P0 #5).
4. Add safe reorder and opt-in refill reminders (P1 #9–10).
5. Add pharmacy batch/expiry/FEFO operations (P0 #6) and test concurrent reservations.
6. Add assisted ordering, family profiles and advanced catalogue search.
7. Only then evaluate diagnostics, teleconsultation and other integrations.

## Current MediGo baseline / known gaps

At the time of this research, MediGo is a development preview. The README states that live prices, stock and availability are not verified, cart/saved state is browser-local, and live order placement remains disabled pending verified pharmacy, inventory, prescription, payment and fulfilment workflows. The connected database currently contains core medicines, pharmacy, inventory, order and prescription tables, but no production customer/pharmacy/inventory data is seeded. This means the roadmap must be built on the existing schema and release gates rather than implying competitor-scale services already exist.
