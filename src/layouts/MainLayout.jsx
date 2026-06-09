import { useState } from 'react';
import {
    LayoutDashboard, ClipboardList, History,
    Menu, X, ShieldAlert, LogOut, UserCircle
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

export default function MainLayout({ children }) {
    const [open, setOpen]   = useState(false);
    const location          = useLocation();
    const navigate          = useNavigate();
    const user              = JSON.parse(localStorage.getItem('app_user') || '{}');

    const navItems = [
        { to: '/',        icon: <LayoutDashboard size={20} />, label: 'Dashboard' },
        { to: '/tasks',   icon: <ClipboardList size={20} />,   label: 'Daftar Tugas' },
        { to: '/history', icon: <History size={20} />,         label: 'Riwayat' },
    ];

    function handleLogout() {
        localStorage.removeItem('app_token');
        localStorage.removeItem('app_user');
        toast.success('Berhasil keluar');
        navigate('/login');
    }

    return (
        <div className="flex min-h-screen bg-slate-100">
            {open && (
                <div
                    className="fixed inset-0 bg-black/50 z-40 lg:hidden backdrop-blur-sm"
                    onClick={() => setOpen(false)}
                />
            )}

            <aside className={`
                fixed top-0 left-0 h-screen w-[260px] z-50
                flex flex-col bg-[#0f172a] text-white
                transition-transform duration-300 ease-in-out
                ${open ? 'translate-x-0' : '-translate-x-full'}
                lg:translate-x-0 lg:static lg:flex
            `}>
                {/* LOGO */}
                <div className="flex items-center justify-between px-5 pt-6 pb-5 border-b border-slate-700/50">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-blue-500 flex items-center justify-center flex-shrink-0">
                            <ShieldAlert size={18} />
                        </div>
                        <div>
                            <div className="font-bold text-sm leading-tight">Dashboard</div>
                            <div className="text-xs text-slate-400 leading-tight">Blokir Monitor</div>
                        </div>
                    </div>
                    <button className="lg:hidden text-slate-400 hover:text-white transition" onClick={() => setOpen(false)}>
                        <X size={22} />
                    </button>
                </div>

                {/* USER INFO */}
                <div className="mx-4 mt-4 px-3 py-3 bg-slate-800/60 rounded-xl flex items-center gap-3">
                    <UserCircle size={32} className="text-slate-400 flex-shrink-0" />
                    <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">{user.nama || 'Pengguna'}</p>
                        <p className="text-xs text-slate-400 truncate capitalize">{user.role || 'pegawai'}</p>
                    </div>
                </div>

                {/* NAV */}
                <nav className="flex-1 p-4 space-y-1">
                    {navItems.map(item => {
                        const active = location.pathname === item.to;
                        return (
                            <Link
                                key={item.to}
                                to={item.to}
                                onClick={() => setOpen(false)}
                                className={`
                                    flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium
                                    transition-all duration-150
                                    ${active
                                        ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/20'
                                        : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                                    }
                                `}
                            >
                                {item.icon}
                                {item.label}
                            </Link>
                        );
                    })}
                </nav>

                {/* LOGOUT */}
                <div className="p-4 border-t border-slate-700/50 space-y-3">
                    <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-slate-400 hover:bg-red-500/10 hover:text-red-400 transition-all duration-150"
                    >
                        <LogOut size={20} />
                        Keluar
                    </button>
                    <p className="text-xs text-slate-500 text-center">© 2025 Dashboard Blokir</p>
                </div>
            </aside>

            {/* MAIN CONTENT */}
            <div className="flex-1 min-w-0 flex flex-col">
                <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <button onClick={() => setOpen(true)} className="p-2 rounded-lg hover:bg-slate-100 transition text-slate-600">
                            <Menu size={22} />
                        </button>
                        <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-lg bg-blue-500 flex items-center justify-center">
                                <ShieldAlert size={14} className="text-white" />
                            </div>
                            <span className="font-bold text-slate-800">Dashboard Blokir</span>
                        </div>
                    </div>
                    <button onClick={handleLogout} className="p-2 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-400 transition">
                        <LogOut size={20} />
                    </button>
                </header>

                <main className="flex-1 p-4 sm:p-6 overflow-auto">
                    {children}
                </main>
            </div>
        </div>
    );
}
