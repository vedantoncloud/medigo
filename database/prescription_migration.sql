-- Prescription Policies
-- folder: {order_id}/{file_name}

-- SELECT: Customers own order OR Pharmacy assigned to order
DROP POLICY IF EXISTS "Customers can view their prescriptions" ON prescriptions;
CREATE POLICY "Customers can view their prescriptions" ON prescriptions FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.orders WHERE id = order_id AND customer_id = auth.uid())
);

CREATE POLICY "Pharmacies can view assigned prescriptions" ON prescriptions FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.orders WHERE id = order_id AND pharmacy_id = auth.uid())
);

-- INSERT: Only Customer owning order AND order status requires prescription
DROP POLICY IF EXISTS "Customers can upload prescriptions" ON prescriptions;
CREATE POLICY "Customers can upload prescriptions" ON prescriptions FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.orders WHERE id = order_id AND customer_id = auth.uid() AND status = 'prescription_required')
);

-- UPDATE (Pharmacy Review): Only Pharmacy assigned to order
DROP POLICY IF EXISTS "Pharmacies can update assigned prescriptions" ON prescriptions;
CREATE POLICY "Pharmacies can update assigned prescriptions" ON prescriptions FOR UPDATE USING (
  EXISTS (SELECT 1 FROM public.orders WHERE id = order_id AND pharmacy_id = auth.uid())
);
