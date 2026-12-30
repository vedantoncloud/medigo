import { useState } from 'react';
import { supabase } from '../../lib/supabase';

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

export const PrescriptionUpload = ({ orderId }: { orderId: string }) => {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');

  const handleUpload = async () => {
    if (!file) {
      setMessage('Choose a PDF or image of your prescription first.');
      return;
    }
    if (!ALLOWED_TYPES.includes(file.type) || file.size > MAX_FILE_SIZE) {
      setMessage('Use a PDF, JPG, PNG or WebP file up to 10 MB.');
      return;
    }

    setUploading(true);
    setMessage('');
    const extension = file.name.split('.').pop()?.toLowerCase() || 'bin';
    const filePath = `${orderId}/${crypto.randomUUID()}.${extension}`;

    try {
      const { error: uploadError } = await supabase.storage
        .from('prescriptions')
        .upload(filePath, file, { upsert: false, contentType: file.type });
      if (uploadError) throw uploadError;

      const { error: dbError } = await supabase
        .from('prescriptions')
        .insert({ order_id: orderId, file_path: filePath, status: 'pending' });
      if (dbError) {
        await supabase.storage.from('prescriptions').remove([filePath]);
        throw dbError;
      }
      setMessage('Prescription uploaded securely. A pharmacy must review it before dispensing.');
      setFile(null);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <section className="p-5 bg-white border border-gray-200 rounded-2xl">
      <h3 className="font-bold mb-2">Upload prescription</h3>
      <p className="text-sm text-gray-500 mb-4">PDF, JPG, PNG or WebP · Maximum 10 MB. Stored in private pharmacy-review storage.</p>
      <input
        type="file"
        accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
        onChange={(event) => setFile(event.target.files?.[0] || null)}
        className="block w-full text-sm"
      />
      <button onClick={handleUpload} disabled={uploading || !file} className="mt-4 bg-primary text-white px-4 py-2 rounded-lg disabled:opacity-50">
        {uploading ? 'Uploading…' : 'Upload securely'}
      </button>
      {message && <p role="status" className="mt-3 text-sm text-gray-600">{message}</p>}
    </section>
  );
};
