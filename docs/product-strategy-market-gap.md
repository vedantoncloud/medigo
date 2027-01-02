# MediGo — market gap and product strategy

**Status:** Discovery and planning document  
**Last reviewed:** 2 January 2027  
**Product posture:** Pharmacy-led healthcare commerce prototype; not an operating pharmacy or live ordering service.

## 1. The opportunity is not another medicine-delivery clone

MediGo should not try to win only on delivery speed or discounts. Established e-pharmacy and quick-commerce players already compete on convenience. The stronger product opportunity is to make medicine discovery, product identity, availability and pharmacy confirmation more dependable.

KPMG India's 2025 e-pharmacy customer-experience research highlights the importance of finding the right medicine, pharmacist consultation and product availability. It reports that 63% of customers are likely to switch if their preferred platform is not trustworthy or lacks availability. Source: https://kpmg.com/in/en/insights/2025/03/india-cx-report-2025/retail/e-pharmacy.html

### Product gaps MediGo can target

1. **Search by how people describe a need:** symptom words, common-language terms, brand, generic ingredient, strength, form and manufacturer.
2. **Understand the exact product:** pack size, dosage form, strength, composition, manufacturer/marketer, label source and real front/back pack references.
3. **Know whether it is actually available:** pharmacy-specific stock, last-updated timestamp, batch/expiry controls and clear unavailable states.
4. **Handle substitutions responsibly:** show same-ingredient/strength/form candidates only as pharmacist-reviewed alternatives; never silently substitute.
5. **Build trust after discovery:** pharmacist contact/consultation pathway, clear prescription status, transparent price source and order/fulfilment updates.
6. **Support real households:** caregiver profiles with consent, repeat-order lists for chronic medicines, local-language search synonyms and accessible UI.

These are product hypotheses to validate with customers and pharmacies, not claims that the current prototype already solves them.

## 2. Solve the catalogue scale problem with standards, not manual typing

The current storefront has 100 static demonstration entries. This is not a complete medicine catalogue and should never be presented as one.

India already has structured drug-data initiatives that can reduce duplicate manual entry:

- The ABDM Drug Registry was reported by the Government of India as containing 123,000+ branded drugs, 10,000+ generic drugs and 29,000+ substances. Its search dimensions include generic name, brand name, substance and manufacturer. The government describes open APIs and interoperability based on standards including SNOMED CT. Source: https://www.pib.gov.in/PressReleasePage.aspx?PRID=2278991&lang=1&reg=48
- NRCeS publishes Common Drug Codes for India and describes a Drug Information Service Bundle (DISB) with REST services for substances, generic medicines and branded medicines. Its data includes strength, dose form, synonyms, manufacturer and other structured attributes. Availability, licence and permitted-use terms must be checked before integration. Source: https://www.snomedctnrc.in/services/national-releases
- NRCeS DISB release note: https://www.nrces.in/download/files/pdf/DISB_Release_Note_v1.20.pdf

### Proposed catalogue architecture

Do not make one free-text medicines table carry every concept. Separate the canonical medicine identity from the retail pack and from pharmacy inventory.

| Domain | Core fields |
|---|---|
| Substance | registry code, canonical name, synonyms |
| Generic medicine | registry code, ingredient(s), strength, unit, dose form, route |
| Branded medicine | brand, generic link, manufacturer/marketer, registry code |
| Pack variant | pack size, packaging type, barcode/GTIN if available, market status |
| Evidence | source URL, source type, reviewed by, reviewed at, verification state |
| Pack media | front/back image, exact pack match, source, reuse permission state |
| Pharmacy SKU | pharmacy, medicine/pack ID, local SKU, licence linkage |
| Inventory batch | batch, expiry, quantity, storage constraints, last stock check |
| Price observation | pharmacy, price, MRP, source, verified timestamp |
| Search synonyms | language, phrase, linked canonical concept/category, reviewer |

A product must not be considered verified merely because a name or image URL exists. Exact brand, ingredient, strength, dosage form and pack size must match. Keep image reuse permission separate from image-source verification.

### Data ingestion workflow

1. Import permitted reference data from an approved registry/API or licensed supplier feed.
2. Normalize names, strengths, units, forms and manufacturers.
3. Match duplicate brand/generic/pack records using registry identifiers and exact attributes.
4. Preserve source provenance on every imported field.
5. Queue ambiguous or incomplete records for pharmacist/data review.
6. Publish only records that meet the relevant verification threshold.
7. Refresh registry/supplier data on a controlled schedule and record changes.

## 3. Symptom-first search: discovery, not diagnosis

