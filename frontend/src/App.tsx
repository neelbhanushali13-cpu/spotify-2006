import React, { useState, useEffect } from 'react';
import { LoginScreen } from './components/LoginScreen';
import { Dashboard } from './components/Dashboard';

export const App: React.FC = () => {
  const [token, setToken] = useState<string | null>(null);
  const [username, setUsername] = useState<string>('');
  const [avatarUrl, setAvatarUrl] = useState<string>('');
  const [checkingSession, setCheckingSession] = useState(true);

  // Check existing session on boot
  useEffect(() => {
    const savedToken = localStorage.getItem('spotify2006_token');
    const savedUser = localStorage.getItem('spotify2006_user');
    const savedAvatar = localStorage.getItem('spotify2006_avatar');

    if (savedToken && savedUser) {
      setToken(savedToken);
      setUsername(savedUser);
      setAvatarUrl(savedAvatar || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${savedUser}`);
    }
    setCheckingSession(false);
  }, []);

  const handleLoginSuccess = (userToken: string, user: string, avatar: string) => {
    localStorage.setItem('spotify2006_token', userToken);
    localStorage.setItem('spotify2006_user', user);
    localStorage.setItem('spotify2006_avatar', avatar);

    setToken(userToken);
    setUsername(user);
    setAvatarUrl(avatar);
  };

  const handleLogout = () => {
    localStorage.removeItem('spotify2006_token');
    localStorage.removeItem('spotify2006_user');
    localStorage.removeItem('spotify2006_avatar');

    setToken(null);
    setUsername('');
    setAvatarUrl('');
  };

  if (checkingSession) {
    return (
      <div className="w-screen h-screen bg-[#008080] flex items-center justify-center font-tahoma text-white text-[14px]">
        <span>Loading Spotify 2006 System Boot...</span>
      </div>
    );
  }

  return (
    <>
      {!token ? (
        <LoginScreen onLoginSuccess={handleLoginSuccess} />
      ) : (
        <Dashboard
          token={token}
          username={username}
          avatarUrl={avatarUrl}
          onLogout={handleLogout}
        />
      )}
    </>
  );
};

export default App;
