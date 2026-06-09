import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import axios from 'axios';

const AUTH_URL = import.meta.env.VITE_API_URL
    ? `${import.meta.env.VITE_API_URL}/api/auth`
    : '/api/auth';

export default function ProtectedRoute({ children }) {
    const [status, setStatus] = useState('checking');

    useEffect(() => {
        const token = localStorage.getItem('app_token');
        if (!token) { setStatus('fail'); return; }

        axios.get(`${AUTH_URL}/verify`, {
            headers: { Authorization: `Bearer ${token}` }
        })
        .then(() => setStatus('ok'))
        .catch(() => {
            localStorage.removeItem('app_token');
            localStorage.removeItem('app_user');
            setStatus('fail');
        });
    }, []);

    if (status === 'checking') {
        return (
            <div className="min-h-screen bg-slate-100 flex items-center justify-center">
                <Loader2 size={32} className="animate-spin text-blue-500" />
            </div>
        );
    }

    if (status === 'fail') return <Navigate to="/login" replace />;
    return children;
}
