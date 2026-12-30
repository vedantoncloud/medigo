import { useState } from 'react';
import { supabase } from '../../lib/supabase';

export const PrescriptionReview = ({ orderId, prescriptionId }: { orderId: string; prescriptionId: string }) => {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const handleDecision = async (decision: 'verified' | 'rejected') => {
    if (decision === 'rejected' && !reason.trim()) {
      setMessage('A rejection reason is required.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      const { error } = await supabase.rpc('review_prescription', {
        p_prescription_id: prescriptionId,
        p_decision: decision,
        p_rejection_reason: decision === 'rejected' ? reason.trim() : null,
      });
      if (error) throw error;
      setMessage(decision === 'verified' ? 'Prescription verified.' : 'Prescription rejected with reason.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Review could not be saved.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="p-5 bg-white rounded-2xl border border-gray-200">
      <h3 className="font-bold text-lg mb-2">Prescription review</h3>
      <p className="text-sm text-gray-500 mb-4">Order {orderId}. Review the prescription in the secure pharmacy workspace before making a decision.</p>
      <textarea
        className="w-full p-3 border border-gray-200 rounded-xl mb-3"
        placeholder="Reason (required when rejecting)"
        value={reason}
        onChange={(event) => setReason(event.target.value)}
      />
      <div className="flex flex-wrap gap-3">
        <button disabled={busy} onClick={() => handleDecision('verified')} className="bg-primary text-white px-4 py-2 rounded-lg disabled:opacity-50">Verify</button>
        <button disabled={busy} onClick={() => handleDecision('rejected')} className="bg-red-700 text-white px-4 py-2 rounded-lg disabled:opacity-50">Reject</button>
      </div>
      {message && <p role="status" className="mt-3 text-sm text-gray-600">{message}</p>}
    </section>
  );
};
