import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, Eye, EyeOff, Loader2 } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';

const AUTH_URL = import.meta.env.VITE_API_URL
    ? `${import.meta.env.VITE_API_URL}/api/auth`
    : '/api/auth';

export default function LoginPage() {
    const navigate = useNavigate();
    const [form, setForm]         = useState({ username: '', password: '' });
    const [showPass, setShowPass] = useState(false);
    const [loading, setLoading]   = useState(false);

    async function handleLogin(e) {
        e.preventDefault();
        if (!form.username || !form.password) {
            toast.error('Username dan password wajib diisi');
            return;
        }
        setLoading(true);
        try {
            const res = await axios.post(`${AUTH_URL}/login`, form);
            localStorage.setItem('app_token', res.data.token);
            localStorage.setItem('app_user', JSON.stringify({
                nama:     res.data.nama,
                username: res.data.username,
                role:     res.data.role
            }));
            toast.success(`Selamat datang, ${res.data.nama}!`);
            navigate('/');
        } catch (err) {
            toast.error(err.response?.data?.error || 'Login gagal');
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
            <div className="w-full max-w-sm">
                {/* Logo */}
                <div className="flex flex-col items-center mb-8">
                    <div className="w-16 h-16 rounded-2xl bg-blue-500 flex items-center justify-center shadow-xl shadow-blue-500/30 mb-4">
                        <ShieldAlert size={32} className="text-white" />
                    </div>
                    <h1 className="text-white text-2xl font-bold">Dashboard Blokir</h1>
                    <p className="text-slate-400 text-sm mt-1">Direktorat P2 — Bea dan Cukai</p>
                </div>

                {/* Card */}
                <div className="bg-white rounded-2xl shadow-2xl p-8">
                    <h2 className="text-slate-800 text-lg font-semibold mb-6">Masuk ke Akun</h2>

                    <form onSubmit={handleLogin} className="space-y-4">
                        {/* Username */}
                        <div>
                            <label className="block text-sm font-medium text-slate-600 mb-1.5">
                                Username
                            </label>
                            <input
                                type="text"
                                autoComplete="username"
                                className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 transition"
                                placeholder="Masukkan username"
                                value={form.username}
                                onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
                                disabled={loading}
                            />
                        </div>

                        {/* Password */}
                        <div>
                            <label className="block text-sm font-medium text-slate-600 mb-1.5">
                                Password
                            </label>
                            <div className="relative">
                                <input
                                    type={showPass ? 'text' : 'password'}
                                    autoComplete="current-password"
                                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 transition"
                                    placeholder="Masukkan password"
                                    value={form.password}
                                    onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                                    disabled={loading}
                                />
                                <button
                                    type="button"
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition"
                                    onClick={() => setShowPass(v => !v)}
                                    tabIndex={-1}
                                >
                                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-blue-300 text-white font-semibold py-2.5 rounded-xl text-sm transition flex items-center justify-center gap-2 mt-2"
                        >
                            {loading && <Loader2 size={16} className="animate-spin" />}
                            {loading ? 'Memverifikasi...' : 'Masuk'}
                        </button>
                    </form>

                    {/* Info akun dummy */}
                    <div className="mt-6 p-3 bg-slate-50 rounded-xl border border-slate-100">
                        <p className="text-xs text-slate-500 font-medium mb-1">Akun tersedia:</p>
                        <p className="text-xs text-slate-400">admin · fransiskus · alif · afli</p>
                        <p className="text-xs text-slate-400 mt-0.5">Password sementara lihat di <code className="bg-slate-200 px-1 rounded">authRoutes.js</code></p>
                    </div>
                </div>

                <p className="text-center text-xs text-slate-500 mt-6">
                    © 2025 Subdirektorat Intelijen
                </p>
            </div>
        </div>
    );
}
