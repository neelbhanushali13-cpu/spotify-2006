import React, { useState } from 'react';
import { playClick, playXpStartup, playError } from '../utils/soundSynth';
import { apiFetch } from '../utils/apiClient';
import { Zap, Shield, Sparkles } from 'lucide-react';

interface LoginScreenProps {
  onLoginSuccess: (token: string, username: string, avatarUrl: string) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [avatarSeed, setAvatarSeed] = useState('music');
  const [isRegistering, setIsRegistering] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const presetProfiles = [
    { username: 'Neo_Matrix_06', seed: 'neo' },
    { username: 'Sk8rBoy_90', seed: 'sk8r' },
    { username: 'xX_PinkPrincess_Xx', seed: 'pink' }
  ];

  const handlePresetClick = (name: string) => {
    playClick();
    setUsername(name);
    setPassword('dummyfriend');
    setIsRegistering(false);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      playError();
      setErrorMsg('Username and password are required');
      return;
    }
    setErrorMsg('');
    setLoadingMsg('Initializing Synkra Session...');
    playClick();

    try {
      const data = await apiFetch('auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password })
      });

      playXpStartup();
      setTimeout(() => {
        onLoginSuccess(data.token, data.username, data.avatarUrl);
      }, 1200);
    } catch (err: any) {
      setLoadingMsg('');
      playError();
      setErrorMsg(err.message || 'Invalid username or password');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      playError();
      setErrorMsg('Username and password are required');
      return;
    }
    setErrorMsg('');
    setLoadingMsg('Creating your Synkra account...');
    playClick();

    const avatarUrl = `https://api.dicebear.com/7.x/pixel-art/svg?seed=${avatarSeed}`;

    try {
      const data = await apiFetch('auth/register', {
        method: 'POST',
        body: JSON.stringify({ username, password, avatarUrl })
      });

      setLoadingMsg('Configuring your studio profile...');
      playXpStartup();
      setTimeout(() => {
        onLoginSuccess(data.token, data.username, data.avatarUrl);
      }, 1200);
    } catch (err: any) {
      setLoadingMsg('');
      playError();
      setErrorMsg(err.message || 'Registration failed');
    }
  };

  const handleGuestLogin = async () => {
    setErrorMsg('');
    setLoadingMsg('Launching Synkra Studio Mode...');
    playClick();

    try {
      const data = await apiFetch('auth/guest', {
        method: 'POST'
      });

      playXpStartup();
      setTimeout(() => {
        onLoginSuccess(data.token, data.username, data.avatarUrl);
      }, 1200);
    } catch (err: any) {
      setLoadingMsg('');
      playError();
      setErrorMsg(err.message || 'Guest Login failed');
    }
  };

  if (loadingMsg) {
    return (
      <div className="w-screen h-screen flex flex-col justify-center items-center select-none">
        <div className="flex flex-col items-center glass-card p-10 rounded-3xl border border-amber-500/30 amber-glow">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300">
              <Zap size={28} />
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight text-white drop-shadow">Synkra</h1>
          </div>
          
          <div className="w-16 h-16 rounded-full border-4 border-amber-400 border-t-transparent animate-spin mb-6"></div>
          
          <div className="text-base text-amber-200 font-medium animate-pulse">
            {loadingMsg}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-screen h-screen flex flex-col justify-center items-center select-none relative p-4">
      {/* Background Ambient Lighting Glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-amber-500/20 rounded-full blur-[140px] pointer-events-none"></div>

      {/* Main Container */}
      <div className="w-full max-w-md glass-card rounded-3xl p-8 border border-amber-400/20 shadow-2xl relative z-10">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-600 to-yellow-400 p-0.5 shadow-lg mb-3">
            <div className="w-full h-full bg-black/40 backdrop-blur-md rounded-[14px] flex items-center justify-center text-amber-300">
              <Zap size={32} />
            </div>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white drop-shadow">Synkra</h1>
          <p className="text-xs text-amber-200/80 mt-1">Next-Gen Floating 3D Audio Experience</p>
        </div>

        {/* Error Notification */}
        {errorMsg && (
          <div className="mb-6 bg-red-500/20 border border-red-400/40 text-red-200 text-xs font-medium p-3 rounded-2xl flex items-center gap-2">
            <Shield size={16} className="text-red-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Presets Row */}
        {!isRegistering && (
          <div className="mb-6">
            <span className="text-xs font-semibold text-amber-200/90 block mb-2">Quick Access Profiles:</span>
            <div className="grid grid-cols-3 gap-2">
              {presetProfiles.map(profile => (
                <button
                  key={profile.username}
                  type="button"
                  onClick={() => handlePresetClick(profile.username)}
                  className="flex flex-col items-center gap-1.5 p-2 rounded-2xl bg-white/5 hover:bg-amber-500/20 border border-white/10 hover:border-amber-400/30 transition-all cursor-pointer group"
                >
                  <img src={`https://api.dicebear.com/7.x/pixel-art/svg?seed=${profile.seed}`} alt="" className="w-8 h-8 rounded-full border border-amber-400/40 object-cover" />
                  <span className="text-[11px] font-medium text-amber-100 truncate max-w-[80px]">{profile.username}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={isRegistering ? handleRegister : handleLogin} className="flex flex-col gap-4">
          <div>
            <label className="text-xs font-medium text-amber-200/90 block mb-1">
              {isRegistering ? 'Choose Username' : 'Username'}
            </label>
            <input
              type="text"
              placeholder="Username"
              value={username}
              onChange={e => setUsername(e.target.value)}
              className="w-full px-4 py-2.5 bg-black/30 border border-white/15 rounded-2xl text-sm text-white placeholder-amber-200/40 outline-none focus:border-amber-400/60 transition-all font-medium"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-amber-200/90 block mb-1">Password</label>
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 bg-black/30 border border-white/15 rounded-2xl text-sm text-white placeholder-amber-200/40 outline-none focus:border-amber-400/60 transition-all font-medium"
            />
          </div>

          {isRegistering && (
            <div>
              <label className="text-xs font-medium text-amber-200/90 block mb-1">Avatar Seed</label>
              <input
                type="text"
                placeholder="Avatar seed (e.g. guitar, cat, DJ)"
                value={avatarSeed}
                onChange={e => setAvatarSeed(e.target.value)}
                className="w-full px-4 py-2.5 bg-black/30 border border-white/15 rounded-2xl text-sm text-white placeholder-amber-200/40 outline-none focus:border-amber-400/60 transition-all font-medium"
              />
            </div>
          )}

          <div className="flex flex-col gap-2.5 mt-2">
            <button
              type="submit"
              className="w-full py-3 bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-black font-extrabold text-sm rounded-2xl shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <Sparkles size={18} />
              <span>{isRegistering ? 'Create Account' : 'Sign In to Synkra'}</span>
            </button>

            <button
              type="button"
              onClick={handleGuestLogin}
              className="w-full py-2.5 bg-white/10 hover:bg-white/15 border border-white/15 text-amber-100 font-semibold text-xs rounded-2xl transition-all cursor-pointer"
            >
              Instant Guest Mode
            </button>
          </div>
        </form>

        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => { playClick(); setIsRegistering(!isRegistering); setErrorMsg(''); }}
            className="text-xs text-amber-300 hover:text-amber-200 transition-all cursor-pointer font-medium"
          >
            {isRegistering ? '← Back to Login' : "Don't have an account? Sign Up"}
          </button>
        </div>
      </div>
    </div>
  );
};

