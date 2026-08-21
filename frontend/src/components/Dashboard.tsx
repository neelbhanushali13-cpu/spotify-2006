import React, { useState, useEffect, useRef } from 'react';
import { WinampPlayer } from './WinampPlayer';
import { AiAssistant } from './AiAssistant';
import { KaraokeLyrics } from './KaraokeLyrics';
import { playClick, playOnlineChime, playError } from '../utils/soundSynth';
import { Zap, Search, Music, FolderPlus, Sparkles, Mic, LogOut, Play, Trash2 } from 'lucide-react';

interface Song {
  _id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  url: string;
  coverUrl: string;
  moods: string[];
}

interface Playlist {
  _id: string;
  name: string;
  createdBy: string;
  songs: string[];
}

interface DashboardProps {
  token: string;
  username: string;
  avatarUrl: string;
  onLogout: () => void;
}

type SynkraView = 'deck' | 'songs' | 'search' | 'playlists' | 'ai' | 'lyrics';

export const Dashboard: React.FC<DashboardProps> = ({ token, username, avatarUrl, onLogout }) => {
  // Navigation & View state
  const [currentView, setCurrentView] = useState<SynkraView>('deck');

  // Playback state
  const [songs, setSongs] = useState<Song[]>([]);
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [isShuffle, setIsShuffle] = useState(false);
  const [isRepeat, setIsRepeat] = useState(false);
  const [queue, setQueue] = useState<Song[]>([]);
  const [currentQueueIndex, setCurrentQueueIndex] = useState(0);

  // Deck perspective active index
  const [activeDeckIndex, setActiveDeckIndex] = useState(0);

  // Library & Playlist state
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<Song[]>([]);

  // Audio Ref
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Fetch initial songs & playlists
  useEffect(() => {
    fetchSongs();
    fetchPlaylists();
  }, []);

  // Update volume
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  // Live Online Search Effect
  useEffect(() => {
    if (currentView !== 'search' && currentView !== 'deck') return;
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    const delayDebounce = setTimeout(async () => {
      try {
        const res = await fetch(`http://localhost:5000/api/songs/search?q=${encodeURIComponent(searchQuery)}`);
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setSearchResults(data);
          return;
        }
      } catch (e) {}

      // Direct client fallback to iTunes Global Search API
      try {
        const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(searchQuery)}&entity=song&limit=30`);
        const data = await res.json();
        if (data.results && Array.isArray(data.results)) {
          const results = data.results.map((track: any, idx: number) => ({
            _id: `itunes_${track.trackId || idx}`,
            title: track.trackName,
            artist: track.artistName || 'Unknown Artist',
            album: track.collectionName || 'Single',
            duration: Math.floor((track.trackTimeMillis || 180000) / 1000),
            url: track.previewUrl || 'https://dl.dropboxusercontent.com/s/sample_music.mp3',
            coverUrl: track.artworkUrl100 ? track.artworkUrl100.replace('100x100bb', '600x600bb') : 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=400&q=80',
            moods: ['Happy', 'Party']
          }));
          setSearchResults(results);
        }
      } catch (clientSearchErr) {
        console.error("Direct iTunes search failed:", clientSearchErr);
      }
    }, 300);

    return () => clearTimeout(delayDebounce);
  }, [searchQuery, currentView]);

  // Audio Time Updates
  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
      setDuration(audioRef.current.duration || 0);
    }
  };

  const handleAudioEnded = () => {
    handleNextSong();
  };

  // API Service Calls
  const fetchSongs = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/songs');
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        setSongs(data);
        setQueue(data);
        if (!currentSong) {
          setCurrentSong(data[0]);
        }
      }
    } catch (e) {
      console.warn("Failed fetching songs from backend, loading default seeds:", e);
      const FALLBACK_LIBRARY: Song[] = [
        {
          _id: "s1",
          title: "Blinding Lights",
          artist: "The Weeknd",
          album: "After Hours (2020)",
          duration: 200,
          url: "http://localhost:5000/songs/dil_chahta_hai.mp3",
          coverUrl: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=400&q=80",
          moods: ["Happy", "Party"]
        },
        {
          _id: "s2",
          title: "See You Again",
          artist: "Wiz Khalifa ft. Charlie Puth",
          album: "Furious 7 (2015)",
          duration: 229,
          url: "http://localhost:5000/songs/jaane_kyon.mp3",
          coverUrl: "https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=400&q=80",
          moods: ["Happy", "Study"]
        },
        {
          _id: "s3",
          title: "Naughty Boy",
          artist: "La La La",
          album: "Hotel Cabana (2013)",
          duration: 220,
          url: "http://localhost:5000/songs/woh_ladki.mp3",
          coverUrl: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=400&q=80",
          moods: ["Party", "Travel"]
        },
        {
          _id: "s4",
          title: "Starboy",
          artist: "The Weeknd",
          album: "Starboy (2016)",
          duration: 230,
          url: "http://localhost:5000/songs/kaisi_hai_rut.mp3",
          coverUrl: "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=400&q=80",
          moods: ["Party", "Workout"]
        },
        {
          _id: "s5",
          title: "Dil Chahta Hai",
          artist: "Shankar Mahadevan",
          album: "Dil Chahta Hai (2001)",
          duration: 311,
          url: "http://localhost:5000/songs/dil_chahta_hai.mp3",
          coverUrl: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&q=80",
          moods: ["Happy", "Travel"]
        }
      ];
      setSongs(FALLBACK_LIBRARY);
      setQueue(FALLBACK_LIBRARY);
      if (!currentSong) {
        setCurrentSong(FALLBACK_LIBRARY[0]);
      }
    }
  };

  const fetchPlaylists = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/playlists', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (Array.isArray(data)) {
        setPlaylists(data);
      }
    } catch (e) {}
  };

  // Playback Control Handlers
  const handleSongPlay = (song: Song, customQueue?: Song[]) => {
    playClick();
    const activeQueue = customQueue || (searchResults.length > 0 ? searchResults : songs);
    setQueue(activeQueue);
    const index = activeQueue.findIndex(s => s._id === song._id);
    setCurrentQueueIndex(index !== -1 ? index : 0);
    setCurrentSong(song);
    setIsPlaying(true);

    if (audioRef.current) {
      audioRef.current.src = song.url;
      audioRef.current.play().catch(_err => {
        console.warn("Playback gesture policy blocked auto-start.");
      });
    }
  };

  const handlePlayPause = () => {
    if (!currentSong && songs.length > 0) {
      handleSongPlay(songs[0]);
      return;
    }
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current.play().catch(_e => {});
        setIsPlaying(true);
      }
    }
  };

  const handleStop = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsPlaying(false);
      setCurrentTime(0);
    }
  };

  const findSimilarVibeSong = (current: Song, targetList: Song[]): Song | null => {
    if (!current || !targetList || targetList.length <= 1) return null;
    const currentMoods = current.moods || [];
    const candidates = targetList.filter(song => {
      if (song._id === current._id) return false;
      const songMoods = song.moods || [];
      return songMoods.some(mood => currentMoods.includes(mood));
    });
    if (candidates.length > 0) {
      return candidates[Math.floor(Math.random() * candidates.length)];
    }
    return null;
  };

  const handleNextSong = () => {
    if (queue.length === 0) return;

    if (isRepeat && currentSong) {
      handleSongPlay(currentSong, queue);
      return;
    }

    if (currentSong) {
      let nextVibeSong = findSimilarVibeSong(currentSong, queue);
      if (!nextVibeSong) {
        nextVibeSong = findSimilarVibeSong(currentSong, songs);
      }
      if (nextVibeSong) {
        handleSongPlay(nextVibeSong, queue);
        return;
      }
    }

    let nextIdx = currentQueueIndex + 1;
    if (isShuffle) {
      nextIdx = Math.floor(Math.random() * queue.length);
    } else if (nextIdx >= queue.length) {
      nextIdx = 0;
    }
    
    if (nextIdx < queue.length) {
      handleSongPlay(queue[nextIdx], queue);
    }
  };

  const handlePrevSong = () => {
    if (queue.length === 0) return;
    let prevIdx = currentQueueIndex - 1;
    if (prevIdx < 0) {
      prevIdx = isRepeat ? queue.length - 1 : 0;
    }
    handleSongPlay(queue[prevIdx], queue);
  };

  const handleSeek = (time: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  // Playlist Manager Operations
  const handleCreatePlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlaylistName.trim()) return;
    playClick();

    try {
      const res = await fetch('http://localhost:5000/api/playlists/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: newPlaylistName.trim() })
      });
      const data = await res.json();
      setPlaylists(prev => [...prev, data]);
      setNewPlaylistName('');
      setSelectedPlaylistId(data._id);
      setCurrentView('playlists');
    } catch (err) {}
  };

  const handleAddSongToPlaylist = async (playlistId: string, songId: string) => {
    playClick();
    const playlist = playlists.find(p => p._id === playlistId);
    if (!playlist) return;
    
    const updatedSongs = [...playlist.songs, songId];
    try {
      const res = await fetch(`http://localhost:5000/api/playlists/${playlistId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: playlist.name, songs: updatedSongs })
      });
      const data = await res.json();
      setPlaylists(prev => prev.map(p => p._id === playlistId ? data : p));
      playOnlineChime();
    } catch (err) {}
  };

  const handleDeletePlaylist = async (playlistId: string) => {
    playClick();
    try {
      await fetch(`http://localhost:5000/api/playlists/${playlistId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setPlaylists(prev => prev.filter(p => p._id !== playlistId));
      setSelectedPlaylistId(null);
      setCurrentView('songs');
    } catch (err) {}
  };

  const handleAiPlay = (_playlistName: string, generatedSongs: Song[]) => {
    if (generatedSongs.length === 0) return;
    setQueue(generatedSongs);
    setCurrentQueueIndex(0);
    handleSongPlay(generatedSongs[0], generatedSongs);
  };

  const handleAiSave = async (playlistName: string, generatedSongs: Song[]) => {
    try {
      const res = await fetch('http://localhost:5000/api/playlists/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: playlistName })
      });
      const newPlaylist = await res.json();
      
      const songIds = generatedSongs.map(s => s._id);
      const updateRes = await fetch(`http://localhost:5000/api/playlists/${newPlaylist._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: newPlaylist.name, songs: songIds })
      });
      const finalPlaylist = await updateRes.json();
      
      setPlaylists(prev => [...prev, finalPlaylist]);
      alert(`AI Deck saved as "${playlistName}" in Synkra library!`);
    } catch (e) {
      playError();
      alert("Failed saving AI Playlist.");
    }
  };

  const activeDisplaySongs = () => {
    if (searchResults.length > 0 && searchQuery.trim()) {
      return searchResults;
    }
    if (currentView === 'playlists' && selectedPlaylistId) {
      const activeList = playlists.find(p => p._id === selectedPlaylistId);
      if (!activeList) return [];
      return songs.filter(s => activeList.songs.includes(s._id));
    }
    return songs;
  };

