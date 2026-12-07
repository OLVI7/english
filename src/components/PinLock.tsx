import React, { useState } from 'react';
import { Lock } from 'lucide-react';

const PIN_CODE = '232323';
const COOKIE_NAME = 'fluentflow_auth';
const ONE_YEAR_SECONDS = 365 * 24 * 60 * 60;

export function hasAuthCookie(): boolean {
  return document.cookie
    .split(';')
    .some((c) => c.trim().startsWith(`${COOKIE_NAME}=1`));
}

function setAuthCookie(): void {
  document.cookie = `${COOKIE_NAME}=1; max-age=${ONE_YEAR_SECONDS}; path=/; SameSite=Lax`;
}

interface Props {
  onUnlock: () => void;
}

export const PinLock: React.FC<Props> = ({ onUnlock }) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.trim() === PIN_CODE) {
      setAuthCookie();
      onUnlock();
    } else {
      setError('Невірний пін-код');
      setPin('');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-xs bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5 shadow-2xl"
      >
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-white">FluentFlow</h1>
          <p className="text-xs text-slate-400">Введи пін-код для входу</p>
        </div>

        <input
          type="password"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={6}
          autoFocus
          value={pin}
          onChange={(e) => {
            setError('');
            setPin(e.target.value);
          }}
          placeholder="••••••"
          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-center text-2xl tracking-[0.4em] text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500"
        />

        {error && <p className="text-xs text-rose-400 text-center">{error}</p>}

        <button
          type="submit"
          disabled={pin.length < 4}
          className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white py-3 rounded-xl font-medium transition cursor-pointer"
        >
          Увійти
        </button>
      </form>
    </div>
  );
};
