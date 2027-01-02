# MediGo two-sided medicine image programme

## Why this exists
The catalogue previously rendered a generated-looking carton illustration labelled **DEMO ART** when a pack photo was unavailable. That visual can be mistaken for real medicine packaging. The customer-facing catalogue is being changed to show two explicit image slots: **Front of pack** and **Back label**. Only reviewed, exact-SKU images with reuse permission may appear in those slots.

## Non-negotiable publishing gates
An image is publishable only when all checks pass:
1. Exact brand, dosage form, strength, pack size and market variant match the catalogue record.
2. The image is from the manufacturer/authorised rights holder or supplied by a pharmacy with documented permission.
3. The front image clearly shows the genuine pack identity.
4. The back image is a genuine, readable label of that same SKU; never reconstruct or generate it.
5. Source URL, capture/review date, reviewer and rights evidence are recorded.
6. Image URL is tested for availability, redirects, hotlink restrictions and mobile rendering.

A manufacturer-hosted URL is not, by itself, proof that MediGo has a licence to republish it. A source-linked composition is not the same as a verified retail pack. A missing back photo must remain visibly pending.

## Current catalogue scope
- The asset audit is the source list for the 100 catalogue records.
- The companion CSV adds explicit front/back publishability and next-review gates for every record.
- Existing retailer-hosted or rights-unclear images are not automatically approved for display.
- The frontend only renders a pack image when its corresponding verification flag is explicitly true.
- Until the real assets are collected and approved, the UI will show honest front/back pending states rather than synthetic cartons or fake medicine photos.

## Execution order
1. Resolve exact pack variants for the highest-traffic catalogue entries.
2. Request image reuse permission from each manufacturer/rights holder, or obtain rights-cleared photos directly from onboarded pharmacies.
3. Collect front and back photos for each exact SKU; capture multiple pack variants as separate records.
4. Review composition, manufacturer, batch/expiry placement and pack identity against the official label.
5. Store approved files in MediGo-managed object storage with immutable source and rights metadata.
6. Turn on the front/back verification flags only after human review.
7. Add automated checks for broken URLs, missing back images, mismatched variants and unapproved rights status.

## Safety boundary
MediGo's symptom search is discovery-only. Catalogue photos and product facts are informational, not diagnosis or treatment recommendations. Prescription and dispensing workflows remain subject to pharmacist review and applicable regulatory checks.
