
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { FileEntry, VendorGroup } from './types';
import { parseFilenames } from './geminiService';
import { VendorCard } from './components/VendorCard';
import JSZip from 'jszip';

const App: React.FC = () => {
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isDownloadingZip, setIsDownloadingZip] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [progress, setProgress] = useState<{current: number, total: number, lastFile?: string} | null>(null);
  const [error, setError] = useState<{title: string, message: string} | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const handleReset = () => {
    if (confirm("Hapus sesi ini dan mulai dari awal?")) {
      setFiles([]);
      setError(null);
      setProgress(null);
    }
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'VendorSnap - AI File Organizer',
          text: 'Rapiin folder berantakan pake AI. Cobain deh!',
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        alert("Link aplikasi berhasil disalin!");
      }
    } catch (e) {
      console.log("Sharing failed", e);
    }
  };

  const processSelectedFiles = async (selectedFiles: FileList | null) => {
    if (!selectedFiles || selectedFiles.length === 0) return;

    const fileList = Array.from(selectedFiles) as File[];
    const newFiles: FileEntry[] = fileList.map((file, idx) => ({
      id: `${file.name}-${idx}-${Date.now()}`,
      name: file.name,
      size: file.size,
      type: file.type,
      vendor: 'Analisa AI...',
      originalFile: file,
    }));

    setFiles(newFiles);
    setIsAnalyzing(true);
    setError(null);

    try {
      const chunkSize = 35;
      const mapping: Record<string, string> = {};
      
      for (let i = 0; i < newFiles.length; i += chunkSize) {
        const chunk = newFiles.slice(i, i + chunkSize).map(f => f.name);
        const chunkMapping = await parseFilenames(chunk);
        Object.assign(mapping, chunkMapping);
      }
      
      setFiles(prev => prev.map(f => ({
        ...f,
        vendor: mapping[f.name] || 'Lain-lain'
      })));
    } catch (err) {
      setError({
        title: "Koneksi Sibuk",
        message: "Server AI sedang penuh atau koneksi Anda terganggu. Silakan coba lagi."
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const vendorGroups = useMemo(() => {
    const groups: Record<string, FileEntry[]> = {};
    files.forEach(file => {
      const vendorName = file.vendor;
      if (!groups[vendorName]) {
        groups[vendorName] = [];
      }
      groups[vendorName].push(file);
    });

    return Object.entries(groups).map(([vendorName, files]) => ({
      vendorName,
      files,
    })).sort((a, b) => b.files.length - a.files.length);
  }, [files]);

  const downloadVendorZip = async (group: VendorGroup) => {
    try {
      setIsDownloadingZip(true);
      const zip = new JSZip();
      const folderName = group.vendorName.replace(/[\\/:*?"<>|]/g, "_").trim() || "Vendor";
      
      group.files.forEach(fileEntry => {
        zip.file(fileEntry.name, fileEntry.originalFile);
      });

      const content = await zip.generateAsync({ type: "blob" });
      triggerDownload(content, `VENDORSNAP_${folderName.toUpperCase()}.zip`);
    } catch (err: any) {
      setError({ title: "Gagal Mengunduh", message: err.message });
    } finally {
      setIsDownloadingZip(false);
    }
  };

  const downloadAllAsZip = async () => {
    try {
      setIsDownloadingZip(true);
      const zip = new JSZip();
      let processedCount = 0;
      const totalCount = files.length;

      for (const group of vendorGroups) {
        const folderName = group.vendorName.replace(/[\\/:*?"<>|]/g, "_").trim() || "Lainnya";
        const vendorFolder = zip.folder(folderName);
        
        for (const fileEntry of group.files) {
          setProgress({ current: processedCount, total: totalCount, lastFile: fileEntry.name });
          vendorFolder?.file(fileEntry.name, fileEntry.originalFile);
          processedCount++;
        }
      }

      const content = await zip.generateAsync({ type: "blob" });
      triggerDownload(content, `VENDORSNAP_FINAL_${new Date().getTime()}.zip`);
    } catch (err: any) {
      setError({ title: "Gagal Zip", message: err.message });
    } finally {
      setIsDownloadingZip(false);
      setProgress(null);
    }
  };

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }, 200);
  };

  return (
    <div className="min-h-screen">
      {/* Universal Header */}
      <header className="glass border-b border-slate-200 sticky top-0 z-[100]">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <div className="hidden sm:block">
              <h1 className="text-lg font-black tracking-tighter text-slate-900 leading-none">VENDORSNAP</h1>
              <span className="text-[9px] font-black text-indigo-500 uppercase tracking-widest bg-indigo-50 px-1.5 py-0.5 rounded ml-0.5">AI POWERED</span>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setShowGuide(true)}
              className="flex items-center gap-2 px-4 py-2 text-xs font-black text-slate-500 hover:text-indigo-600 transition-all uppercase tracking-widest border border-slate-200 rounded-xl hover:border-indigo-100"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              <span>Panduan Hosting</span>
            </button>
            <button onClick={handleShare} className="p-3 text-slate-400 hover:text-indigo-600 transition-colors" title="Bagikan">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 100-2.684 3 3 0 000 2.684zm0 12.684a3 3 0 100-2.684 3 3 0 000 2.684z" />
              </svg>
            </button>
            <button onClick={() => folderInputRef.current?.click()} className="bg-indigo-600 text-white px-5 py-2.5 rounded-xl text-xs font-black hover:bg-indigo-700 transition-all shadow-md active:scale-95 uppercase tracking-wider">
              Pilih Folder
            </button>
          </div>
        </div>
      </header>

      {/* Deploy Guide Modal */}
      {showGuide && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowGuide(false)}></div>
          <div className="relative bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-10">
              <div className="flex justify-between items-start mb-8">
                <div>
                  <h3 className="text-3xl font-black text-slate-900 tracking-tight">Cara Pakai & Hosting</h3>
                  <p className="text-slate-500 font-medium">Bawa aplikasi ini ke GitHub agar bisa diakses semua orang.</p>
                </div>
                <button onClick={() => setShowGuide(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg>
                </button>
              </div>

              <div className="space-y-6">
                {[
                  { step: 1, title: "Siapkan File Lokal", desc: "Buat folder di PC Anda. Copy-paste kode dari chat ini ke file dengan nama yang sama (App.tsx, index.html, dll)." },
                  { step: 2, title: "Upload ke GitHub", desc: "Buat Repository baru di GitHub, lalu tarik (drag & drop) semua file tadi ke halaman upload GitHub." },
                  { step: 3, title: "Hubungkan ke Vercel", desc: "Buka Vercel.com, login dengan GitHub, lalu import repository Anda. Klik Deploy!" },
                  { step: 4, title: "Selesai!", desc: "Anda akan dapat link (contoh: vendorsnap.vercel.app) yang bisa dibuka siapa saja." }
                ].map((item) => (
                  <div key={item.step} className="flex gap-6 items-start group">
                    <div className="w-10 h-10 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 font-black flex-shrink-0 group-hover:bg-indigo-600 group-hover:text-white transition-all">
                      {item.step}
                    </div>
                    <div>
                      <h4 className="font-black text-slate-900 uppercase text-xs tracking-widest mb-1">{item.title}</h4>
                      <p className="text-sm text-slate-500 font-medium leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <button 
                onClick={() => setShowGuide(false)}
                className="w-full mt-10 py-5 bg-slate-900 text-white font-black rounded-2xl uppercase tracking-[0.2em] text-xs hover:bg-black transition-all"
              >
                Saya Mengerti
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-6 py-12">
        <input type="file" multiple className="hidden" ref={fileInputRef} onChange={(e) => processSelectedFiles(e.target.files)} />
        <input type="file" multiple {...{webkitdirectory: "", directory: ""}} className="hidden" ref={folderInputRef} onChange={(e) => processSelectedFiles(e.target.files)} />

        {files.length === 0 ? (
          <div className="max-w-4xl mx-auto">
            <div className="text-center py-20 relative">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-64 bg-indigo-200/20 blur-[100px] -z-10 rounded-full"></div>
              
              <div className="mb-12 relative inline-block">
                <div className="w-40 h-40 bg-white rounded-[3rem] shadow-2xl flex items-center justify-center text-indigo-600 animate-float border border-slate-100">
                  <svg className="w-20 h-20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                </div>
              </div>
              
              <h2 className="text-5xl md:text-7xl font-black text-slate-900 mb-8 tracking-tighter leading-[0.9]">
                Beresin Folder <br/> <span className="text-indigo-600">Gak Pake Lama.</span>
              </h2>
              <p className="text-slate-500 font-medium text-xl md:text-2xl mb-12 max-w-2xl mx-auto leading-relaxed">
                Sortir ribuan invoice, dokumen, dan file campur aduk ke dalam folder per-vendor secara otomatis dengan tenaga AI.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-5 justify-center">
                <button onClick={() => folderInputRef.current?.click()} className="px-12 py-6 bg-slate-900 text-white font-black text-lg rounded-[2rem] shadow-2xl hover:bg-black transition-all hover:-translate-y-1 active:scale-95 uppercase tracking-widest">
                  Mulai Sortir Folder
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-12 pb-24 border-t border-slate-200 pt-16">
               <div className="space-y-4">
                 <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm text-indigo-600 border border-slate-100">
                   <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
                 </div>
                 <h4 className="font-black text-slate-900 text-lg">Super Cepat</h4>
                 <p className="text-slate-500 text-sm font-medium leading-relaxed">Sortir 100+ file dalam hitungan detik. Gak perlu lagi manual pindahin satu-satu.</p>
               </div>
               <div className="space-y-4">
                 <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm text-indigo-600 border border-slate-100">
                   <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"/></svg>
                 </div>
                 <h4 className="font-black text-slate-900 text-lg">AI Pintar</h4>
                 <p className="text-slate-500 text-sm font-medium leading-relaxed">AI Gemini bisa ngenalin nama vendor bahkan kalo format nama filenya beda-beda.</p>
               </div>
               <div className="space-y-4">
                 <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm text-indigo-600 border border-slate-100">
                   <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>
                 </div>
                 <h4 className="font-black text-slate-900 text-lg">Privasi Aman</h4>
                 <p className="text-slate-500 text-sm font-medium leading-relaxed">Isi file Anda tidak pernah dibaca. AI hanya melihat nama filenya saja.</p>
               </div>
            </div>
          </div>
        ) : (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-500">
            <div className="flex flex-col md:flex-row gap-6 items-center justify-between bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm">
              <div className="flex items-center gap-10">
                <div className="flex flex-col">
                  <span className="text-4xl font-black text-slate-900">{files.length}</span>
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Total Dokumen</span>
                </div>
                <div className="w-px h-10 bg-slate-100"></div>
                <div className="flex flex-col">
                  <span className="text-4xl font-black text-indigo-600">{vendorGroups.length}</span>
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Kelompok Vendor</span>
                </div>
              </div>
              
              <div className="flex items-center gap-4">
                {isAnalyzing && (
                  <div className="flex items-center gap-3 bg-indigo-50 px-6 py-3 rounded-full border border-indigo-100 text-indigo-600 text-[10px] font-black uppercase tracking-widest animate-pulse">
                    AI Menganalisa...
                  </div>
                )}
                <button onClick={handleReset} className="px-6 py-3 text-xs font-black text-slate-400 hover:text-red-500 transition-colors uppercase tracking-widest">
                  Reset Semua
                </button>
              </div>
            </div>

            {error && (
              <div className="p-6 bg-red-50 border border-red-100 rounded-3xl text-red-800 flex items-center gap-4">
                <span className="text-2xl">⚠️</span>
                <div>
                  <h4 className="font-black uppercase text-xs tracking-widest">{error.title}</h4>
                  <p className="text-sm font-medium">{error.message}</p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {vendorGroups.map((group) => (
                <VendorCard key={group.vendorName} group={group} onDownloadZip={downloadVendorZip} />
              ))}
            </div>
          </div>
        )}
      </main>

      {files.length > 0 && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 w-full max-w-4xl px-4 z-[110]">
          <div className="bg-slate-900/95 backdrop-blur-3xl rounded-[3rem] p-6 md:p-8 shadow-[0_40px_80px_-20px_rgba(0,0,0,0.6)] border border-white/10 flex flex-col gap-6">
            
            {(isDownloadingZip) && (
              <div className="w-full space-y-3">
                <div className="flex justify-between text-[10px] font-black text-indigo-400 uppercase tracking-widest">
                  <span className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-indigo-500 rounded-full animate-ping"></div>
                    Membuat ZIP: {progress?.lastFile || 'Processing...'}
                  </span>
                  <span>{progress ? `${Math.round((progress.current / progress.total) * 100)}%` : '0%'}</span>
                </div>
                <div className="w-full h-2.5 bg-white/5 rounded-full overflow-hidden p-0.5">
                  <div className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-300 rounded-full shadow-[0_0_10px_rgba(99,102,241,0.5)]" style={{ width: `${progress ? (progress.current / progress.total) * 100 : 0}%` }}></div>
                </div>
              </div>
            )}

            <button
              onClick={downloadAllAsZip}
              disabled={isAnalyzing || isDownloadingZip}
              className="w-full flex items-center justify-center gap-4 px-12 py-6 bg-indigo-600 text-white rounded-[2rem] font-black text-sm md:text-base uppercase tracking-[0.2em] hover:bg-indigo-500 transition-all shadow-2xl shadow-indigo-500/40 disabled:opacity-50 active:scale-95 group"
            >
              <svg className="w-6 h-6 group-hover:scale-125 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              <span>Download Hasil Sortir (.ZIP)</span>
            </button>
          </div>
        </div>
      )}

      <footer className="py-20 text-center opacity-40">
        <p className="text-xs font-black uppercase tracking-[0.3em] text-slate-500">© 2024 VENDORSNAP | AI ORGANIZER</p>
      </footer>
    </div>
  );
};

export default App;