Search should support:

- Brand and product names: Dolo 650, Crocin Advance
- Generic ingredients: paracetamol, cetirizine
- Strength and form: 650 mg tablet
- Manufacturer/marketer
- Category
- Common symptom phrases and local-language synonyms: fever, bukhar, cold, sardi, cough, khansi, acidity, headache

A symptom query should return a clearly labelled **related catalogue category/results** page, not a treatment recommendation. It must not infer a diagnosis, choose a drug, suggest a dose or imply that all listed items are appropriate. Prescription status remains visible, and prescription-only products require the applicable prescription and pharmacist workflow.

For urgent or severe symptoms, the search experience should direct users to professional or emergency care rather than shopping.

## 4. Product page: the minimum useful medicine record

Every published product page should aim to show:

- Brand and canonical generic ingredient(s)
- Exact strength and dosage form
- Pack size and pack variant
- Manufacturer and marketer (separately where applicable)
- Front-of-pack image and back-label image when verified
- Composition and excipients transcribed from a matching authoritative source
- Prescription classification/status and review state
- Source links and last-reviewed date
- Pharmacy availability and price only when recently verified
- Clear not-verified-yet states when evidence is missing

Short descriptions should summarize verified product identity, not invent indications, safety claims or therapeutic promises.

## 5. Pharmacy network: make availability real

The longer-term defensible model is a network of independently verified local pharmacies, not an unverified central stock list.

Pilot workflow:
1. Verify pharmacy identity, current drug licence, registered pharmacist and service area.
2. Onboard inventory with SKU, batch, expiry, stock quantity and price source.
3. Require freshness timestamps and hide stale availability.
4. Route prescription orders to pharmacist review.
5. Require pharmacist approval for substitutions.
6. Track accepted, packed, dispatched, delivered, cancelled and rejected states with an audit trail.
7. Measure fill rate, cancellation reasons, stock accuracy, substitution acceptance and delivery promise accuracy.

## 6. Compliance and trust gates

Government of India parliamentary/press responses have described the sale and distribution of drugs as governed by the Drugs and Cosmetics Act, 1940 and Drugs Rules, 1945, with State Licensing Authorities regulating sale and distribution. The 2018 dedicated e-pharmacy amendments have been described in official replies as draft rules. This is not legal advice; the exact applicable central/state requirements, court directions and current notifications must be reviewed by qualified Indian healthcare regulatory counsel before launch.

Official government reference (8 August 2025): https://www.pib.gov.in/PressReleasePage.aspx?PRID=2154213&lang=2&reg=48

Before any live medicine sale:
- obtain legal/regulatory review for the exact operating model and states;
- verify pharmacy licences and registered pharmacist oversight;
- implement prescription checks and restricted-drug controls;
- protect health/prescription data with least privilege, retention rules and auditability;
- validate storage, cold-chain and delivery requirements where applicable;
- implement complaint handling, recall and adverse-event escalation;
- complete payment, fulfilment, refund and customer-support controls;
- run security, accessibility, privacy and end-to-end operational tests.

## 7. Suggested delivery roadmap

### Phase A — Discovery and catalogue foundations
- Symptom/name/ingredient search with synonyms and typo tolerance.
- Distinguish verified products from incomplete demo records.
- Add source-backed summaries and exact pack identity.
- Build import/mapping pipeline against approved drug-code data.
- Complete a priority catalogue batch (for example, top 100–250 locally requested SKUs), not random long-tail entries.

### Phase B — Trustworthy local pharmacy pilot
- One city/limited service area.
- Independently verified pharmacy partners.
- Live stock/price freshness and pharmacist review.
- No silent substitutions; clear stock-out and cancellation reasons.

### Phase C — Commerce and operational scale
- Integrate payment and delivery only after legal and pharmacy readiness.
- Batch/expiry-aware inventory and recall controls.
- Caregiver and repeat-order tools with consent.
- Local-language support and accessibility.
- Monitoring, support SLAs, backups and incident response.

## 8. Success metrics

- Search success rate (searches that lead to a relevant product detail view)
- Zero-result rate by query and language
- Catalogue verification coverage (composition, pack, source, image rights)
- Stock freshness and order fill rate
- Cancellation and substitution rates, with reasons
- Pharmacist response time
- Prescription review turnaround and audit completeness
- Customer trust/CSAT and repeat usage
- Privacy/security incidents and unresolved complaints

**North star:** a customer can identify the exact product they mean, understand what is verified about it, and see whether a real, verified pharmacy can fulfil it — without MediGo making medical decisions on their behalf.
