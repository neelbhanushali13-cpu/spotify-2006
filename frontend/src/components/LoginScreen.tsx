import React, { useState } from 'react';
import { playClick, playXpStartup, playError } from '../utils/soundSynth';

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

  // Default preset profiles for clicking on XP welcome screen
  const presetProfiles = [
    { username: 'Neo_Matrix_06', seed: 'neo' },
    { username: 'Sk8rBoy_90', seed: 'sk8r' },
    { username: 'xX_PinkPrincess_Xx', seed: 'pink' }
  ];

  const handlePresetClick = (name: string) => {
    playClick();
    setUsername(name);
    setPassword('dummyfriend'); // Mock passwords for preset accounts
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
    setLoadingMsg('Loading your personal settings...');
    playClick();

    try {
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Login failed');
      }

      // Play nostalgic XP startup sound!
      playXpStartup();
      setTimeout(() => {
        onLoginSuccess(data.token, data.username, data.avatarUrl);
      }, 1800);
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
    setLoadingMsg('Creating your account...');
    playClick();

    const avatarUrl = `https://api.dicebear.com/7.x/pixel-art/svg?seed=${avatarSeed}`;

    try {
      const response = await fetch('http://localhost:5000/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, avatarUrl })
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Registration failed');
      }

      setLoadingMsg('Loading your personal settings...');
      playXpStartup();
      setTimeout(() => {
        onLoginSuccess(data.token, data.username, data.avatarUrl);
      }, 1800);
    } catch (err: any) {
      setLoadingMsg('');
      playError();
      setErrorMsg(err.message || 'Registration failed');
    }
  };

  const handleGuestLogin = async () => {
    setErrorMsg('');
    setLoadingMsg('Logging in as Guest...');
    playClick();

    try {
      const response = await fetch('http://localhost:5000/api/auth/guest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Guest login failed');
      }

      playXpStartup();
      setTimeout(() => {
        onLoginSuccess(data.token, data.username, data.avatarUrl);
      }, 1800);
    } catch (err: any) {
      setLoadingMsg('');
      playError();
      setErrorMsg(err.message || 'Guest Login failed');
    }
  };

  if (loadingMsg) {
    return (
      <div className="w-screen h-screen bg-[#5b8cf7] flex flex-col justify-center items-center font-tahoma text-white select-none crt">
        {/* Windows XP style load bar */}
        <div className="w-[450px] flex flex-col items-center">
          <div className="text-[20px] font-bold text-shadow-glow mb-8 tracking-wide">
            Spotify 2006
          </div>
          
          <div className="w-20 h-20 rounded-full border-4 border-dashed border-white animate-spin mb-6"></div>
          
          <div className="text-[14px] text-[#ffffff] font-medium animate-pulse">
            {loadingMsg}
          </div>
          
          <div className="w-[280px] h-[14px] border border-white rounded p-[2px] mt-4 overflow-hidden bg-[#245dd7]">
            <div className="h-full bg-gradient-to-r from-xp-orange to-yellow-400 w-[60%] rounded-sm animate-[bounce_1.5s_infinite_linear]"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-screen h-screen bg-[#5b8cf7] flex flex-col justify-between font-tahoma select-none relative overflow-hidden crt">
      {/* Top Banner Accent */}
      <div className="h-[80px] bg-[#00309a] border-b border-xp-blueDark shadow-md"></div>

      {/* Middle Welcome Strip */}
      <div className="flex-1 bg-gradient-to-r from-[#002c91] via-[#245dd7] to-[#002c91] border-t-2 border-b-2 border-xp-blueLight flex items-center justify-center p-4">
        <div className="w-full max-w-[840px] grid grid-cols-12 gap-8 items-center text-white">
          {/* Left Panel: Branding */}
          <div className="col-span-5 flex flex-col items-end pr-8 border-r border-[#5b8cf7] border-opacity-40">
            <div className="text-right">
              <h1 className="text-[34px] font-bold tracking-tighter text-shadow-glow leading-none">Spotify</h1>
              <span className="text-[#39ff14] text-[18px] font-bold tracking-widest font-mono text-shadow-glow">v2006.10</span>
              <p className="text-[11px] text-[#cbdcf4] mt-4 max-w-[200px] leading-snug">
                Welcome. Click a user to begin, enter details to sign in, or click Guest Login.
              </p>
            </div>
            <div className="mt-8 text-[32px] animate-bounce">💿</div>
          </div>

          {/* Right Panel: Welcome Actions */}
          <div className="col-span-7 pl-4 flex flex-col justify-center">
            {/* Error alerts */}
            {errorMsg && (
              <div className="mb-4 bg-red-600 text-white text-[11px] font-bold p-2 border border-red-700 rounded shadow-md flex items-center gap-2">
                <span>⚠️</span>
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Presets List */}
            {!isRegistering && (
              <div className="mb-6">
                <span className="text-[11px] font-bold text-[#dbeafe] block mb-2">Preset Accounts:</span>
                <div className="flex flex-col gap-2">
                  {presetProfiles.map(profile => (
                    <div
                      key={profile.username}
                      onClick={() => handlePresetClick(profile.username)}
                      className="flex items-center gap-3 p-1.5 rounded hover:bg-white hover:bg-opacity-10 cursor-pointer w-fit pr-8"
                    >
                      <div className="w-[30px] h-[30px] bg-white border border-gray-400 p-[1px] rounded shadow-sm">
                        <img src={`https://api.dicebear.com/7.x/pixel-art/svg?seed=${profile.seed}`} alt="" className="w-full h-full object-cover" />
                      </div>
                      <span className="font-semibold text-[13px]">{profile.username}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Custom Credentials Form */}
            <form onSubmit={isRegistering ? handleRegister : handleLogin} className="w-full max-w-[320px] flex flex-col gap-2.5">
              <span className="text-[11px] font-bold text-[#dbeafe] block -mb-1">
                {isRegistering ? 'Create retro account' : 'Or type credentials:'}
              </span>
              
              <div className="flex flex-col gap-1 text-[11px]">
                <input
                  type="text"
                  placeholder="Username"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  className="px-2 py-1 bg-white text-black border border-[#a0c0f0] rounded outline-none font-semibold"
                />
              </div>

              <div className="flex flex-col gap-1 text-[11px]">
                <input
                  type="password"
                  placeholder="Password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="px-2 py-1 bg-white text-black border border-[#a0c0f0] rounded outline-none font-semibold"
                />
              </div>

              {isRegistering && (
                <div className="flex flex-col gap-1 text-[11px]">
                  <span className="text-[9px] text-[#dbeafe] block">Select Avatar seed:</span>
                  <input
                    type="text"
                    placeholder="Avatar seed (e.g. guitar, cat, gamer)"
                    value={avatarSeed}
                    onChange={e => setAvatarSeed(e.target.value)}
                    className="px-2 py-1 bg-white text-black border border-[#a0c0f0] rounded outline-none font-semibold"
                  />
                </div>
              )}

              {/* Action buttons row */}
              <div className="flex gap-2.5 mt-1 text-[11px]">
                <button
                  type="submit"
                  className="xp-btn-blue px-4 py-1 font-bold cursor-pointer"
                >
                  {isRegistering ? 'Register' : 'Log In'}
                </button>

                <button
                  type="button"
                  onClick={handleGuestLogin}
                  className="xp-btn-green px-4 py-1 font-bold cursor-pointer"
                >
                  Guest Login
                </button>
              </div>
            </form>

            {/* Toggle Login/Signup link */}
            <div className="mt-6 text-[11px]">
              <span
                onClick={() => { playClick(); setIsRegistering(!isRegistering); setErrorMsg(''); }}
                className="text-[#39ff14] hover:underline cursor-pointer font-bold"
              >
                {isRegistering ? '← Back to Login screen' : 'Don\'t have an account? Sign Up here →'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Footer Accent */}
      <div className="h-[80px] bg-[#00309a] border-t border-xp-blueDark shadow-md flex items-center justify-between px-6 text-[10px] text-[#cbdcf4]">
        <span>Copyright © 2006 Spotify Ltd. All rights reserved.</span>
        <div className="flex gap-4">
          <span className="hover:underline cursor-pointer">Turn off Spotify 2006</span>
          <span className="hover:underline cursor-pointer">Support Center</span>
        </div>
      </div>
    </div>
  );
};
