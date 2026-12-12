"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Search,
  FolderPlus,
  Upload,
  Trash2,
  Folder,
  FileText,
  FileSpreadsheet,
  Image as ImageIcon,
  File as FileIcon,
  Download,
  ChevronRight,
  ArrowLeft,
  Cloud,
  Sparkles,
  HardDrive,
  Menu,
  X,
  Loader2,
} from "lucide-react";
import { BucketSummary, FolderItem, StoredFile } from "@/types/storage";
import { formatBytes, formatDateIndo } from "@/lib/utils";
import { CreateBucketModal } from "./CreateBucketModal";
import { CreateFolderModal } from "./CreateFolderModal";
import { ToastContainer, ToastMessage } from "./Toast";

export function BucketStorageApp() {
  const [buckets, setBuckets] = useState<BucketSummary[]>([]);
  const [totalUsedBytes, setTotalUsedBytes] = useState<number>(0);
  const [selectedBucketId, setSelectedBucketId] = useState<string | null>(null);
  const [activeFolder, setActiveFolder] = useState<{ id: string; name: string } | null>(
    null
  );

  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [files, setFiles] = useState<StoredFile[]>([]);
  const [loadingBuckets, setLoadingBuckets] = useState(true);
  const [loadingContent, setLoadingContent] = useState(false);

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchGlobal, setSearchGlobal] = useState(false);
  const [searchResults, setSearchResults] = useState<StoredFile[]>([]);
  const [searching, setSearching] = useState(false);

  // Drag & Drop + Upload state
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Modals & Mobile Sidebar
  const [isBucketModalOpen, setIsBucketModalOpen] = useState(false);
  const [isFolderModalOpen, setIsFolderModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback((type: "success" | "error", text: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const selectedBucket =
    buckets.find((b) => b.id === selectedBucketId) || null;

  // Fetch all buckets
  const fetchBuckets = useCallback(
    async (preserveSelection = true) => {
      try {
        const res = await fetch("/api/buckets", { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Gagal memuat bucket");

        setBuckets(data.buckets || []);
        setTotalUsedBytes(data.totalUsedBytes || 0);

        if (data.buckets && data.buckets.length > 0) {
          if (!preserveSelection || !selectedBucketId) {
            setSelectedBucketId(data.buckets[0].id);
          } else {
            const stillExists = data.buckets.some(
              (b: BucketSummary) => b.id === selectedBucketId
            );
            if (!stillExists) {
              setSelectedBucketId(data.buckets[0].id);
            }
          }
        } else {
          setSelectedBucketId(null);
          setFolders([]);
          setFiles([]);
        }
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Gagal memuat daftar bucket";
        addToast("error", message);
      } finally {
        setLoadingBuckets(false);
      }
    },
    [selectedBucketId, addToast]
  );

  // Fetch active bucket contents (folders + files)
  const fetchBucketContent = useCallback(
    async (bucketId: string, folderId: string | null) => {
      setLoadingContent(true);
      try {
        const url = folderId
          ? `/api/buckets/${bucketId}?folderId=${encodeURIComponent(folderId)}`
          : `/api/buckets/${bucketId}`;
        const res = await fetch(url, { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Gagal memuat isi bucket");

        setFolders(data.folders || []);
        setFiles(data.files || []);
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Gagal memuat isi bucket";
        addToast("error", message);
      } finally {
        setLoadingContent(false);
      }
    },
    [addToast]
  );

  useEffect(() => {
    fetchBuckets(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selectedBucketId) {
      fetchBucketContent(selectedBucketId, activeFolder?.id || null);
    }
  }, [selectedBucketId, activeFolder, fetchBucketContent]);

  // Search effect
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults([]);
      setSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const params = new URLSearchParams({ q: trimmed });
        if (!searchGlobal && selectedBucketId) {
          params.set("bucketId", selectedBucketId);
        }
        const res = await fetch(`/api/search?${params.toString()}`);
        const data = await res.json();
        if (res.ok) {
          setSearchResults(data.files || []);
        }
      } finally {
        setSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery, searchGlobal, selectedBucketId]);

  // Handlers
  const handleSelectBucket = (bucketId: string) => {
    setSelectedBucketId(bucketId);
    setActiveFolder(null);
    setSearchQuery("");
    setMobileMenuOpen(false);
  };

  const handleCreateBucket = async (name: string, description: string) => {
    const res = await fetch("/api/buckets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, description }),
    });
    const data = await res.json();
    if (!res.ok) {
      addToast("error", data.error || "Gagal membuat bucket.");
      throw new Error(data.error);
    }
    addToast("success", `Bucket "${data.bucket.name}" berhasil dibuat!`);
    await fetchBuckets(true);
    setSelectedBucketId(data.bucket.id);
    setActiveFolder(null);
  };

  const handleDeleteBucket = async () => {
    if (!selectedBucket) return;
    const confirmed = window.confirm(
      `Apakah Anda yakin ingin menghapus "${selectedBucket.name}" beserta seluruh folder dan file di dalamnya?`
    );
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/buckets/${selectedBucket.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menghapus bucket");

      addToast("success", data.message || "Bucket berhasil dihapus.");
      setActiveFolder(null);
      setSelectedBucketId(null);
      await fetchBuckets(false);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Gagal menghapus bucket";
      addToast("error", message);
    }
  };

  const handleCreateFolder = async (folderName: string) => {
    if (!selectedBucketId) return;
    const res = await fetch("/api/folders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bucketId: selectedBucketId,
        name: folderName,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      addToast("error", data.error || "Gagal membuat folder.");
      throw new Error(data.error);
    }
    addToast("success", `Folder "${folderName}" berhasil dibuat!`);
    await Promise.all([
      fetchBucketContent(selectedBucketId, activeFolder?.id || null),
      fetchBuckets(true),
    ]);
  };

  const handleDeleteFolder = async (
    e: React.MouseEvent,
    folder: FolderItem
  ) => {
    e.stopPropagation();
    const confirmed = window.confirm(
      `Hapus folder "${folder.name}" beserta seluruh file di dalamnya?`
    );
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/folders/${folder.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menghapus folder");

      addToast("success", data.message || "Folder dihapus.");
      if (selectedBucketId) {
        await Promise.all([
          fetchBucketContent(selectedBucketId, activeFolder?.id || null),
          fetchBuckets(true),
        ]);
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Gagal menghapus folder";
      addToast("error", message);
    }
  };

  const handleUploadFiles = async (fileList: FileList | File[]) => {
    if (!selectedBucketId) {
      addToast("error", "Pilih atau buat bucket terlebih dahulu sebelum mengunggah file.");
      return;
    }

    const items = Array.from(fileList);
    if (items.length === 0) return;

    setUploading(true);
    let successCount = 0;

    for (const file of items) {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("bucketId", selectedBucketId);
      if (activeFolder?.id) {
        formData.append("folderId", activeFolder.id);
      }

      try {
        const res = await fetch("/api/files/upload", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (!res.ok) {
          addToast("error", data.error || `Gagal mengunggah ${file.name}`);
        } else {
          successCount++;
        }
      } catch {
        addToast("error", `Kesalahan jaringan saat mengunggah ${file.name}`);
      }
    }

    setUploading(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    if (successCount > 0) {
      addToast(
        "success",
        `${successCount} file berhasil diunggah ke ${selectedBucket?.name}${
          activeFolder ? `/${activeFolder.name}` : ""
        }!`
      );
      await Promise.all([
        fetchBucketContent(selectedBucketId, activeFolder?.id || null),
        fetchBuckets(true),
      ]);
    }
  };

  const handleDeleteFile = async (file: StoredFile) => {
    const confirmed = window.confirm(`Hapus file "${file.name}"?`);
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/files/${file.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menghapus file");

      addToast("success", data.message || "File dihapus.");
      if (searchQuery.trim()) {
        setSearchResults((prev) => prev.filter((item) => item.id !== file.id));
      }
      if (selectedBucketId) {
        await Promise.all([
          fetchBucketContent(selectedBucketId, activeFolder?.id || null),
          fetchBuckets(true),
        ]);
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Gagal menghapus file";
      addToast("error", message);
    }
  };

  const handleSeedDefaultBuckets = async () => {
    setSeeding(true);
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal inisialisasi bucket");

      addToast("success", data.message);
      await fetchBuckets(false);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Gagal menyiapkan bucket UAS";
      addToast("error", message);
    } finally {
      setSeeding(false);
    }
  };

  // Drag & drop events
  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const onDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleUploadFiles(e.dataTransfer.files);
    }
  };

  const renderFileBadge = (ext: string) => {
    const upper = ext.toUpperCase();
    if (upper === "PDF") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
          <FileText className="h-3 w-3" /> PDF
        </span>
      );
    }
    if (upper === "DOCX") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
          <FileText className="h-3 w-3" /> DOCX
        </span>
      );
    }
    if (upper === "XLSX") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <FileSpreadsheet className="h-3 w-3" /> XLSX
        </span>
      );
    }
    if (upper === "JPG" || upper === "JPEG") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
          <ImageIcon className="h-3 w-3" /> JPG
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
        <FileIcon className="h-3 w-3" /> {upper}
      </span>
    );
  };

  const currentPathLabel = selectedBucket
    ? activeFolder
      ? `${selectedBucket.name}/${activeFolder.name}/`
      : `${selectedBucket.name}/`
    : "bucket/";

  const isSearchMode = searchQuery.trim().length > 0;

  return (
    <div className="min-h-screen flex bg-[#f6f8f7] text-slate-800">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-72 bg-white border-r border-slate-200/90 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="p-5 border-b border-slate-100">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-[#0d7a5f] text-white flex items-center justify-center shadow-sm">
                <Cloud className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-lg font-extrabold tracking-tight text-slate-900 leading-none">
                  Bucket Storage
                </h1>
                <span className="text-[11px] font-medium text-slate-400">
                  Cloud Object Storage
                </span>
              </div>
            </div>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <button
            onClick={() => setIsBucketModalOpen(true)}
            className="w-full py-2.5 px-4 rounded-xl bg-[#0d7a5f] hover:bg-[#0a634d] text-white font-semibold text-sm transition shadow-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            Buat bucket
          </button>
        </div>

        {/* Bucket List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {loadingBuckets ? (
            <div className="flex items-center justify-center py-10 text-slate-400 text-sm gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Memuat bucket...
            </div>
          ) : buckets.length === 0 ? (
            <div className="text-center py-8 px-3">
              <p className="text-xs text-slate-500 mb-3">
                Belum ada bucket tersedia. Buat manual atau gunakan template 5 bucket UAS.
              </p>
              <button
                onClick={handleSeedDefaultBuckets}
                disabled={seeding}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 text-[#0d7a5f] border border-emerald-200 text-xs font-semibold hover:bg-emerald-100 transition disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {seeding ? "Menyiapkan..." : "Buat 5 Bucket UAS"}
              </button>
            </div>
          ) : (
            buckets.map((bucket) => {
              const isActive = bucket.id === selectedBucketId;
              return (
                <button
                  key={bucket.id}
                  onClick={() => handleSelectBucket(bucket.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm transition text-left ${
                    isActive
                      ? "bg-[#e6f4f1] text-[#0d7a5f] font-semibold"
                      : "text-slate-600 hover:bg-slate-100/80 font-medium"
                  }`}
                >
                  <span className="truncate pr-2 font-mono text-[13px]">
                    {bucket.name}
                  </span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${
                      isActive
                        ? "bg-[#0d7a5f]/15 text-[#0d7a5f] font-bold"
                        : "text-slate-400"
                    }`}
                  >
                    {bucket.totalItems}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {/* Bottom Storage Summary */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/70 space-y-2.5">
          <div className="flex items-center gap-2 text-xs text-slate-600 font-medium">
            <HardDrive className="h-3.5 w-3.5 text-[#0d7a5f] shrink-0" />
            <span>
              Total terpakai:{" "}
              <strong className="text-slate-900">
                {formatBytes(totalUsedBytes)}
              </strong>{" "}
              di <strong className="text-slate-900">{buckets.length}</strong>{" "}
              bucket
            </span>
          </div>

          {buckets.length > 0 && buckets.length < 5 && (
            <button
              onClick={handleSeedDefaultBuckets}
              disabled={seeding}
              className="w-full py-1.5 px-3 rounded-lg border border-emerald-200 bg-white text-[#0d7a5f] hover:bg-emerald-50 text-xs font-semibold transition flex items-center justify-center gap-1.5"
            >
              <Sparkles className="h-3 w-3" />
              {seeding ? "Menyiapkan..." : "Lengkapi 5 Bucket UAS"}
            </button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Top Header Toolbar */}
        <header className="bg-white border-b border-slate-200/90 px-4 sm:px-7 py-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3.5">
            {/* Left: Mobile Trigger + Bucket Breadcrumb */}
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
                aria-label="Buka menu bucket"
              >
                <Menu className="h-5 w-5" />
              </button>

              {selectedBucket ? (
                <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                  <button
                    onClick={() => {
                      setActiveFolder(null);
                      setSearchQuery("");
                    }}
                    className={`text-lg font-extrabold font-mono tracking-tight truncate transition ${
                      activeFolder
                        ? "text-slate-500 hover:text-[#0d7a5f]"
                        : "text-[#0d7a5f]"
                    }`}
                  >
                    {selectedBucket.name}
                  </button>

                  {activeFolder && (
                    <>
                      <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
                      <span className="text-lg font-extrabold text-[#0d7a5f] truncate">
                        {activeFolder.name}
                      </span>
                    </>
                  )}

                  {selectedBucket.description && !activeFolder && (
                    <span className="hidden xl:inline-block ml-2 text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-500 font-medium">
                      {selectedBucket.description}
                    </span>
                  )}
                </div>
              ) : (
                <span className="text-base font-bold text-slate-500">
                  Pilih atau buat bucket baru
                </span>
              )}
            </div>

            {/* Right: Search + Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Search Box */}
              <div className="relative flex-1 sm:flex-initial sm:w-64">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama..."
                  className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-[#0d7a5f] focus:outline-none focus:ring-2 focus:ring-[#0d7a5f]/15 transition"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label="Hapus pencarian"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {selectedBucket && (
                <>
                  {!activeFolder && (
                    <button
                      onClick={() => setIsFolderModalOpen(true)}
                      className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <FolderPlus className="h-4 w-4 text-slate-500" />
                      <span>Folder baru</span>
                    </button>
                  )}

                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept=".pdf,.docx,.xlsx,.jpg,.jpeg"
                    onChange={(e) => {
                      if (e.target.files) {
                        handleUploadFiles(e.target.files);
                      }
                    }}
                    className="hidden"
                  />

                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="px-4 py-2 rounded-xl bg-[#0d7a5f] hover:bg-[#0a634d] text-white text-sm font-semibold transition shadow-sm flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                  >
                    {uploading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                    <span>{uploading ? "Mengunggah..." : "Unggah file"}</span>
                  </button>

                  <button
                    onClick={handleDeleteBucket}
                    className="px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50/40 hover:bg-rose-50 text-rose-600 text-sm font-semibold transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Hapus bucket</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Workspace Body */}
        <div className="flex-1 p-4 sm:p-7 max-w-6xl w-full mx-auto space-y-5">
          {!selectedBucket && !loadingBuckets ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-4 shadow-xs">
              <div className="h-14 w-14 rounded-2xl bg-emerald-50 text-[#0d7a5f] flex items-center justify-center mx-auto">
                <Cloud className="h-7 w-7" />
              </div>
              <div className="max-w-md mx-auto space-y-1.5">
                <h2 className="text-lg font-bold text-slate-900">
                  Selamat Datang di Cloud Bucket Storage
                </h2>
                <p className="text-sm text-slate-500">
                  Mulai dengan membuat 5 bucket standar institusi pendidikan (
                  <code className="text-xs font-mono text-[#0d7a5f]">
                    bucket-akademik, bucket-dosen, bucket-materi,
                    bucket-administrasi, bucket-arsip
                  </code>
                  ).
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  onClick={() => setIsBucketModalOpen(true)}
                  className="px-5 py-2.5 rounded-xl bg-[#0d7a5f] hover:bg-[#0a634d] text-white text-sm font-semibold transition shadow-sm"
                >
                  + Buat Bucket Manual
                </button>
                <button
                  onClick={handleSeedDefaultBuckets}
                  disabled={seeding}
                  className="px-5 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50/80 hover:bg-emerald-100 text-[#0d7a5f] text-sm font-semibold transition flex items-center gap-2"
                >
                  <Sparkles className="h-4 w-4" />
                  {seeding
                    ? "Membuat 5 Bucket..."
                    : "Otomatis Buat 5 Bucket & Folder UAS"}
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Active Folder Back Bar */}
              {activeFolder && !isSearchMode && (
                <div className="flex items-center justify-between bg-white px-4 py-2.5 rounded-xl border border-slate-200/80">
                  <button
                    onClick={() => setActiveFolder(null)}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0d7a5f] hover:underline"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Kembali ke root {selectedBucket?.name}
                  </button>
                  <span className="text-xs text-slate-400 font-mono">
                    /{selectedBucket?.name}/{activeFolder.name}
                  </span>
                </div>
              )}

              {/* Drag and Drop Zone */}
              {selectedBucket && !isSearchMode && (
                <div
                  onDragOver={onDragOver}
                  onDragLeave={onDragLeave}
                  onDrop={onDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`rounded-2xl border-2 border-dashed px-6 py-5 text-center transition cursor-pointer ${
                    isDragging
                      ? "border-[#0d7a5f] bg-emerald-50/90 scale-[1.005]"
                      : "border-slate-300/90 bg-white/70 hover:border-[#0d7a5f]/60 hover:bg-white"
                  }`}
                >
                  <p className="text-sm text-slate-600">
                    Seret file ke sini untuk mengunggah ke{" "}
                    <strong className="font-mono text-slate-900">
                      {currentPathLabel}
                    </strong>
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Format didukung: <strong>PDF, DOCX, XLSX, JPG</strong>{" "}
                    (atau klik area ini untuk memilih file)
                  </p>
                </div>
              )}

              {/* Search Mode View */}
              {isSearchMode ? (
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                  <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-semibold text-slate-700">
                      Hasil pencarian untuk{" "}
                      <span className="text-[#0d7a5f]">
                        &ldquo;{searchQuery}&rdquo;
                      </span>{" "}
                      ({searchResults.length} dokumen ditemukan)
                    </div>
                    <div className="flex items-center gap-1.5 text-xs">
                      <button
                        onClick={() => setSearchGlobal(false)}
                        className={`px-2.5 py-1 rounded-lg font-semibold transition ${
                          !searchGlobal
                            ? "bg-[#0d7a5f] text-white"
                            : "bg-slate-200/70 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        Bucket ini
                      </button>
                      <button
                        onClick={() => setSearchGlobal(true)}
                        className={`px-2.5 py-1 rounded-lg font-semibold transition ${
                          searchGlobal
                            ? "bg-[#0d7a5f] text-white"
                            : "bg-slate-200/70 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        Semua bucket
                      </button>
                    </div>
                  </div>

                  {searching ? (
                    <div className="py-12 text-center text-sm text-slate-400 flex items-center justify-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Mencari dokumen...
                    </div>
                  ) : searchResults.length === 0 ? (
                    <div className="py-12 text-center text-sm text-slate-500">
                      Tidak ada dokumen yang cocok dengan kata kunci{" "}
                      <strong>&ldquo;{searchQuery}&rdquo;</strong>.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {searchResults.map((file) => (
                        <div
                          key={file.id}
                          className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/80 transition"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-2.5 flex-wrap">
                              {renderFileBadge(file.extension)}
                              <span className="text-sm font-semibold text-slate-900 truncate">
                                {file.name}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-xs text-slate-500 flex-wrap">
                              <span className="font-mono px-2 py-0.5 rounded bg-emerald-50 text-[#0d7a5f] font-medium">
                                {file.bucketName}
                                {file.folderName ? ` / ${file.folderName}` : " /"}
                              </span>
                              <span>•</span>
                              <span>{formatBytes(file.size)}</span>
                              <span>•</span>
                              <span>{formatDateIndo(file.createdAt)}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <a
                              href={`/api/files/${file.id}/download`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 transition"
                            >
                              <Download className="h-3.5 w-3.5" />
                              Buka
                            </a>
                            <button
                              onClick={() => handleDeleteFile(file)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                              title="Hapus file"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : loadingContent ? (
                <div className="bg-white rounded-2xl border border-slate-200 py-14 text-center text-sm text-slate-400 flex items-center justify-center gap-2">
                  <Loader2 className="h-5 w-5 animate-spin text-[#0d7a5f]" />
                  Memuat isi penyimpanan...
                </div>
              ) : folders.length === 0 && files.length === 0 ? (
                /* Empty State matching UAS screenshot */
                <div className="bg-white rounded-2xl border border-slate-200/90 py-12 px-6 text-center shadow-xs">
                  <p className="text-sm text-slate-500">
                    Folder ini kosong. Unggah file atau buat folder baru.
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Folder Grid */}
                  {folders.length > 0 && (
                    <div className="space-y-2.5">
                      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1">
                        Folder ({folders.length})
                      </h2>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {folders.map((folder) => (
                          <div
                            key={folder.id}
                            onClick={() =>
                              setActiveFolder({
                                id: folder.id,
                                name: folder.name,
                              })
                            }
                            className="group bg-white rounded-xl border border-slate-200/90 hover:border-[#0d7a5f]/50 p-4 flex items-center justify-between gap-3 cursor-pointer transition shadow-2xs hover:shadow-sm"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-500 border border-amber-200/70 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                                <Folder className="h-5 w-5 fill-amber-400/30" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-slate-800 truncate group-hover:text-[#0d7a5f] transition">
                                  {folder.name}
                                </p>
                                <p className="text-xs text-slate-400">
                                  {folder.fileCount} file •{" "}
                                  {formatBytes(folder.totalSize)}
                                </p>
                              </div>
                            </div>

                            <button
                              onClick={(e) => handleDeleteFolder(e, folder)}
                              className="p-1.5 rounded-lg text-slate-300 hover:text-rose-600 hover:bg-rose-50 opacity-0 group-hover:opacity-100 transition"
                              title="Hapus folder"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Files List */}
                  {files.length > 0 && (
                    <div className="space-y-2.5">
                      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1">
                        Dokumen Tersimpan ({files.length})
                      </h2>
                      <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs">
                        <div className="divide-y divide-slate-100">
                          {files.map((file) => (
                            <div
                              key={file.id}
                              className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/80 transition"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                {renderFileBadge(file.extension)}
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-slate-900 truncate">
                                    {file.name}
                                  </p>
                                  <p className="text-xs text-slate-400">
                                    {formatBytes(file.size)} • Diunggah{" "}
                                    {formatDateIndo(file.createdAt)}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <a
                                  href={`/api/files/${file.id}/download`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 transition"
                                >
                                  <Download className="h-3.5 w-3.5" />
                                  Buka / Unduh
                                </a>
                                <button
                                  onClick={() => handleDeleteFile(file)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                                  title="Hapus file"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* Modals */}
      <CreateBucketModal
        isOpen={isBucketModalOpen}
        existingNames={buckets.map((b) => b.name)}
        onClose={() => setIsBucketModalOpen(false)}
        onCreated={handleCreateBucket}
      />

      {selectedBucket && (
        <CreateFolderModal
          isOpen={isFolderModalOpen}
          bucketName={selectedBucket.name}
          existingFolders={folders.map((f) => f.name)}
          onClose={() => setIsFolderModalOpen(false)}
          onCreated={handleCreateFolder}
        />
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
