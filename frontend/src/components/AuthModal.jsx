import React, { useState } from 'react';
import { Sparkles, X, Candy, Lock, User, Mail } from 'lucide-react';
import { api, setToken } from '../api/client';
import { soundFX } from '../utils/sound';

export default function AuthModal({ isOpen, onClose, onSuccess }) {
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    soundFX.playClick();
    try {
      const res =
        mode === 'login'
          ? await api.login({ username, password })
          : await api.register({ username, email, password });
      setToken(res.token);
      onSuccess(res.user);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const quickDemoLogin = async () => {
    setError('');
    setLoading(true);
    soundFX.playBonusPop();
    try {
      const res = await api.login({ username: 'sugarplayer', password: 'Candy@123' });
      setToken(res.token);
      onSuccess(res.user);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-2.5 sm:p-4">
      <div className="candy-card relative w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-3xl p-4 sm:p-6 text-white animate-jelly-pop">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full bg-white/10 p-2 hover:bg-white/20 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center text-center mb-5">
          <div className="w-14 h-14 rounded-2xl candy-btn-pink flex items-center justify-center mb-3">
            <Candy className="w-8 h-8 text-white" />
          </div>
          <h2 className="font-candy text-3xl font-bold text-pink-200 text-candy-stroke">
            {mode === 'login' ? 'Sugar Kingdom Login' : 'Join Sugar Rush 3D'}
          </h2>
          <p className="text-sm text-pink-100/75 mt-1">
            {mode === 'login'
              ? 'Sign in to save your coins, Sugar Meter, and Free Spins!'
              : 'New players receive 5,000 Coins + 3 Free Spins + 1 Mystery Box!'}
          </p>
        </div>

        <button
          type="button"
          onClick={quickDemoLogin}
          disabled={loading}
          className="w-full candy-btn-gold text-amber-950 font-candy font-bold py-3 px-4 rounded-2xl flex items-center justify-center gap-2 mb-4"
        >
          <Sparkles className="w-5 h-5" />
          1-Click Demo Sugar Player (sugarplayer)
        </button>

        <div className="flex items-center gap-3 mb-4 text-xs text-pink-200/60">
          <div className="h-px flex-1 bg-pink-200/20" />
          <span>OR CONTINUE WITH ACCOUNT</span>
          <div className="h-px flex-1 bg-pink-200/20" />
        </div>

        <div className="grid grid-cols-2 gap-2 mb-4 bg-black/30 p-1 rounded-2xl">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`py-2 rounded-xl font-bold text-sm transition ${
              mode === 'login' ? 'bg-pink-500 text-white shadow' : 'text-pink-200/70'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`py-2 rounded-xl font-bold text-sm transition ${
              mode === 'register' ? 'bg-pink-500 text-white shadow' : 'text-pink-200/70'
            }`}
          >
            Sign Up
          </button>
        </div>

        {error && (
          <div className="mb-3 rounded-xl bg-rose-500/20 border border-rose-400/50 px-3 py-2 text-sm text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={submit} className="space-y-3">
          <div className="relative">
            <User className="w-4 h-4 text-pink-300 absolute left-3.5 top-3.5" />
            <input
              type="text"
              required
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-2xl bg-black/35 border border-pink-300/30 pl-10 pr-4 py-2.5 text-white placeholder-pink-200/40 focus:outline-none focus:border-pink-400"
            />
          </div>

          {mode === 'register' && (
            <div className="relative">
              <Mail className="w-4 h-4 text-pink-300 absolute left-3.5 top-3.5" />
              <input
                type="email"
                required
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-2xl bg-black/35 border border-pink-300/30 pl-10 pr-4 py-2.5 text-white placeholder-pink-200/40 focus:outline-none focus:border-pink-400"
              />
            </div>
          )}

          <div className="relative">
            <Lock className="w-4 h-4 text-pink-300 absolute left-3.5 top-3.5" />
            <input
              type="password"
              required
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-2xl bg-black/35 border border-pink-300/30 pl-10 pr-4 py-2.5 text-white placeholder-pink-200/40 focus:outline-none focus:border-pink-400"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full candy-btn-green text-white font-candy text-lg font-bold py-3 rounded-2xl mt-2"
          >
            {loading ? 'Sweetening...' : mode === 'login' ? 'Enter Casino' : 'Create Sugar Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
