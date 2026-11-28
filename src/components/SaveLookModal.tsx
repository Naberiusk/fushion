import React, { useState } from 'react';
import { X } from 'lucide-react';

interface SaveLookModalProps {
  isOpen: boolean;
  defaultName: string;
  onClose: () => void;
  onSave: (name: string, occasion: string, note: string) => void;
}

const OCCASIONS = [
  'ไปทำงาน / ประชุม',
  'คาเฟ่ / วันหยุด',
  'ออกเดท / ดินเนอร์',
  'เที่ยวต่างประเทศ / อากาศหนาว',
  'สตรีท / เดินเมือง',
];

export const SaveLookModal: React.FC<SaveLookModalProps> = ({
  isOpen,
  defaultName,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState(defaultName);
  const [occasion, setOccasion] = useState(OCCASIONS[1]);
  const [note, setNote] = useState('');

  React.useEffect(() => {
    if (isOpen) {
      setName(defaultName);
      setNote('');
    }
  }, [isOpen, defaultName]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim() || 'ชุดแมตช์ประจำวัน';
    onSave(trimmed, occasion, note.trim());
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#161615]/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-look-title"
    >
      <div className="bg-white border border-[#161615]/25 rounded-[2px] w-full max-w-md shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E7E3DA] bg-[#FCFBF8] flex items-center justify-between">
          <div>
            <p className="font-serif text-[10px] tracking-widest text-[#B8332A]">
              スタイルを保存
            </p>
            <h2 id="save-look-title" className="font-serif text-base font-semibold text-[#161615]">
              บันทึกลุคลงสมุดลุค
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="w-8 h-8 rounded-[2px] flex items-center justify-center text-[#78746C] hover:text-[#161615] hover:bg-[#F4F1EA]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label
              htmlFor="look-name-input"
              className="block text-xs font-medium text-[#262523] mb-1.5"
            >
              ชื่อลุค
            </label>
            <input
              id="look-name-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="เช่น ลุคคาเฟ่วันเสาร์ โทนเขียวมะกอก"
              required
              className="w-full px-3 py-2 text-sm border border-[#D4CFC4] rounded-[2px] focus:outline-none focus:border-[#161615]"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-[#262523] mb-1.5">
              โอกาสที่ใส่
            </span>
            <div className="flex flex-wrap gap-1.5">
              {OCCASIONS.map((occ) => (
                <button
                  key={occ}
                  type="button"
                  onClick={() => setOccasion(occ)}
                  className={`px-2.5 py-1.5 text-xs rounded-[2px] border transition-colors ${
                    occasion === occ
                      ? 'bg-[#161615] text-white border-[#161615] font-medium'
                      : 'bg-[#FAF9F5] text-[#4A4843] border-[#E4E0D7] hover:border-[#161615]'
                  }`}
                >
                  {occ}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="look-note-input"
              className="block text-xs font-medium text-[#262523] mb-1.5"
            >
              โน้ตเพิ่มเติม (ไม่บังคับ)
            </label>
            <textarea
              id="look-note-input"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="เช่น พับขากางเกงขึ้น 1 ทบให้เห็นถุงเท้าสีงาช้าง"
              className="w-full px-3 py-2 text-sm border border-[#D4CFC4] rounded-[2px] focus:outline-none focus:border-[#161615] resize-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-[#5C5953] hover:bg-[#F4F1EA] rounded-[2px] transition-colors"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-[#161615] hover:bg-[#B8332A] rounded-[2px] transition-colors"
            >
              บันทึกลุค
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
