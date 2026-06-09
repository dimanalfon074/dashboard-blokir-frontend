import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import DashboardPage from './pages/DashboardPage';
import TasksPage from './pages/TasksPage';
import HistoryPage from './pages/HistoryPage';
import LoginPage from './pages/LoginPage';
import ProtectedRoute from './components/ProtectedRoute';

export default function App() {
    return (
        <BrowserRouter>
            <Routes>
                {/* Halaman publik */}
                <Route path="/login" element={<LoginPage />} />

                {/* Semua halaman lain wajib login */}
                <Route path="/*" element={
                    <ProtectedRoute>
                        <MainLayout>
                            <Routes>
                                <Route path="/"        element={<DashboardPage />} />
                                <Route path="/tasks"   element={<TasksPage />} />
                                <Route path="/history" element={<HistoryPage />} />
                                <Route path="*"        element={<Navigate to="/" replace />} />
                            </Routes>
                        </MainLayout>
                    </ProtectedRoute>
                } />
            </Routes>
        </BrowserRouter>
    );
}
