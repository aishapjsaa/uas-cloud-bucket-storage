"use client";

import { useState } from "react";
import { X, FolderPlus, Sparkles } from "lucide-react";

const FOLDER_PRESETS: Record<string, string[]> = {
  "bucket-akademik": [
    "Data_Mahasiswa",
    "Data Nilai",
    "Kartu_Rencana_Studi",
    "Transkrip_Nilai",
  ],
  "bucket-dosen": ["Data Dosen", "RPS", "Materi_Pengajaran"],
  "bucket-materi": ["Slide_Perkuliahan", "Modul_Praktikum", "Referensi_Ebook"],
  "bucket-administrasi": ["Surat_Keputusan", "Jadwal_Ujian", "Berita_Acara"],
  "bucket-arsip": ["Arsip_Kurikulum", "Data_Alumni", "Dokumentasi_Akademik"],
};

export function CreateFolderModal({
  isOpen,
  bucketName,
  existingFolders,
  onClose,
  onCreated,
}: {
  isOpen: boolean;
  bucketName: string;
  existingFolders: string[];
  onClose: () => void;
  onCreated: (name: string) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const suggestions = (FOLDER_PRESETS[bucketName] || []).filter(
    (f) => !existingFolders.includes(f)
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || submitting) return;
    setSubmitting(true);
    try {
      await onCreated(name.trim());
      setName("");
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
              <FolderPlus className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Folder Baru</h3>
              <p className="text-xs text-slate-500">
                Di dalam <span className="font-mono font-semibold text-[#0d7a5f]">{bucketName}/</span>
              </p>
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
              Nama Folder <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="contoh: Data_Mahasiswa"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0d7a5f] focus:outline-none focus:ring-2 focus:ring-[#0d7a5f]/20"
              required
              autoFocus
            />
          </div>

          {suggestions.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-500 flex items-center gap-1 mb-2">
                <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                Struktur Folder Rekomendasi ({bucketName}):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {suggestions.map((folder) => (
                  <button
                    key={folder}
                    type="button"
                    onClick={() => setName(folder)}
                    className="text-xs px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50/70 text-[#0d7a5f] hover:bg-emerald-100 transition font-medium"
                  >
                    + {folder}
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
              {submitting ? "Membuat..." : "Simpan Folder"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
