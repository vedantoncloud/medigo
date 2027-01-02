# MediGo indicative pricing and flexible quantity policy

## Price presentation
- A displayed range is a dated, source-backed reference for the exact stated pack (brand, strength, form and pack size).
- It is not a promise that all medical stores sell at the same price.
- Printed MRP is a separate field and must match the physical batch/pack; online discount price is not MRP.
- A live price is only a participating pharmacy's own verified inventory price, with its own verification timestamp and source.
- Do not infer price from another brand, strength, pack size, formulation, flavour or sachet size.
- If no reliable exact-pack source exists, retain "Price on request".

## Flexible quantity policy
- Full pack remains the default.
- Small quantity is a request, never an automatic promise of loose dispensing.
- The UI only exposes requests for specifically approved catalogue records and limits the request to 1–3 units.
- The pharmacy must confirm the product's exact pack, intact strip/seal, legal dispensing conditions, applicable prescription status and its own policy before accepting.
- Prescription-required products, including chronic therapy such as blood-pressure medicines, must not expose unit requests by default. No automatic splitting of a prescription or chronic medicine pack.
- Individually sealed sachets (e.g. Electral / ENO) are requested as sealed sachets, not as split powder.
- Topical tubes, sprays, inhalers, vials, liquids and other sealed dosage forms remain full-pack only unless separately reviewed.
- The customer is shown the request as pending pharmacy confirmation; it is not a confirmed order or price.

## Initial indicative price review set
The frontend prototype currently includes dated indicative ranges for ten exact catalogue examples: Crocin Advance 500 mg 15s, Dolo 650 15s, Calpol 500 15s, Ibugesic Plus 20s, Combiflam 20s, Volini Gel 30 g, Okacet 10 mg 10s, Digene chewable 15s, Electral ORS 21.8 g sachet and ENO 5 g sachet.
The values are initial reference estimates based on online listings and available pack/MRP references checked on 2027-01-02. They must be rechecked against the exact current manufacturer price list and local pharmacy quote before being treated as definitive. They are not live stock prices.

## Data fields
`indicative_price_min`, `indicative_price_max`, `indicative_mrp`, `price_basis_label`, `indicative_price_source_url`, `price_checked_at`, `unit_request_allowed`, `unit_label`, `unit_request_max`, `unit_request_note`.

The database rejects a price range without a source, check date and pack basis. It rejects a unit-request flag on prescription products and caps unit requests at three.