const getThemeClass = (song: Song | null): string => {
  if (!song) return 'bg-theme-party';
  const moods = song.moods || [];
  const title = (song.title + ' ' + song.artist).toLowerCase();

  if (moods.includes('Workout') || moods.includes('Gaming') || moods.includes('Hype') || title.includes('rock') || title.includes('hype') || title.includes('rap')) {
    return 'bg-theme-hype';
  }
  if (moods.includes('Sleep') || moods.includes('Study') || moods.includes('Rainy Day') || moods.includes('Chill') || title.includes('chill') || title.includes('night') || title.includes('slow')) {
    return 'bg-theme-chill';
  }
  if (moods.includes('Acoustic') || moods.includes('Focus') || title.includes('acoustic') || title.includes('lo-fi')) {
    return 'bg-theme-study';
  }
  return 'bg-theme-party';
};

  const deckSongs = searchResults.length > 0 ? searchResults : songs;

  return (
    <div className={`w-screen h-screen flex flex-col justify-between overflow-hidden relative select-none font-sans text-white transition-all duration-700 ${getThemeClass(currentSong)}`}>
      {/* Hidden Audio Engine */}
      <audio
        ref={audioRef}
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleAudioEnded}
        crossOrigin="anonymous"
      />

      {/* Top Glass Navbar */}
      <header className="w-full h-16 px-6 flex items-center justify-between z-40 relative">
        {/* Brand Logo */}
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => { playClick(); setCurrentView('deck'); }}>
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 to-yellow-400 p-0.5 shadow-lg">
            <div className="w-full h-full bg-black/40 backdrop-blur-md rounded-[10px] flex items-center justify-center text-amber-300">
              <Zap size={20} />
            </div>
          </div>
          <span className="text-xl font-extrabold tracking-tight drop-shadow">Synkra</span>
        </div>

        {/* Center Navigation Glass Pills */}
        <nav className="flex items-center gap-1.5 glass-pill px-2 py-1 rounded-full border border-white/15">
          <button
            onClick={() => { playClick(); setCurrentView('deck'); }}
            className={`px-4 py-1.5 rounded-full text-xs font-extrabold transition-all cursor-pointer ${currentView === 'deck' ? 'bg-amber-500 text-black shadow-md' : 'text-amber-100/70 hover:text-white'}`}
          >
            3D Deck
          </button>
          <button
            onClick={() => { playClick(); setCurrentView('songs'); }}
            className={`px-4 py-1.5 rounded-full text-xs font-extrabold transition-all cursor-pointer ${currentView === 'songs' ? 'bg-amber-500 text-black shadow-md' : 'text-amber-100/70 hover:text-white'}`}
          >
            Catalog
          </button>
          <button
            onClick={() => { playClick(); setCurrentView('playlists'); }}
            className={`px-4 py-1.5 rounded-full text-xs font-extrabold transition-all cursor-pointer ${currentView === 'playlists' ? 'bg-amber-500 text-black shadow-md' : 'text-amber-100/70 hover:text-white'}`}
          >
            Playlists ({playlists.length})
          </button>
          <button
            onClick={() => { playClick(); setCurrentView('ai'); }}
            className={`px-4 py-1.5 rounded-full text-xs font-extrabold transition-all cursor-pointer flex items-center gap-1 ${currentView === 'ai' ? 'bg-amber-500 text-black shadow-md' : 'text-amber-100/70 hover:text-white'}`}
          >
            <Sparkles size={13} />
            <span>AI Assistant</span>
          </button>
          <button
            onClick={() => { playClick(); setCurrentView('lyrics'); }}
            className={`px-4 py-1.5 rounded-full text-xs font-extrabold transition-all cursor-pointer flex items-center gap-1 ${currentView === 'lyrics' ? 'bg-amber-500 text-black shadow-md' : 'text-amber-100/70 hover:text-white'}`}
          >
            <Mic size={13} />
            <span>Karaoke</span>
          </button>
        </nav>

        {/* Right Search Input & User Avatar */}
        <div className="flex items-center gap-4">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-amber-200/60" />
            <input
              type="text"
              placeholder="Search tracks, artists..."
              value={searchQuery}
              onChange={e => { setSearchQuery(e.target.value); if (currentView !== 'search') setCurrentView('search'); }}
              className="w-48 focus:w-60 px-8 py-1.5 bg-black/30 border border-white/15 rounded-full text-xs text-white placeholder-amber-200/40 outline-none focus:border-amber-400/60 transition-all font-medium"
            />
          </div>

          <div className="flex items-center gap-2 bg-black/20 border border-white/10 px-3 py-1 rounded-full">
            <img src={avatarUrl || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${username}`} alt="" className="w-6 h-6 rounded-full border border-amber-400/40 object-cover" />
            <span className="text-xs font-bold text-amber-100">{username}</span>
          </div>

          <button
            onClick={() => { playClick(); onLogout(); }}
            className="p-2 rounded-full bg-white/10 hover:bg-red-500/20 hover:text-red-300 text-amber-100/70 border border-white/10 transition-all cursor-pointer"
            title="Log Out"
          >
            <LogOut size={16} />
          </button>
        </div>
      </header>

      {/* Main Studio Viewport */}
      <main className="flex-1 w-full min-h-0 relative flex items-center justify-center p-6 z-30">
        
        {/* ================= VIEW 1: 3D PERSPECTIVE ALBUM CAROUSEL DECK ================= */}
        {currentView === 'deck' && (
          <div className="w-full h-full flex flex-col items-center justify-center relative perspective-stage animate-fade-in-up">
            
            {/* Dynamic Animated Floating Vinyl Sticker Badge */}
            <div className="absolute top-2 right-6 z-40 flex items-center gap-3 bg-black/40 border border-white/20 backdrop-blur-xl p-2.5 pr-4 rounded-2xl shadow-2xl animate-float-slow transition-all duration-500">
              <div className="relative w-11 h-11 flex items-center justify-center shrink-0">
                <div 
                  className="w-11 h-11 rounded-full bg-gradient-to-tr from-zinc-900 via-zinc-800 to-zinc-900 border border-zinc-700 flex items-center justify-center shadow-md animate-spin-slow"
                  style={{ animationPlayState: isPlaying ? 'running' : 'paused' }}
                >
                  <div className="w-4 h-4 rounded-full overflow-hidden border border-amber-400/60 shadow-inner">
                    {currentSong ? (
                      <img src={currentSong.coverUrl} alt="Sticker" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-amber-500" />
                    )}
                  </div>
                  <div className="absolute w-1.5 h-1.5 rounded-full bg-black border border-zinc-600" />
                </div>
              </div>

              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-1">
                  <span className="text-[9.5px] bg-amber-500/20 text-amber-300 font-extrabold px-2 py-0.5 rounded-full border border-amber-400/30 uppercase tracking-wider">
                    {currentSong?.moods?.[0] || 'VIBE MATCH'}
                  </span>
                </div>
                <span className="font-extrabold text-xs text-white truncate max-w-[130px] mt-0.5">
                  {currentSong ? currentSong.title : 'Synkra Audio Engine'}
                </span>
                <span className="text-[10px] text-amber-200/70 truncate max-w-[130px]">
                  {currentSong ? currentSong.artist : 'Select a track'}
                </span>
              </div>
            </div>

            {/* Header Stage Badge */}
            <div className="absolute top-2 flex flex-col items-center text-center">
              <div className="flex items-center gap-1.5 text-xs text-amber-200/80 uppercase tracking-widest font-extrabold mb-1">
                <Sparkles size={14} className="text-amber-400" />
                <span>SYNKRA 3D FLOATING AUDIO DECK</span>
              </div>
              <p className="text-xs text-amber-100/60">Click any album card to select or double-click to play</p>
            </div>

            {/* 3D Cards Carousel Stage matching reference image */}
            <div className="w-full max-w-5xl h-[360px] flex items-center justify-center preserve-3d relative">
              {deckSongs.slice(0, 7).map((song, idx) => {
                const offset = idx - activeDeckIndex;
                const isCenter = idx === activeDeckIndex;
                
                // Calculate 3D transforms
                const rotateY = offset * 18; // 3D perspective angle
                const translateX = offset * 140; // horizontal card offset
                const translateZ = isCenter ? 80 : -Math.abs(offset) * 70; // depth
                const opacity = Math.max(0.4, 1 - Math.abs(offset) * 0.25);
                const scale = isCenter ? 1.15 : Math.max(0.8, 1 - Math.abs(offset) * 0.12);

                return (
                  <div
                    key={song._id}
                    onClick={() => { playClick(); setActiveDeckIndex(idx); }}
                    onDoubleClick={() => handleSongPlay(song, deckSongs)}
                    style={{
                      transform: `translateX(${translateX}px) translateZ(${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                      opacity,
                      zIndex: 30 - Math.abs(offset) * 5
                    }}
                    className={`absolute w-64 h-80 rounded-3xl p-3.5 flex flex-col justify-between transition-all duration-500 ease-out cursor-pointer select-none border synkra-card-shadow ${
                      isCenter 
                        ? 'bg-gradient-to-b from-amber-500/20 via-black/50 to-black/80 border-amber-400/60 amber-glow' 
                        : 'bg-black/40 border-white/15 hover:border-amber-400/40 backdrop-blur-xl'
                    }`}
                  >
                    {/* Album Art Container */}
                    <div className="w-full h-52 rounded-2xl overflow-hidden relative shadow-lg bg-black border border-white/10 group">
                      <img src={song.coverUrl} alt={song.title} className="w-full h-full object-cover" />
                      
                      {/* Play overlay button on center card */}
                      <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <button
                          onClick={(e) => { e.stopPropagation(); handleSongPlay(song, deckSongs); }}
                          className="w-12 h-12 rounded-full bg-amber-500 text-black flex items-center justify-center shadow-xl hover:scale-110 transition-transform"
                        >
                          <Play size={24} className="fill-current ml-0.5" />
                        </button>
                      </div>
                    </div>

                    {/* Song Info Details */}
                    <div className="flex flex-col gap-0.5 px-1 text-center">
                      <h3 className="font-extrabold text-base text-white truncate drop-shadow">{song.title}</h3>
                      <p className="text-xs text-amber-200/70 truncate">{song.artist}</p>
                    </div>

                    {/* Bottom Action bar on active card */}
                    {isCenter && (
                      <div className="flex justify-center pt-1">
                        <button
                          onClick={(e) => { e.stopPropagation(); handleSongPlay(song, deckSongs); }}
                          className="w-full py-1.5 bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-black font-extrabold text-xs rounded-xl shadow-md cursor-pointer flex items-center justify-center gap-1.5 transition-all"
                        >
                          <Play size={14} className="fill-current" />
                          <span>PLAY TRACK</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {deckSongs.length === 0 && (
                <div className="text-amber-200/60 font-medium text-sm italic">
                  No songs available in deck catalog.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= VIEW 2: SONGS CATALOG & SEARCH TABLE ================= */}
        {(currentView === 'songs' || currentView === 'search' || currentView === 'playlists') && (
          <div className="w-full max-w-4xl h-full max-h-[500px] glass-card rounded-3xl p-6 flex flex-col border border-amber-500/20 shadow-2xl min-h-0 animate-fade-in-up">
            {/* Header */}
            <div className="flex justify-between items-center pb-4 mb-4 border-b border-white/10">
              <div>
                <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
                  <Music className="text-amber-400" size={20} />
                  <span>
                    {currentView === 'playlists'
                      ? playlists.find(p => p._id === selectedPlaylistId)?.name || 'Playlist Catalog'
                      : currentView === 'search'
                      ? `Search Results for "${searchQuery}"`
                      : 'All Synkra Tracks'}
                  </span>
                </h2>
                <p className="text-xs text-amber-200/70 mt-0.5">Double click or press play to stream high quality audio</p>
              </div>

              {currentView === 'playlists' && selectedPlaylistId && (
                <button
                  onClick={() => handleDeletePlaylist(selectedPlaylistId)}
                  className="px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-400/30 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Trash2 size={14} />
                  <span>Delete Playlist</span>
                </button>
              )}
            </div>

            {/* Create Playlist Form */}
            {currentView === 'playlists' && (
              <form onSubmit={handleCreatePlaylist} className="flex gap-2 mb-4">
                <input
                  type="text"
                  placeholder="New playlist folder name..."
                  value={newPlaylistName}
                  onChange={e => setNewPlaylistName(e.target.value)}
                  className="flex-1 px-4 py-2 bg-black/40 border border-white/15 rounded-xl text-xs text-white outline-none focus:border-amber-400/60"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-gradient-to-r from-amber-500 to-yellow-400 text-black font-extrabold text-xs rounded-xl shadow cursor-pointer flex items-center gap-1"
                >
                  <FolderPlus size={14} />
                  <span>Create</span>
                </button>
              </form>
            )}

            {/* Track Listing Table */}
            <div className="flex-1 overflow-y-auto border border-white/10 rounded-2xl">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-black/30 text-amber-200/80 font-bold border-b border-white/10 sticky top-0">
                    <th className="p-3 pl-4">#</th>
                    <th className="p-3">Track Title</th>
                    <th className="p-3">Artist</th>
                    <th className="p-3">Album</th>
                    <th className="p-3 text-right pr-4">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {activeDisplaySongs().map((song, idx) => (
                    <tr
                      key={song._id}
                      onDoubleClick={() => handleSongPlay(song, activeDisplaySongs())}
                      className={`hover:bg-white/10 transition-colors cursor-pointer group ${
                        currentSong?._id === song._id ? 'bg-amber-500/15 text-amber-300 font-bold' : 'text-white'
                      }`}
                    >
                      <td className="p-3 pl-4 text-amber-200/50">{idx + 1}</td>
                      <td className="p-3 font-semibold">
                        <div className="flex items-center gap-3">
                          <img src={song.coverUrl} alt="" className="w-8 h-8 rounded-lg object-cover border border-white/10 shrink-0" />
                          <span className="truncate max-w-[180px]">{song.title}</span>
                        </div>
                      </td>
                      <td className="p-3 text-amber-200/80 truncate max-w-[140px]">{song.artist}</td>
                      <td className="p-3 text-amber-200/60 truncate max-w-[140px]">{song.album}</td>
                      <td className="p-3 text-right pr-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleSongPlay(song, activeDisplaySongs())}
                            className="p-1.5 rounded-lg bg-amber-500/20 text-amber-300 hover:bg-amber-500 hover:text-black transition-all cursor-pointer"
                            title="Play Track"
                          >
                            <Play size={14} className="fill-current" />
                          </button>

                          {playlists.length > 0 && (
                            <select
                              onChange={(e) => { if (e.target.value) handleAddSongToPlaylist(e.target.value, song._id); }}
                              className="bg-black/40 text-amber-200 border border-white/15 rounded-lg text-[10.5px] p-1 outline-none cursor-pointer"
                              defaultValue=""
                            >
                              <option value="" disabled>+ Playlist</option>
                              {playlists.map(p => (
                                <option key={p._id} value={p._id}>{p.name}</option>
                              ))}
                            </select>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}

                  {activeDisplaySongs().length === 0 && (
                    <tr>
                      <td colSpan={5} className="text-center py-12 text-amber-200/50 italic text-xs">
                        No songs found matching current catalog view.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================= VIEW 3: AI ASSISTANT ================= */}
        {currentView === 'ai' && (
          <div className="w-full max-w-3xl h-full max-h-[500px]">
            <AiAssistant
              token={token}
              onPlayPlaylist={handleAiPlay}
              onSavePlaylist={handleAiSave}
            />
          </div>
        )}

        {/* ================= VIEW 4: KARAOKE LYRICS ================= */}
        {currentView === 'lyrics' && (
          <div className="w-full max-w-3xl h-full max-h-[500px]">
            <KaraokeLyrics currentSong={currentSong} currentTime={currentTime} token={token} />
          </div>
        )}
      </main>

      {/* Floating Translucent Glass Audio Bar (Bottom Dock) */}
      <footer className="w-full pb-4 z-40 relative">
        <WinampPlayer
          currentSong={currentSong}
          isPlaying={isPlaying}
          onPlayPause={handlePlayPause}
          onStop={handleStop}
          onNext={handleNextSong}
          onPrev={handlePrevSong}
          currentTime={currentTime}
          duration={duration}
          onSeek={handleSeek}
          volume={volume}
          onVolumeChange={setVolume}
          isShuffle={isShuffle}
          onToggleShuffle={() => setIsShuffle(!isShuffle)}
          isRepeat={isRepeat}
          onToggleRepeat={() => setIsRepeat(!isRepeat)}
          audioRef={audioRef}
          onToggleLyrics={() => setCurrentView('lyrics')}
          onToggleAi={() => setCurrentView('ai')}
        />
      </footer>
    </div>
  );
};
