import React, { useState } from 'react';
import { supabase } from '../../lib/supabase';

export const PrescriptionReview = ({ orderId, prescriptionId }: { orderId: string, prescriptionId: string }) => {
  const [reason, setReason] = useState('');

  const handleDecision = async (status: 'verified' | 'rejected') => {
    const { error } = await supabase
      .from('prescriptions')
      .update({
        status,
        rejection_reason: status === 'rejected' ? reason : null,
        reviewer_id: (await supabase.auth.getUser()).data.user?.id,
        reviewed_at: new Date().toISOString()
      })
      .eq('id', prescriptionId);

    if (error) alert(error.message);
    else alert(`Prescription ${status}`);
  };

  return (
    <div className="p-6 bg-white rounded-xl border">
      <h3 className="font-bold text-lg mb-4">Review Prescription</h3>
      <textarea
        className="w-full p-2 border rounded-lg mb-4"
        placeholder="Reason (required for rejection)"
        onChange={(e) => setReason(e.target.value)}
      />
      <div className="flex gap-4">
        <button onClick={() => handleDecision('verified')} className="bg-green-600 text-white px-4 py-2 rounded-lg">Approve</button>
        <button onClick={() => handleDecision('rejected')} className="bg-red-600 text-white px-4 py-2 rounded-lg">Reject</button>
      </div>
    </div>
  );
};
