# Medicine availability interest requests

## Customer experience
- Signed-in customers can save one open interest request per exact catalogue medicine.
- Customers can view the request state on the product detail page and cancel their own open request.
- The interface explicitly states that this is an interest request, not a stock confirmation or notification subscription.

## Security
- The table stores only customer ID, medicine ID, request status and timestamps; it does not copy customer email, phone, prescription or symptom data.
- RLS is enabled.
- Customers can read and cancel only their own open requests.
- Inserts require the authenticated user's profile role to be customer and the referenced medicine to be active.
- Only admins can update status; anonymous access is revoked.
- A partial unique index prevents duplicate open requests for the same customer and medicine.

## Operational limitation
This is an availability-interest capture foundation. It does not yet send email, SMS, push or WhatsApp alerts, and it does not read verified pharmacy inventory. Do not market it as a live Notify Me service until stock matching, pharmacy-side queue handling, notification consent/channel, delivery logs, unsubscribe controls and end-to-end tests are implemented.
