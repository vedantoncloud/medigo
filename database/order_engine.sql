-- Corrected Idempotency Table
CREATE TABLE IF NOT EXISTS public.order_submissions (
  idempotency_key uuid PRIMARY KEY,
  customer_id uuid NOT NULL REFERENCES public.profiles(id),
  order_id uuid NOT NULL UNIQUE REFERENCES public.orders(id),
  request_hash text NOT NULL, -- To detect payload mismatch
  created_at timestamp with time zone DEFAULT now()
);

-- Corrected Order Engine
CREATE OR REPLACE FUNCTION public.create_order(
  p_customer_id uuid,
  p_pharmacy_id uuid,
  p_items jsonb,
  p_idempotency_key uuid
) RETURNS uuid AS $$
DECLARE
  v_order_id uuid;
  v_item jsonb;
  v_medicine RECORD;
  v_total_amount decimal := 0;
  v_req_prescription boolean := false;
  v_request_hash text;
  v_existing_id uuid;
BEGIN
  -- 1. Authorization & Input Validation
  IF auth.uid() IS DISTINCT FROM p_customer_id THEN RAISE EXCEPTION 'Unauthorized'; END IF;
  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN RAISE EXCEPTION 'Empty items'; END IF;

  v_request_hash := md5(p_items::text);

  -- 2. Concurrency-Safe Idempotency
  SELECT order_id INTO v_existing_id FROM public.order_submissions WHERE idempotency_key = p_idempotency_key;
  IF FOUND THEN
    IF (SELECT request_hash FROM public.order_submissions WHERE idempotency_key = p_idempotency_key) != v_request_hash THEN
      RAISE EXCEPTION 'Idempotency key reused with different payload';
    END IF;
    RETURN v_existing_id;
  END IF;

  -- 3. Pharmacy Validation
  IF NOT EXISTS (SELECT 1 FROM public.pharmacies WHERE id = p_pharmacy_id AND is_verified = true) THEN
    RAISE EXCEPTION 'Invalid or unverified pharmacy';
  END IF;

  -- 4. Calculate total & validate inventory (FOR UPDATE to lock rows)
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    IF (v_item->>'quantity')::int <= 0 THEN RAISE EXCEPTION 'Invalid quantity'; END IF;

    SELECT * INTO v_medicine FROM public.medicines WHERE id = (v_item->>'medicine_id')::uuid FOR SHARE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Invalid medicine'; END IF;

    v_total_amount := v_total_amount + (v_medicine.price * (v_item->>'quantity')::int);
    v_req_prescription := v_req_prescription OR v_medicine.requires_prescription;

    UPDATE public.pharmacy_inventory
    SET stock_quantity = stock_quantity - (v_item->>'quantity')::int
    WHERE pharmacy_id = p_pharmacy_id AND medicine_id = v_medicine.id
    AND stock_quantity >= (v_item->>'quantity')::int AND is_available = true;

    IF NOT FOUND THEN RAISE EXCEPTION 'Insufficient stock'; END IF;
  END LOOP;

  -- 5. Create Order & Idempotency Record
  INSERT INTO public.orders (customer_id, pharmacy_id, total_amount, status)
  VALUES (p_customer_id, p_pharmacy_id, v_total_amount,
          CASE WHEN v_req_prescription THEN 'prescription_required' ELSE 'requested' END)
  RETURNING id INTO v_order_id;

  INSERT INTO public.order_submissions (idempotency_key, customer_id, order_id, request_hash)
  VALUES (p_idempotency_key, p_customer_id, v_order_id, v_request_hash);

  -- Insert order items
  INSERT INTO public.order_items (order_id, medicine_id, quantity, price)
  SELECT v_order_id, (value->>'medicine_id')::uuid, (value->>'quantity')::int, (SELECT price FROM public.medicines WHERE id = (value->>'medicine_id')::uuid)
  FROM jsonb_array_elements(p_items);

  INSERT INTO public.order_events (order_id, status, actor_id, comment)
  VALUES (v_order_id, 'requested', p_customer_id, 'Order placed');

  RETURN v_order_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';
