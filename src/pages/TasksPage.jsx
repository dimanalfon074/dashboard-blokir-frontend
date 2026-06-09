import { useEffect, useMemo, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
// Set worker dari CDN — jika offline, akan error di console tapi PDF masih bisa di-download
// Untuk production offline, copy file worker ke public folder
pdfjsLib.GlobalWorkerOptions.workerSrc = 
    'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
import toast from 'react-hot-toast';
import { formatDate } from '../utils/formatDate';
import api from '../api/api';
import {
    Search, MessageSquare, X, Loader2, RefreshCw,
    FileText, Download, AlertCircle, ZoomIn, ZoomOut, RotateCw
} from 'lucide-react';

const STATUS_OPTIONS = ['belum dikerjakan', 'dalam proses', 'selesai'];

const URGENCY_CONFIG = {
    1:  { label: 'Aman',    bg: '#f0fdf4', text: '#15803d', bar: '#22c55e' },
    2:  { label: 'Aman',    bg: '#f0fdf4', text: '#15803d', bar: '#22c55e' },
    3:  { label: 'Aman',    bg: '#f0fdf4', text: '#15803d', bar: '#22c55e' },
    4:  { label: 'Waspada', bg: '#fefce8', text: '#854d0e', bar: '#eab308' },
    5:  { label: 'Waspada', bg: '#fefce8', text: '#854d0e', bar: '#eab308' },
    6:  { label: 'Waspada', bg: '#fefce8', text: '#854d0e', bar: '#f97316' },
    7:  { label: 'Urgent',  bg: '#fff7ed', text: '#c2410c', bar: '#f97316' },
    8:  { label: 'Urgent',  bg: '#fff7ed', text: '#c2410c', bar: '#ef4444' },
    9:  { label: 'Kritis',  bg: '#fef2f2', text: '#b91c1c', bar: '#ef4444' },
    10: { label: 'Overdue', bg: '#fee2e2', text: '#7f1d1d', bar: '#b91c1c' },
};

// ===== MODAL CATATAN =====
function CatatanModal({ task, onClose, onSave }) {
    const [catatan, setCatatan] = useState(task.catatan || '');
    const [saving, setSaving] = useState(false);

    async function handleSave() {
        setSaving(true);
        await onSave(task.id, task.pegawai, task.status, catatan);
        setSaving(false);
        onClose();
    }

    return (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
                <div className="flex items-center justify-between p-5 border-b border-slate-100">
                    <div>
                        <h3 className="font-semibold text-slate-800">Catatan Tugas</h3>
                        <p className="text-xs text-slate-500 mt-0.5">{task.no_nd}</p>
                    </div>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition p-1 rounded-lg hover:bg-slate-100">
                        <X size={20} />
                    </button>
                </div>
                <div className="p-5">
                    <p className="text-sm text-slate-600 mb-3 line-clamp-2">{task.perihal}</p>
                    <textarea
                        className="w-full border border-slate-200 rounded-xl p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-400 h-32"
                        placeholder="Tambahkan catatan pengerjaan, kendala, atau informasi penting..."
                        value={catatan}
                        onChange={e => setCatatan(e.target.value)}
                        autoFocus
                    />
                </div>
                <div className="flex gap-3 px-5 pb-5">
                    <button onClick={onClose}
                        className="flex-1 border border-slate-200 text-slate-600 py-2.5 rounded-xl text-sm font-medium hover:bg-slate-50 transition">
                        Batal
                    </button>
                    <button onClick={handleSave} disabled={saving}
                        className="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-2.5 rounded-xl text-sm font-medium transition flex items-center justify-center gap-2">
                        {saving && <Loader2 size={14} className="animate-spin" />}
                        Simpan
                    </button>
                </div>
            </div>
        </div>
    );
}

// ===== MODAL DOKUMEN PDF =====

// ── PdfRenderer: render PDF ke canvas pakai PDF.js ─────────────────────────
// Mengapa PDF.js bukan <embed>/<iframe>?
//   Browser modern menolak menampilkan blob: URL di <embed>/<iframe> karena
//   Content Security Policy. PDF.js me-render halaman langsung ke <canvas>
//   sehingga tidak bergantung pada PDF viewer bawaan browser sama sekali.
function PdfRenderer({ data, onLoad, onError }) {
    const containerRef = useRef(null);
    const [rendering, setRendering] = useState(true);

    useEffect(() => {
        if (!data || !containerRef.current) return;
        const container = containerRef.current;
        container.innerHTML = '';

        // new Uint8Array(data) = format yang paling compatible dengan PDF.js
        // data.slice(0) kadang gagal di beberapa versi karena ownership transfer ArrayBuffer
        const uint8 = new Uint8Array(data);

        pdfjsLib.getDocument({ data: uint8 }).promise
            .then(async (pdfDoc) => {
                onLoad(pdfDoc.numPages);

                for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
                    const page = await pdfDoc.getPage(pageNum);

                    // clientWidth bisa 0 saat pertama mount — fallback ke 700
                    const containerWidth = Math.max(container.clientWidth - 32, 700);
                    const unscaled       = page.getViewport({ scale: 1 });
                    const scale          = Math.min(containerWidth / unscaled.width, 2.0);
                    const viewport       = page.getViewport({ scale });

                    const canvas  = document.createElement('canvas');
                    const ctx     = canvas.getContext('2d');
                    canvas.width  = viewport.width;
                    canvas.height = viewport.height;
                    canvas.style.cssText =
                        'display:block;width:100%;margin:0 0 10px;border-radius:4px;box-shadow:0 2px 8px rgba(0,0,0,.12)';

                    container.appendChild(canvas);
                    await page.render({ canvasContext: ctx, viewport }).promise;

                    // Tampilkan setelah halaman pertama selesai
                    if (pageNum === 1) setRendering(false);
                }
            })
            .catch(err => onError(err.message));
    }, [data]);

    return (
        <div className="h-full relative">
            {rendering && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-slate-500 bg-slate-100 z-10">
                    <Loader2 size={32} className="animate-spin text-blue-500" />
                    <p className="text-sm font-medium">Merender dokumen...</p>
                </div>
            )}
            <div
                ref={containerRef}
                className="h-full overflow-y-auto px-4 py-4"
                style={{ display: rendering ? 'none' : 'block' }}
            />
        </div>
    );
}

