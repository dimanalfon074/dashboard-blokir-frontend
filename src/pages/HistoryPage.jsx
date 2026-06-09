import { useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import { formatDate } from '../utils/formatDate';
import { saveAs } from 'file-saver';
import api from '../api/api';
import dayjs from 'dayjs';
import { Search, Download, Loader2 } from 'lucide-react';

// Hitung apakah selesai tepat waktu atau terlambat
function getDeadlineStatus(tanggalKirim, selesaiPada) {
    if (!selesaiPada || !tanggalKirim) return null;
    const start = dayjs(tanggalKirim);
    // Hitung 3 hari kerja
    let deadline = start;
    let added = 0;
    while (added < 3) {
        deadline = deadline.add(1, 'day');
        const d = deadline.day();
        if (d !== 0 && d !== 6) added++;
    }
    const selesai = dayjs(selesaiPada);
    return selesai.isAfter(deadline) ? 'terlambat' : 'tepat waktu';
}

export default function HistoryPage() {
    const [history, setHistory] = useState([]);
    const [pegawaiList, setPegawaiList] = useState([]);
    const [search, setSearch] = useState('');
    const [filterPegawai, setFilterPegawai] = useState('');
    const [filterDeadline, setFilterDeadline] = useState('');
    const [loading, setLoading] = useState(true);

    async function loadHistory() {
        try {
            const [historyRes, pegawaiRes] = await Promise.all([
                api.get('/history'),
                api.get('/pegawai')
            ]);
            setHistory(historyRes.data);
            setPegawaiList(pegawaiRes.data.filter(p => p !== 'Belum ada'));
        } catch (error) {
            console.log(error);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => { loadHistory(); }, []);

    const filteredHistory = useMemo(() => {
        return history.filter(item => {
            const q = search.toLowerCase();
            const matchSearch = !search ||
                item.perihal?.toLowerCase().includes(q) ||
                item.no_nd?.toLowerCase().includes(q);
            const matchPegawai = !filterPegawai || item.pegawai === filterPegawai;
            const status = getDeadlineStatus(item.tanggal_kirim, item.selesai_pada);
            const matchDeadline = !filterDeadline || status === filterDeadline;
            return matchSearch && matchPegawai && matchDeadline;
        });
    }, [history, search, filterPegawai, filterDeadline]);

    function exportExcel() {
        const exportData = filteredHistory.map(item => ({
            'No ND': item.no_nd,
            'Perihal': item.perihal,
            'Tanggal Kirim': formatDate(item.tanggal_kirim),
            'Pegawai': item.pegawai,
            'Selesai Pada': formatDate(item.selesai_pada),
            'Status Deadline': getDeadlineStatus(item.tanggal_kirim, item.selesai_pada) === 'terlambat' ? 'Terlambat' : 'Tepat Waktu',
            'Catatan': item.catatan || ''
        }));
        const worksheet = XLSX.utils.json_to_sheet(exportData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Riwayat');
        const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
        saveAs(new Blob([excelBuffer], { type: 'application/octet-stream' }), 'riwayat_tugas.xlsx');
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center h-[60vh] gap-3 text-slate-500">
                <Loader2 size={24} className="animate-spin" />
                <span>Memuat riwayat...</span>
            </div>
        );
    }

    return (
        <div className="space-y-5 fade-in">
            {/* HEADER */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Riwayat</h1>
                    <p className="text-sm text-slate-500 mt-0.5">
                        {filteredHistory.length} tugas selesai
                    </p>
                </div>
                <button
                    onClick={exportExcel}
                    className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition"
                >
                    <Download size={16} />
                    Export Excel
                </button>
            </div>

            {/* FILTER */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="relative">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Cari No ND atau perihal..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                        />
                    </div>
                    <select
                        value={filterPegawai}
                        onChange={e => setFilterPegawai(e.target.value)}
                        className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                    >
                        <option value="">Semua Pegawai</option>
                        {pegawaiList.map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                    <select
                        value={filterDeadline}
                        onChange={e => setFilterDeadline(e.target.value)}
                        className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                    >
                        <option value="">Semua Status Deadline</option>
                        <option value="tepat waktu">Tepat Waktu</option>
                        <option value="terlambat">Terlambat</option>
                    </select>
                </div>
            </div>

            {/* MOBILE CARDS */}
            <div className="flex flex-col gap-4 lg:hidden">
                {filteredHistory.length === 0 && (
                    <div className="bg-white rounded-2xl p-10 text-center text-slate-400 border border-slate-200">
                        Tidak ada riwayat
                    </div>
                )}
                {filteredHistory.map(item => {
                    const dlStatus = getDeadlineStatus(item.tanggal_kirim, item.selesai_pada);
                    return (
                        <div key={item.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
                            <div className="flex items-start justify-between gap-2 mb-2">
                                <div>
                                    <span className="font-mono text-xs font-semibold text-slate-700">{item.no_nd}</span>
                                    <div className="text-xs text-slate-400 mt-0.5">{formatDate(item.tanggal_kirim)}</div>
                                </div>
                                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold flex-shrink-0 ${
                                    dlStatus === 'terlambat'
                                        ? 'bg-red-100 text-red-700'
                                        : 'bg-green-100 text-green-700'
                                }`}>
                                    {dlStatus === 'terlambat' ? 'Terlambat' : 'Tepat Waktu'}
                                </span>
                            </div>
                            <p className="text-sm text-slate-700 leading-relaxed mb-3">{item.perihal}</p>
                            {item.catatan && (
                                <div className="bg-amber-50 border border-amber-100 rounded-xl px-3 py-2 text-xs text-amber-700 mb-3">
                                    📝 {item.catatan}
                                </div>
                            )}
                            <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
                                <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full font-medium">{item.pegawai}</span>
                                <span>Selesai: <strong className="text-slate-700">{formatDate(item.selesai_pada)}</strong></span>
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
                            <th className="px-4 py-3.5 font-medium">Tanggal Kirim</th>
                            <th className="px-4 py-3.5 font-medium">Pegawai</th>
                            <th className="px-4 py-3.5 font-medium">Selesai Pada</th>
                            <th className="px-4 py-3.5 font-medium">Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredHistory.length === 0 && (
                            <tr>
                                <td colSpan={6} className="text-center py-12 text-slate-400">Tidak ada riwayat</td>
                            </tr>
                        )}
                        {filteredHistory.map(item => {
                            const dlStatus = getDeadlineStatus(item.tanggal_kirim, item.selesai_pada);
                            return (
                                <tr key={item.id} className="border-t border-slate-100 hover:bg-slate-50 transition-colors">
                                    <td className="px-4 py-3.5">
                                        <span className="font-mono text-xs font-semibold text-slate-700">{item.no_nd}</span>
                                    </td>
                                    <td className="px-4 py-3.5 max-w-[400px]">
                                        <div className="text-slate-700 leading-relaxed">{item.perihal}</div>
                                        {item.catatan && (
                                            <div className="text-xs text-amber-600 mt-1">📝 {item.catatan}</div>
                                        )}
                                    </td>
                                    <td className="px-4 py-3.5 whitespace-nowrap text-slate-500 text-xs">
                                        {formatDate(item.tanggal_kirim)}
                                    </td>
                                    <td className="px-4 py-3.5">
                                        <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full text-xs font-medium">
                                            {item.pegawai}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3.5 whitespace-nowrap text-slate-500 text-xs">
                                        {formatDate(item.selesai_pada)}
                                    </td>
                                    <td className="px-4 py-3.5">
                                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                                            dlStatus === 'terlambat'
                                                ? 'bg-red-100 text-red-700'
                                                : 'bg-green-100 text-green-700'
                                        }`}>
                                            {dlStatus === 'terlambat' ? 'Terlambat' : 'Tepat Waktu'}
                                        </span>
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
