import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Dashboard from './components/Dashboard';

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50 text-gray-900">
        <header className="bg-green-700 text-white p-4 shadow-md flex justify-between items-center">
          <h1 className="text-2xl font-bold tracking-tight">WoodGuard 2.0</h1>
          <nav>
            <span className="px-3 py-1 bg-green-800 rounded text-sm font-medium">Dashboard</span>
          </nav>
        </header>
        <main className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
