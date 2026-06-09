import { useEffect, useState } from 'react';
import api from '../api/api';
import toast from 'react-hot-toast';
import {
    BarChart, Bar, XAxis, YAxis, Tooltip,
    ResponsiveContainer, CartesianGrid, Legend, Cell
} from 'recharts';
import {
    CheckCircle2, Clock, AlertTriangle, RefreshCw,
    TrendingUp, Users, Loader2
} from 'lucide-react';

export default function DashboardPage() {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [syncing, setSyncing] = useState(false);
    const [lastUpdate, setLastUpdate] = useState(null);

    async function loadDashboard() {
        try {
            const response = await api.get('/dashboard');
            setData(response.data);
            setLastUpdate(new Date().toLocaleTimeString('id-ID'));
        } catch (error) {
            console.log(error);
        } finally {
            setLoading(false);
        }
    }

    async function handleManualSync() {
        setSyncing(true);
        toast.loading('Sync dari Nadine...', { id: 'sync' });
        try {
            const res = await api.post('/sync');
            toast.success('Sync berhasil! Data diperbarui.', { id: 'sync' });
            await loadDashboard();
        } catch (error) {
            toast.error('Sync gagal. Cek koneksi server.', { id: 'sync' });
        } finally {
            setSyncing(false);
        }
    }

    useEffect(() => {
        loadDashboard();
        const interval = setInterval(loadDashboard, 30000);
        return () => clearInterval(interval);
    }, []);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-[60vh] gap-3 text-slate-500">
                <Loader2 size={24} className="animate-spin" />
                <span>Memuat dashboard...</span>
            </div>
        );
    }

    if (!data) return null;

    const chartData = Object.entries(data.pegawai_stats || {}).map(([nama, val]) => ({
        nama,
        'Selesai Tepat Waktu': val.ontime || 0,
        'Lewat Deadline': val.overdue || 0,
        'Sedang Dikerjakan': val.aktif || 0,
    }));

    const statCards = [
        {
            label: 'Belum Selesai',
            value: data.total_belum_selesai,
            icon: <Clock size={22} />,
            bg: 'bg-orange-50',
            iconColor: 'text-orange-500',
            valueColor: 'text-orange-600',
            border: 'border-orange-200'
        },
        {
            label: 'Selesai',
            value: data.total_selesai,
            icon: <CheckCircle2 size={22} />,
            bg: 'bg-green-50',
            iconColor: 'text-green-500',
            valueColor: 'text-green-600',
            border: 'border-green-200'
        },
        {
            label: 'Dalam Proses',
            value: data.total_dalam_proses,
            icon: <TrendingUp size={22} />,
            bg: 'bg-blue-50',
            iconColor: 'text-blue-500',
            valueColor: 'text-blue-600',
            border: 'border-blue-200'
        },
        {
            label: 'Lewat Deadline',
            value: data.total_overdue,
            icon: <AlertTriangle size={22} />,
            bg: 'bg-red-50',
            iconColor: 'text-red-500',
            valueColor: 'text-red-600',
            border: 'border-red-200'
        },
    ];

    return (
        <div className="space-y-6 fade-in">
            {/* HEADER */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
                    <p className="text-sm text-slate-500 mt-0.5">
                        Monitoring tugas disposisi blokir · Auto refresh 30 detik
                        {lastUpdate && <span className="ml-2 text-slate-400">· Terakhir: {lastUpdate}</span>}
                    </p>
                </div>
                <button
                    onClick={handleManualSync}
                    disabled={syncing}
                    className="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 disabled:opacity-60 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition-colors"
                >
                    {syncing
                        ? <Loader2 size={16} className="animate-spin" />
                        : <RefreshCw size={16} />
                    }
                    Sync Sekarang
                </button>
            </div>

            {/* STAT CARDS */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {statCards.map(card => (
                    <div
                        key={card.label}
                        className={`${card.bg} ${card.border} border rounded-2xl p-5 hover:shadow-md transition-shadow`}
                    >
                        <div className={`${card.iconColor} mb-3`}>{card.icon}</div>
                        <div className={`text-3xl font-bold ${card.valueColor} mb-1`}>
                            {card.value ?? 0}
                        </div>
                        <div className="text-sm text-slate-600 font-medium">{card.label}</div>
                    </div>
                ))}
            </div>

            {/* CHART KINERJA PEGAWAI */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                <div className="flex items-center justify-between mb-5">
                    <div className="flex items-center gap-2">
                        <Users size={20} className="text-slate-600" />
                        <h2 className="text-lg font-semibold text-slate-800">Kinerja Pegawai</h2>
                    </div>
                    <span className="text-xs text-slate-400 bg-slate-100 px-3 py-1 rounded-full">
                        Rekap semua waktu
                    </span>
                </div>
                {chartData.length === 0 ? (
                    <div className="text-center py-12 text-slate-400">
                        Belum ada data untuk ditampilkan
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <div className="min-w-[400px] h-[300px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={chartData} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                                    <XAxis dataKey="nama" fontSize={12} tick={{ fill: '#64748b' }} />
                                    <YAxis fontSize={12} tick={{ fill: '#64748b' }} />
                                    <Tooltip
                                        contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '13px' }}
                                    />
                                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                                    <Bar dataKey="Selesai Tepat Waktu" fill="#22c55e" radius={[6, 6, 0, 0]} />
                                    <Bar dataKey="Lewat Deadline" fill="#ef4444" radius={[6, 6, 0, 0]} />
                                    <Bar dataKey="Sedang Dikerjakan" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                )}
            </div>

            {/* TABEL DETAIL PEGAWAI */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100">
                    <h2 className="text-base font-semibold text-slate-800">Ringkasan per Pegawai</h2>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="bg-slate-50 text-left text-slate-500 font-medium">
                                <th className="px-5 py-3">Nama</th>
                                <th className="px-5 py-3 text-center">Total</th>
                                <th className="px-5 py-3 text-center">Tepat Waktu</th>
                                <th className="px-5 py-3 text-center">Lewat Deadline</th>
                                <th className="px-5 py-3 text-center">Sedang Dikerjakan</th>
                                <th className="px-5 py-3 text-center">% On Time</th>
                            </tr>
                        </thead>
                        <tbody>
                            {Object.entries(data.pegawai_stats || {}).map(([nama, stat]) => {
                                const pct = stat.total > 0 ? Math.round((stat.ontime / stat.total) * 100) : 0;
                                return (
                                    <tr key={nama} className="border-t border-slate-100 hover:bg-slate-50 transition-colors">
                                        <td className="px-5 py-3 font-semibold text-slate-800">{nama}</td>
                                        <td className="px-5 py-3 text-center">{stat.total}</td>
                                        <td className="px-5 py-3 text-center">
                                            <span className="text-green-600 font-medium">{stat.ontime}</span>
                                        </td>
                                        <td className="px-5 py-3 text-center">
                                            <span className={stat.overdue > 0 ? 'text-red-600 font-medium' : 'text-slate-400'}>{stat.overdue}</span>
                                        </td>
                                        <td className="px-5 py-3 text-center">
                                            <span className="text-blue-600 font-medium">{stat.aktif}</span>
                                        </td>
                                        <td className="px-5 py-3 text-center">
                                            <div className="flex items-center justify-center gap-2">
                                                <div className="flex-1 max-w-[80px] bg-slate-100 rounded-full h-1.5">
                                                    <div
                                                        className="bg-green-500 h-1.5 rounded-full transition-all"
                                                        style={{ width: `${pct}%` }}
                                                    />
                                                </div>
                                                <span className={`text-xs font-medium ${pct >= 80 ? 'text-green-600' : pct >= 50 ? 'text-yellow-600' : 'text-red-600'}`}>
                                                    {stat.total > 0 ? `${pct}%` : '-'}
                                                </span>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                            {Object.keys(data.pegawai_stats || {}).length === 0 && (
                                <tr>
                                    <td colSpan={6} className="text-center py-8 text-slate-400">Belum ada data</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
