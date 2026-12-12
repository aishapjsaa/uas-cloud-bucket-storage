"use client";

import { useState } from "react";
import { X, Database, Sparkles } from "lucide-react";

const SUGGESTED_BUCKETS = [
  { name: "bucket-akademik", desc: "Penyimpanan data mahasiswa" },
  { name: "bucket-dosen", desc: "Penyimpanan data dosen" },
  { name: "bucket-materi", desc: "Penyimpanan materi perkuliahan" },
  { name: "bucket-administrasi", desc: "Dokumen administrasi" },
  { name: "bucket-arsip", desc: "Penyimpanan arsip akademik" },
];

export function CreateBucketModal({
  isOpen,
  existingNames,
  onClose,
  onCreated,
}: {
  isOpen: boolean;
  existingNames: string[];
  onClose: () => void;
  onCreated: (name: string, description: string) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const availableSuggestions = SUGGESTED_BUCKETS.filter(
    (s) => !existingNames.includes(s.name)
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || submitting) return;
    setSubmitting(true);
    try {
      await onCreated(name.trim().toLowerCase(), description.trim());
      setName("");
      setDescription("");
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-emerald-100 text-[#0d7a5f] flex items-center justify-center">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Buat Bucket Baru</h3>
              <p className="text-xs text-slate-500">Kontainer penyimpanan objek cloud</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Nama Bucket <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value.toLowerCase().replace(/\s+/g, "-"))}
              placeholder="contoh: bucket-akademik"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono text-slate-900 focus:border-[#0d7a5f] focus:outline-none focus:ring-2 focus:ring-[#0d7a5f]/20"
              required
              autoFocus
            />
            <p className="text-xs text-slate-500 mt-1">
              Gunakan huruf kecil, angka, dan tanda hubung (-).
            </p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Fungsi / Deskripsi Bucket
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="contoh: Penyimpanan data mahasiswa"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0d7a5f] focus:outline-none focus:ring-2 focus:ring-[#0d7a5f]/20"
            />
          </div>

          {availableSuggestions.length > 0 && (
            <div className="pt-1">
              <p className="text-xs font-semibold text-slate-500 flex items-center gap-1 mb-2">
                <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                Rekomendasi Nama Bucket UAS:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {availableSuggestions.map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => {
                      setName(item.name);
                      setDescription(item.desc);
                    }}
                    className="text-xs font-mono px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50/70 text-[#0d7a5f] hover:bg-emerald-100 transition"
                  >
                    + {item.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting || !name.trim()}
              className="px-5 py-2 rounded-xl bg-[#0d7a5f] text-white text-sm font-semibold hover:bg-[#0a634d] disabled:opacity-50 transition shadow-sm"
            >
              {submitting ? "Menyimpan..." : "Buat Bucket"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
