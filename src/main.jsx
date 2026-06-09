import React from 'react';
import ReactDOM from 'react-dom/client';
import { Toaster } from 'react-hot-toast';
import './styles/global.css';
import App from './App';

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <Toaster
            position="top-right"
            toastOptions={{
                duration: 3000,
                style: {
                    fontFamily: 'Plus Jakarta Sans, sans-serif',
                    fontSize: '14px',
                    borderRadius: '12px',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
                }
            }}
        />
        <App />
    </React.StrictMode>
);
