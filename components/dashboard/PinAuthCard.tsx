'use client';

import { useState } from 'react';
import { Tenant } from '@/types';
import { Lock, ShieldAlert, Loader2 } from 'lucide-react';

interface Props {
  tenant: Tenant;
  token: string;
  onAuthenticated: () => void;
}

export function PinAuthCard({ tenant, token, onAuthenticated }: Props) {
  const [pinInput, setPinInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isLockedOut, setIsLockedOut] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const handleVerifyPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLockedOut || pinInput.length !== 4) return;

    setErrorMsg('');
    setVerifying(true);

    try {
      const res = await fetch('/api/auth/verify-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'tenant',
          identifier: tenant.whatsapp_number,
          pin: pinInput,
        }),
      });

      const data = await res.json();

      if (res.status === 429) {
        setIsLockedOut(true);
        setErrorMsg(data.error || 'Demasiados intentos fallidos. Espera 15 minutos.');
        return;
      }

      if (!res.ok) {
        setErrorMsg(data.error || 'PIN incorrecto.');
        setPinInput('');
        return;
      }

      localStorage.setItem(`auth_token_${token}`, 'true');
      onAuthenticated();
    } catch {
      setErrorMsg('Error de conexión al verificar el PIN.');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border text-center space-y-4">
      <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
        {isLockedOut ? (
          <ShieldAlert className="w-6 h-6 text-red-600" />
        ) : (
          <Lock className="w-6 h-6" />
        )}
      </div>

      <div>
        <h2 className="font-bold text-gray-900">Ingreso al Panel</h2>
        <p className="text-xs text-gray-500 mt-1">Ingresa tu PIN de 4 dígitos</p>
      </div>

      {isLockedOut ? (
        <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl text-xs font-semibold">
          {errorMsg}
        </div>
      ) : (
        <form onSubmit={handleVerifyPin} className="space-y-3 max-w-xs mx-auto">
          <input
            type="password"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={4}
            placeholder="0 0 0 0"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
            className="w-full text-center text-2xl font-mono text-gray-900 font-bold tracking-widest p-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />

          {errorMsg && (
            <p className="text-xs text-red-500 font-semibold">{errorMsg}</p>
          )}

          <button
            type="submit"
            disabled={verifying || pinInput.length !== 4}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl text-sm transition-all shadow-md active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {verifying ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Verificando...
              </>
            ) : (
              'Ingresar'
            )}
          </button>
        </form>
      )}
    </div>
  );
}