function DokumenModal({ task, onClose }) {
    const [status, setStatus]     = useState('loading');
    const [errMsg, setErrMsg]     = useState('');
    const [pdfData, setPdfData]   = useState(null);   // ArrayBuffer → ke PdfRenderer
    const [blobUrl, setBlobUrl]   = useState(null);   // blob URL → hanya untuk download
    const [numPages, setNumPages] = useState(0);

    useEffect(() => {
        let url = null;
        const token = localStorage.getItem('app_token');
        const base  = import.meta.env.VITE_API_URL
            ? `${import.meta.env.VITE_API_URL}/api`
            : '/api';

        fetch(`${base}/tasks/${task.id}/dokumen`, {
            headers: { Authorization: `Bearer ${token}` }
        })
        .then(async res => {
            if (!res.ok) {
                const body = await res.json().catch(() => ({}));
                throw new Error(body.error || `HTTP ${res.status}`);
            }
            // Ambil sebagai ArrayBuffer — format yang dipakai PDF.js
            return res.arrayBuffer();
        })
        .then(buffer => {
            // Blob URL hanya untuk tombol Unduh
            const blob = new Blob([buffer], { type: 'application/pdf' });
            url = URL.createObjectURL(blob);
            setBlobUrl(url);
            // Kirim raw buffer ke PDF.js renderer
            setPdfData(buffer);
        })
        .catch(err => {
            setErrMsg(err.message);
            setStatus('error');
        });

        return () => { if (url) URL.revokeObjectURL(url); };
    }, [task.id]);

    function handleDownload() {
        if (!blobUrl) return;
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = `${task.no_nd || 'dokumen'}.pdf`.replace(/[/\\?%*:|"<>]/g, '-');
        a.click();
    }

    return (
        <div
            className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
            onClick={e => e.target === e.currentTarget && onClose()}
        >
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl flex flex-col"
                style={{ height: 'min(90vh, 900px)' }}>

                {/* ── Header ── */}
                <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-100 flex-shrink-0">
                    <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center flex-shrink-0">
                        <FileText size={18} className="text-blue-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="font-semibold text-slate-800 text-sm truncate">{task.no_nd || 'Dokumen'}</p>
                        <p className="text-xs text-slate-500 truncate">
                            {task.perihal}
                            {numPages > 0 && (
                                <span className="ml-2 text-slate-400 font-normal">· {numPages} halaman</span>
                            )}
                        </p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                        {blobUrl && (
                            <button onClick={handleDownload}
                                className="flex items-center gap-1.5 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium px-3 py-2 rounded-xl transition">
                                <Download size={14} />
                                Unduh
                            </button>
                        )}
                        <button onClick={onClose}
                            className="flex items-center gap-1.5 text-xs bg-red-50 hover:bg-red-100 text-red-600 font-medium px-3 py-2 rounded-xl transition">
                            <X size={14} />
                            Tutup
                        </button>
                    </div>
                </div>

                {/* ── Konten ── */}
                <div className="flex-1 overflow-hidden rounded-b-2xl bg-slate-100">

                    {/* Fase 1: fetch sedang berjalan, belum ada data sama sekali */}
                    {!pdfData && status !== 'error' && (
                        <div className="h-full flex flex-col items-center justify-center gap-3 text-slate-500">
                            <Loader2 size={36} className="animate-spin text-blue-500" />
                            <p className="text-sm font-medium">Mengambil dokumen...</p>
                            <p className="text-xs text-slate-400">Menghubungi server Nadine</p>
                        </div>
                    )}

                    {/* Fase error */}
                    {status === 'error' && (
                        <div className="h-full flex flex-col items-center justify-center gap-4 p-8">
                            <div className="w-16 h-16 rounded-2xl bg-red-50 flex items-center justify-center">
                                <AlertCircle size={30} className="text-red-400" />
                            </div>
                            <div className="text-center">
                                <p className="font-semibold text-slate-700 mb-1">Dokumen tidak dapat dimuat</p>
                                <p className="text-sm text-slate-500 max-w-sm">{errMsg}</p>
                            </div>
                            <button onClick={onClose}
                                className="mt-2 px-5 py-2.5 bg-slate-800 text-white text-sm font-medium rounded-xl hover:bg-slate-700 transition">
                                Tutup
                            </button>
                        </div>
                    )}

                    {/* Fase 2: data sudah ada, serahkan ke PdfRenderer */}
                    {pdfData && (
                        <PdfRenderer
                            data={pdfData}
                            onLoad={(n) => { setNumPages(n); setStatus('ok'); }}
                            onError={(msg) => { setErrMsg(msg); setStatus('error'); }}
                        />
                    )}
                </div>
            </div>
        </div>
    );
}

// ===== URGENCY COMPONENTS =====
function UrgencyBadge({ level }) {
    const cfg = URGENCY_CONFIG[level] || URGENCY_CONFIG[1];
    return (
        <span className="px-2.5 py-1 rounded-full text-xs font-semibold"
            style={{ background: cfg.bg, color: cfg.text }}>
            {cfg.label}
        </span>
    );
}

function UrgencyBar({ level }) {
    const cfg = URGENCY_CONFIG[level] || URGENCY_CONFIG[1];
    return (
        <div className="flex items-center gap-2">
            <div className="flex-1 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                <div className="h-full rounded-full transition-all"
                    style={{ width: `${level * 10}%`, background: cfg.bar }} />
            </div>
            <UrgencyBadge level={level} />
        </div>
    );
}

function TombolDokumen({ task, onClick }) {
    if (!task.path_konsep) {
        return <span className="text-xs text-slate-300 italic">Tidak ada</span>;
    }
    return (
        <button
            onClick={() => onClick(task)}
            className="flex items-center gap-1.5 text-xs bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 px-2.5 py-1.5 rounded-lg transition font-medium"
        >
            <FileText size={13} />
            Preview
        </button>
    );
}

// ===== MAIN PAGE =====
export default function TasksPage() {
    const [tasks, setTasks]                 = useState([]);
    const [pegawaiList, setPegawaiList]     = useState([]);
    const [search, setSearch]               = useState('');
    const [filterStatus, setFilterStatus]   = useState('');
    const [filterPegawai, setFilterPegawai] = useState('');
    const [lastRefresh, setLastRefresh]     = useState(null);
    const [loading, setLoading]             = useState(true);
    const [catatanTask, setCatatanTask]     = useState(null);
    const [dokumenTask, setDokumenTask]     = useState(null);

    async function loadData() {
        try {
            const [taskRes, pegawaiRes] = await Promise.all([
                api.get('/tasks'),
                api.get('/pegawai')
            ]);
            setTasks(taskRes.data);
            setPegawaiList(pegawaiRes.data);
            setLastRefresh(new Date().toLocaleTimeString('id-ID'));
        } catch {
            toast.error('Gagal mengambil data');
        } finally {
            setLoading(false);
        }
    }

    async function updateTask(id, pegawai, status, catatan) {
        try {
            toast.loading('Menyimpan...', { id: 'update-task' });
            await api.put(`/tasks/${id}`, { pegawai, status, catatan });
            toast.success('Berhasil disimpan', { id: 'update-task' });
            loadData();
        } catch (error) {
            toast.error(error.response?.data?.error || 'Gagal update', { id: 'update-task' });
        }
    }

    useEffect(() => {
        loadData();
        const interval = setInterval(loadData, 30000);
        return () => clearInterval(interval);
    }, []);

    const filteredTasks = useMemo(() => {
        return tasks.filter(task => {
            const q = search.toLowerCase();
            const matchSearch  = !search  || task.perihal?.toLowerCase().includes(q) || task.no_nd?.toLowerCase().includes(q);
            const matchStatus  = !filterStatus  || task.status  === filterStatus;
            const matchPegawai = !filterPegawai || task.pegawai === filterPegawai;
            return matchSearch && matchStatus && matchPegawai;
        });
    }, [tasks, search, filterStatus, filterPegawai]);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-[60vh] gap-3 text-slate-500">
                <Loader2 size={24} className="animate-spin" />
                <span>Memuat tugas...</span>
            </div>
        );
    }

    return (
        <div className="space-y-5 fade-in">
            {catatanTask && (
                <CatatanModal task={catatanTask} onClose={() => setCatatanTask(null)} onSave={updateTask} />
            )}
            {dokumenTask && (
                <DokumenModal task={dokumenTask} onClose={() => setDokumenTask(null)} />
            )}

            {/* HEADER */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Daftar Tugas</h1>
                    <p className="text-sm text-slate-500 mt-0.5">
                        {filteredTasks.length} tugas aktif
                        {lastRefresh && <span className="ml-2 text-slate-400">· {lastRefresh}</span>}
                    </p>
                </div>
                <button onClick={loadData}
                    className="flex items-center gap-2 text-slate-500 hover:text-slate-700 text-sm border border-slate-200 bg-white px-3 py-2 rounded-xl transition">
                    <RefreshCw size={14} />
                    Refresh
                </button>
            </div>

            {/* FILTER */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="relative">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input type="text" placeholder="Cari No ND atau perihal..."
                            value={search} onChange={e => setSearch(e.target.value)}
                            className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
                    </div>
                    <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
                        className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
                        <option value="">Semua Status</option>
                        {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <select value={filterPegawai} onChange={e => setFilterPegawai(e.target.value)}
                        className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
                        <option value="">Semua Pegawai</option>
                        {pegawaiList.filter(p => p !== 'Belum ada').map(p => (
                            <option key={p} value={p}>{p}</option>
                        ))}
                    </select>
                </div>
            </div>

            {/* MOBILE CARDS */}
            <div className="flex flex-col gap-4 lg:hidden">
                {filteredTasks.length === 0 && (
                    <div className="bg-white rounded-2xl p-10 text-center text-slate-400 border border-slate-200">
                        Tidak ada tugas
                    </div>
                )}
                {filteredTasks.map(task => {
                    const cfg = URGENCY_CONFIG[task.urgency_level] || URGENCY_CONFIG[1];
                    return (
                        <div key={task.id}
                            className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
                            style={{ borderLeftWidth: '4px', borderLeftColor: cfg.bar }}>
                            <div className="p-4">
                                <div className="flex items-start justify-between gap-2 mb-2">
                                    <div>
                                        <span className="font-mono text-xs font-semibold text-slate-700">{task.no_nd}</span>
                                        <div className="text-xs text-slate-400 mt-0.5">{formatDate(task.tanggal_kirim)}</div>
                                    </div>
                                    <UrgencyBadge level={task.urgency_level} />
                                </div>
                                <p className="text-sm text-slate-700 leading-relaxed mb-3">{task.perihal}</p>
                                {task.catatan && (
                                    <div className="bg-amber-50 border border-amber-100 rounded-xl px-3 py-2 text-xs text-amber-700 mb-3">
                                        📝 {task.catatan}
                                    </div>
                                )}
                                <UrgencyBar level={task.urgency_level} />
                            </div>
                            <div className="px-4 pb-4 grid grid-cols-2 gap-2">
                                <select value={task.pegawai}
                                    onChange={e => updateTask(task.id, e.target.value, task.status, task.catatan)}
                                    className="border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none">
                                    {pegawaiList.map(p => <option key={p} value={p}>{p}</option>)}
                                </select>
                                <select value={task.status}
                                    onChange={e => updateTask(task.id, task.pegawai, e.target.value, task.catatan)}
                                    className="border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none">
                                    {STATUS_OPTIONS.map(s => (
                                        <option key={s} value={s}
                                            disabled={task.pegawai === 'Belum ada' && s !== 'belum dikerjakan'}>{s}</option>
                                    ))}
                                </select>
                                <button onClick={() => setCatatanTask(task)}
                                    className="flex items-center justify-center gap-2 text-xs text-slate-500 border border-slate-200 rounded-xl py-2 hover:bg-slate-50 transition">
                                    <MessageSquare size={13} />
                                    {task.catatan ? 'Edit Catatan' : 'Tambah Catatan'}
                                </button>
                                <div className="flex items-center justify-center">
                                    <TombolDokumen task={task} onClick={setDokumenTask} />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* DESKTOP TABLE */}
            <div className="hidden lg:block bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="bg-slate-800 text-white text-left">
                            <th className="px-4 py-3.5 font-medium">No ND</th>
                            <th className="px-4 py-3.5 font-medium">Perihal</th>
                            <th className="px-4 py-3.5 font-medium">Tanggal</th>
                            <th className="px-4 py-3.5 font-medium">Urgensi</th>
                            <th className="px-4 py-3.5 font-medium">Pegawai</th>
                            <th className="px-4 py-3.5 font-medium">Status</th>
                            <th className="px-4 py-3.5 font-medium">Catatan</th>
                            <th className="px-4 py-3.5 font-medium">Dokumen</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredTasks.length === 0 && (
                            <tr>
                                <td colSpan={8} className="text-center py-12 text-slate-400">
                                    Tidak ada tugas yang sesuai filter
                                </td>
                            </tr>
                        )}
                        {filteredTasks.map(task => {
                            const cfg = URGENCY_CONFIG[task.urgency_level] || URGENCY_CONFIG[1];
                            return (
                                <tr key={task.id}
                                    className="border-t border-slate-100 hover:bg-slate-50 transition-colors"
                                    style={{ borderLeftWidth: '3px', borderLeftColor: cfg.bar }}>
                                    <td className="px-4 py-3.5">
                                        <span className="font-mono text-xs font-semibold text-slate-700">{task.no_nd}</span>
                                    </td>
                                    <td className="px-4 py-3.5 max-w-[360px]">
                                        <div className="text-slate-700 text-sm leading-relaxed">{task.perihal}</div>
                                    </td>
                                    <td className="px-4 py-3.5 whitespace-nowrap text-slate-500 text-xs">
                                        {formatDate(task.tanggal_kirim)}
                                    </td>
                                    <td className="px-4 py-3.5 min-w-[140px]">
                                        <UrgencyBar level={task.urgency_level} />
                                    </td>
                                    <td className="px-4 py-3.5">
                                        <select value={task.pegawai}
                                            onChange={e => updateTask(task.id, e.target.value, task.status, task.catatan)}
                                            className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-400">
                                            {pegawaiList.map(p => <option key={p} value={p}>{p}</option>)}
                                        </select>
                                    </td>
                                    <td className="px-4 py-3.5">
                                        <select value={task.status}
                                            onChange={e => updateTask(task.id, task.pegawai, e.target.value, task.catatan)}
                                            className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-400">
                                            {STATUS_OPTIONS.map(s => (
                                                <option key={s} value={s}
                                                    disabled={task.pegawai === 'Belum ada' && s !== 'belum dikerjakan'}>{s}</option>
                                            ))}
                                        </select>
                                    </td>
                                    <td className="px-4 py-3.5">
                                        <button onClick={() => setCatatanTask(task)}
                                            title={task.catatan || 'Tambah catatan'}
                                            className={`flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg transition ${
                                                task.catatan
                                                    ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                                    : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'
                                            }`}>
                                            <MessageSquare size={13} />
                                            {task.catatan ? 'Ada catatan' : 'Tambah'}
                                        </button>
                                    </td>
                                    <td className="px-4 py-3.5">
                                        <TombolDokumen task={task} onClick={setDokumenTask} />
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}