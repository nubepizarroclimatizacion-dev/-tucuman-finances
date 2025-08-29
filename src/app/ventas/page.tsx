"use client";

import { useState } from 'react';

export default function VentasPage() {
  const [ym, setYm] = useState<string>('');
  const [ventas, setVentas] = useState<string>('');

  const handleSave = async () => {
    // Sanitize input by removing thousands separators
    const sanitizedVentas = ventas.replace(/\./g, '').replace(/,/g, '');

    await fetch('/api/ventas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ym, ventas: Number(sanitizedVentas) }),
    });
    alert('Guardado');
  };

  const formatVentasInput = (value: string) => {
    // Allow only numbers
    const sanitized = value.replace(/[^0-9]/g, '');
    // Format with dots for thousands
    return new Intl.NumberFormat('es-AR').format(Number(sanitized) || 0);
  }

  return (
    <div className="p-6 max-w-2xl">
      <h1 className="text-xl font-semibold mb-4">Cargar Ventas del Mes</h1>

      <label className="block text-sm mb-1">Mes (YYYY-MM)</label>
      <input
        className="border rounded px-3 py-2 w-full mb-4"
        placeholder="2025-08"
        value={ym}
        onChange={(e) => setYm(e.target.value)}
      />

      <label className="block text-sm mb-1">Ventas del Mes (entero, sin $)</label>
      <input
        className="border rounded px-3 py-2 w-full mb-4"
        inputMode="numeric"
        value={ventas}
        onChange={(e) => setVentas(e.target.value)}
        onBlur={(e) => setVentas(formatVentasInput(e.target.value))}
      />

      <button
        className="bg-indigo-600 text-white rounded px-4 py-2 disabled:opacity-50"
        disabled={!ym || !/^\d{4}-\d{2}$/.test(ym) || !/^\d+$/.test(ventas.replace(/\./g, ''))}
        onClick={handleSave}
      >
        Guardar Ventas
      </button>
    </div>
  );
}
