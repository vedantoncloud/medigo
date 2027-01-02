# Pharmacy incoming order line items

The pharmacy workspace now displays the medicine lines attached to each incoming order:
- Catalogue medicine name and strength (when the linked catalogue record exists).
- Quantity requested.
- Line amount calculated from the stored unit price and quantity.

## Access control
The query is restricted to order IDs already returned by the pharmacy-scoped `orders` query. The existing `order_items_read_participants` RLS policy independently restricts rows to the customer, assigned pharmacy or administrator.

## Scope
This is read-only visibility. It does not reserve stock, alter order quantities, calculate substitutions, change prices, or change order status. Those actions require a separately verified transaction and fulfilment workflow.
