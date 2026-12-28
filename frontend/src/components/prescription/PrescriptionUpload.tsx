import React, { useState } from 'react';
import { supabase } from '../../lib/supabase';

export const PrescriptionUpload = ({ orderId }: { orderId: string }) => {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);

    const fileExt = file.name.split('.').pop();
    const fileName = `${orderId}.${fileExt}`;
    const filePath = `prescriptions/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('prescriptions')
      .upload(filePath, file, { upsert: true });

    if (uploadError) {
      alert(uploadError.message);
    } else {
      const { error: dbError } = await supabase
        .from('prescriptions')
        .insert({ order_id: orderId, file_url: filePath });
      if (dbError) alert(dbError.message);
      else alert('Prescription uploaded successfully');
    }
    setUploading(false);
  };

  return (
    <div className="p-4 border rounded-xl">
      <h3 className="font-bold mb-4">Upload Prescription</h3>
      <input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} />
      <button
        onClick={handleUpload}
        disabled={uploading}
        className="mt-4 bg-primary text-white px-4 py-2 rounded-lg"
      >
        {uploading ? 'Uploading...' : 'Upload'}
      </button>
    </div>
  );
};
