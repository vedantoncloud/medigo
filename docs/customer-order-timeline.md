# Customer order timeline

## Scope
The customer account page now expands each order into a chronological status timeline. It reads the existing `orders` and `order_events` tables; no new order status model or migration is introduced.

## Privacy
- The order query is scoped to the authenticated customer's own customer_id.
- The event query is scoped to the IDs of those returned orders.
- Existing `order_events_read_participants` RLS policy restricts event rows to order participants and administrators.
- Customer-facing UI intentionally displays only status and timestamp. Internal event comments and actor IDs are not exposed.

## Live refresh
The account subscribes to changes on the customer's own orders and to order event changes. RLS continues to govern which event rows the signed-in user can read.

## Fallback
If an order has no event rows yet, the UI shows its current order status and the order's updated/created timestamp as a single fallback entry. This is not represented as a complete historical timeline.

## Not included
This is a customer visibility feature only. It does not create orders, change statuses, assign delivery ETAs, send SMS/email/push notifications, or enable checkout. Actual fulfilment remains dependent on verified pharmacy operations and launch gates.
