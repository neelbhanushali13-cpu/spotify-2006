import React, { useState, useEffect, useRef } from 'react';
import { WinampPlayer } from './WinampPlayer';
import { MsnBuddyList } from './MsnBuddyList';
import type { Buddy } from './MsnBuddyList';
import { MsnChatWindow } from './MsnChatWindow';
import { AiAssistant } from './AiAssistant';
import { RetroModules } from './RetroModules';
import { CdBurner } from './CdBurner';
import { KaraokeLyrics } from './KaraokeLyrics';
import { playClick, playOnlineChime, playError } from '../utils/soundSynth';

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

const WALLPAPERS = [
  { name: 'Windows Bliss', url: 'https://images.unsplash.com/photo-1500627869374-13cd993b1115?q=80&w=1200' },
  { name: 'Windows Royal Blue', url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=1200' },
  { name: 'XP Autumn Olive', url: 'https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?q=80&w=1200' },
  { name: 'Classic Solid Teal', url: 'solid-teal' }
];

const MOCK_BUDDY_TRACKS = [
  "Welcome to the Black Parade - My Chemical Romance",
  "Hips Don't Lie - Shakira",
  "Toxic - Britney Spears",
  "In the End - Linkin Park",
  "SexyBack - Justin Timberlake",
  "Chasing Cars - Snow Patrol",
  "Crazy - Gnarls Barkley",
  "Boulevard of Broken Dreams - Green Day",
  "You're Beautiful - James Blunt",
  "Mr. Brightside - The Killers"
];

type WorkspaceView = 'songs' | 'search' | 'playlists' | 'moods' | 'ai' | 'chat' | 'burn' | 'lyrics';

// Twinkle Sparkle Component for Y2K look
const Y2kSparkle: React.FC<{ className?: string }> = ({ className = "" }) => (
  <svg 
    className={`w-3.5 h-3.5 text-yellow-300 animate-sparkle ${className}`} 
    viewBox="0 0 100 100" 
    fill="currentColor"
  >
    <path d="M50 0 L54 44 L100 50 L54 56 L50 100 L46 56 L0 50 L46 44 Z" />
  </svg>
);

export const Dashboard: React.FC<DashboardProps> = ({ token, username, avatarUrl, onLogout }) => {
  // --- WORKSPACE NAVIGATION STATE ---
  const [currentView, setCurrentView] = useState<WorkspaceView>('songs');
  const [wallpaperIdx, setWallpaperIdx] = useState(0);
  const [crtActive, setCrtActive] = useState(false);

  // --- AUDIO PLAYBACK STATE ---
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

  // --- MUSIC LIBRARY & PLAYLIST STATE ---
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMood, setSelectedMood] = useState('Happy');
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloadingSongName, setDownloadingSongName] = useState('');
  const [searchResults, setSearchResults] = useState<Song[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // --- MSN CHAT / PRESENCE STATE ---
  const [buddies, setBuddies] = useState<Buddy[]>([]);
  const [myPresence, setMyPresence] = useState({ username, status: 'Online', customStatus: 'Listening to Spotify 2006', avatarUrl });
  const [activeChatFriend, setActiveChatFriend] = useState<string | null>(null);
  const [messagesByFriend, setMessagesByFriend] = useState<Record<string, any[]>>({});
  const [friendTyping, setFriendTyping] = useState<Record<string, boolean>>({});

  // --- SYSTEM TRAY CLOCK STATE ---
  const [systemTime, setSystemTime] = useState('');

  // --- REFS ---
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Update clock every second
  useEffect(() => {
    const timer = setInterval(() => {
      const d = new Date();
      setSystemTime(d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch initial songs, playlists, buddies
  useEffect(() => {
    fetchSongs();
    fetchPlaylists();
    fetchBuddies();

    const buddyPoller = setInterval(fetchBuddies, 4000);
    return () => clearInterval(buddyPoller);
  }, []);

  // Polling chat messages for current chat session
  useEffect(() => {
    if (!activeChatFriend) return;

    fetchChatMessages(activeChatFriend);
    const chatPoller = setInterval(() => {
      fetchChatMessages(activeChatFriend);
    }, 2000);

    return () => clearInterval(chatPoller);
  }, [activeChatFriend]);

  // Audio volume hook
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  // Update my custom status based on active playback song
  useEffect(() => {
    if (currentSong && isPlaying) {
      setMyPresence(prev => ({
        ...prev,
        customStatus: `🎵 Listening to: ${currentSong.title} - ${currentSong.artist}`
      }));
    } else {
      setMyPresence(prev => ({
        ...prev,
        customStatus: 'Listening to Spotify 2006'
      }));
    }
  }, [currentSong, isPlaying]);

  // MSN Buddy Custom status music rotation
  useEffect(() => {
    if (buddies.length === 0) return;
    const interval = setInterval(() => {
      setBuddies(prev => {
        return prev.map(buddy => {
          if (buddy.status !== 'Offline' && Math.random() < 0.3) {
            const randomSong = MOCK_BUDDY_TRACKS[Math.floor(Math.random() * MOCK_BUDDY_TRACKS.length)];
            return {
              ...buddy,
              customStatus: `🎵 Listening to: ${randomSong}`
            };
          }
          return buddy;
        });
      });
    }, 12000);
    return () => clearInterval(interval);
  }, [buddies.length]);

  // Live Online Search Effect
  useEffect(() => {
    if (currentView !== 'search') return;
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    const delayDebounce = setTimeout(async () => {
      setIsSearching(true);
      try {
        // Try local backend first
        const res = await fetch(`http://localhost:5000/api/songs/search?q=${encodeURIComponent(searchQuery)}`);
        const data = await res.json();
        if (Array.isArray(data)) {
          setSearchResults(data);
        }
      } catch (e) {
        console.warn("Local search failed. Querying public JioSaavn API directly from browser...", e);
        try {
          const res = await fetch(`https://saavn.sumit.co/api/search/songs?query=${encodeURIComponent(searchQuery)}`);
          const saavnJson = await res.json();
          if (saavnJson.success && saavnJson.data && saavnJson.data.results) {
            const results = saavnJson.data.results.map((song: any, idx: number) => {
              const img = song.image ? (song.image.find((i: any) => i.quality === '150x150') || song.image[song.image.length - 1] || {}).url : '';
              const audio = song.downloadUrl ? (song.downloadUrl.find((a: any) => a.quality === '160kbps') || song.downloadUrl.find((a: any) => a.quality === '320kbps') || song.downloadUrl[song.downloadUrl.length - 1] || {}).url : '';
              return {
                _id: `online_${song.id || idx}`,
                title: song.name,
                artist: song.artists?.primary?.map((a: any) => a.name).join(', ') || 'Unknown Artist',
                album: song.album?.name || 'Single',
                duration: parseInt(song.duration) || 200,
                url: audio,
                coverUrl: img || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&q=80',
                moods: ['Happy', 'Party']
              };
            });
            setSearchResults(results);
          }
        } catch (clientSearchErr) {
          console.error("Direct client search failed:", clientSearchErr);
        }
      } finally {
        setIsSearching(false);
      }
    }, 400); // 400ms debounce

    return () => clearTimeout(delayDebounce);
  }, [searchQuery, currentView]);

  // Playback handlers
  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
      setDuration(audioRef.current.duration || 0);
    }
  };

  const handleAudioEnded = () => {
    handleNextSong();
  };

  // --- API SERVICE LOGIC ---
  const fetchSongs = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/songs');
      const data = await res.json();
      if (Array.isArray(data)) {
        setSongs(data);
        setQueue(data);
      }
    } catch (e) {
      console.warn("Failed fetching songs from server, loading seeded fallback database:", e);
      const FALLBACK_LIBRARY: Song[] = [
        {
          _id: "s1",
          title: "Dil Chahta Hai",
          artist: "Shankar Mahadevan",
          album: "Dil Chahta Hai (2001)",
          duration: 311,
          url: "http://localhost:5000/songs/dil_chahta_hai.mp3",
          coverUrl: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&q=80",
          moods: ["Happy", "Travel", "Workout"]
        },
        {
          _id: "s2",
          title: "Jaane Kyon",
          artist: "Udit Narayan, Alka Yagnik",
          album: "Dil Chahta Hai (2001)",
          duration: 278,
          url: "http://localhost:5000/songs/jaane_kyon.mp3",
          coverUrl: "https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=300&q=80",
          moods: ["Happy", "Study", "Sleep"]
        },
        {
          _id: "s3",
          title: "Woh Ladki Hai Kahan",
          artist: "Shaan, Kavita Krishnamurthy",
          album: "Dil Chahta Hai (2001)",
          duration: 307,
          url: "http://localhost:5000/songs/woh_ladki.mp3",
          coverUrl: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300&q=80",
          moods: ["Party", "Happy", "Travel"]
        },
        {
          _id: "s4",
          title: "Kaisi Hai Yeh Rut",
          artist: "Srinivas",
          album: "Dil Chahta Hai (2001)",
          duration: 329,
          url: "http://localhost:5000/songs/kaisi_hai_rut.mp3",
          coverUrl: "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=300&q=80",
          moods: ["Sleep", "Rainy Day", "Study"]
        },
        {
          _id: "s5",
          title: "Koi Kahe Kehta Rahe",
          artist: "Shankar Mahadevan, Shaan, Udit Narayan",
          album: "Dil Chahta Hai (2001)",
          duration: 346,
          url: "http://localhost:5000/songs/koi_kahe.mp3",
          coverUrl: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&q=80",
          moods: ["Party", "Workout", "Gaming"]
        },
        {
          _id: "s6",
          title: "Akash's Love Theme",
          artist: "Shankar-Ehsaan-Loy",
          album: "Dil Chahta Hai (2001)",
          duration: 130,
          url: "http://localhost:5000/songs/akash_theme.mp3",
          coverUrl: "https://images.unsplash.com/photo-1506157786151-b8491531f063?w=300&q=80",
          moods: ["Sleep", "Study"]
        },
        {
          _id: "s7",
          title: "Tanhayee",
          artist: "Sonu Nigam",
          album: "Dil Chahta Hai (2001)",
          duration: 370,
          url: "http://localhost:5000/songs/tanhayee.mp3",
          coverUrl: "https://images.unsplash.com/photo-1487180142328-0c4e37023af5?w=300&q=80",
          moods: ["Sleep", "Rainy Day", "Study"]
        },
        {
          _id: "s8",
          title: "Dil Chahta Hai (Reprise)",
          artist: "Shankar Mahadevan",
          album: "Dil Chahta Hai (2001)",
          duration: 258,
          url: "http://localhost:5000/songs/dil_chahta_reprise.mp3",
          coverUrl: "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=300&q=80",
          moods: ["Happy", "Travel"]
        }
      ];
      setSongs(FALLBACK_LIBRARY);
      setQueue(FALLBACK_LIBRARY);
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

  const fetchBuddies = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/friends', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      
      if (Array.isArray(data)) {
        if (buddies.length > 0) {
          data.forEach((newBuddy: Buddy) => {
            const oldBuddy = buddies.find(b => b.username === newBuddy.username);
            if (oldBuddy && oldBuddy.status === 'Offline' && newBuddy.status !== 'Offline') {
              playOnlineChime();
            }
          });
        }
        setBuddies(data);
      }
    } catch (e) {}
  };

  const fetchChatMessages = async (friend: string) => {
    try {
      const res = await fetch(`http://localhost:5000/api/chat/messages?friend=${friend}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      
      if (Array.isArray(data)) {
        setMessagesByFriend(prev => {
          const oldMsgs = prev[friend] || [];
          if (data.length > oldMsgs.length) {
            const lastMsg = data[data.length - 1];
            if (lastMsg.sender === friend) {
              setFriendTyping(pt => ({ ...pt, [friend]: false }));
              playOnlineChime();
            }
          }
          return { ...prev, [friend]: data };
        });
      }
    } catch (e) {}
  };

  // --- AUDIO LOGIC ---
  const handleSongPlay = (song: Song, customQueue?: Song[]) => {
    playClick();
    const activeQueue = customQueue || songs;
    setQueue(activeQueue);
    const index = activeQueue.findIndex(s => s._id === song._id);
    setCurrentQueueIndex(index !== -1 ? index : 0);
    setCurrentSong(song);
    setIsPlaying(true);

    updatePresence(myPresence.status as any, `Listening to ${song.title} - ${song.artist}`);

    if (audioRef.current) {
      audioRef.current.src = song.url;
      audioRef.current.play().catch(_err => {
        console.warn("Playback blocked by browser user gesture policy.");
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
      // Check if they share at least one mood tag
      return songMoods.some(mood => currentMoods.includes(mood));
    });
    if (candidates.length > 0) {
      return candidates[Math.floor(Math.random() * candidates.length)];
    }
    return null;
  };

  const handleNextSong = () => {
    if (queue.length === 0) return;

    // 1. If repeat mode is on, replay the current track
    if (isRepeat && currentSong) {
      handleSongPlay(currentSong, queue);
      return;
    }

    // 2. Try to find a song of the same vibe/mood
    if (currentSong) {
      // Look inside the active playlist/queue first
      let nextVibeSong = findSimilarVibeSong(currentSong, queue);
      if (!nextVibeSong) {
        // Fall back to searching the entire song library catalog
        nextVibeSong = findSimilarVibeSong(currentSong, songs);
      }
      if (nextVibeSong) {
        handleSongPlay(nextVibeSong, queue);
        return;
      }
    }

    // 3. Fallback: standard sequential queue rotation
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

  // --- PLAYLIST OPERATIONS ---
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
    } catch (e) {}
  };

  const handleRemoveSongFromPlaylist = async (playlistId: string, songId: string) => {
    playClick();
    const playlist = playlists.find(p => p._id === playlistId);
    if (!playlist) return;
    
    const updatedSongs = playlist.songs.filter(id => id !== songId);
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
    } catch (e) {}
  };

  const handleDeletePlaylist = async (playlistId: string) => {
    playClick();
    if (!window.confirm("Are you sure you want to delete this playlist?")) return;

    try {
      await fetch(`http://localhost:5000/api/playlists/${playlistId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setPlaylists(prev => prev.filter(p => p._id !== playlistId));
      if (selectedPlaylistId === playlistId) setSelectedPlaylistId(null);
      setCurrentView('songs');
    } catch (e) {}
  };

  const handleDownloadPlaylist = (playlist: Playlist) => {
    playClick();
    const playlistSongs = songs.filter(s => playlist.songs.includes(s._id));
    if (playlistSongs.length === 0) {
      playError();
      alert("No songs in playlist to download!");
      return;
    }
    
    setIsDownloading(true);
    setDownloadProgress(0);
    let index = 0;
    
    const downloadNext = () => {
      if (index >= playlistSongs.length) {
        setIsDownloading(false);
        alert(`Finished downloading playlist "${playlist.name}" to Winamp Local Cache!`);
        return;
      }
      
      setDownloadingSongName(playlistSongs[index].title);
      let progress = 0;
      const interval = setInterval(() => {
        progress += 10;
        setDownloadProgress(progress);
        if (progress >= 100) {
          clearInterval(interval);
          index++;
          downloadNext();
        }
      }, 150);
    };

    downloadNext();
  };

  // --- MSN SERVICE CONTROLLERS ---

  const handleListenAlong = async (songQuery: string) => {
    setCurrentView('search');
    setSearchQuery(songQuery);
    setIsSearching(true);
    try {
      const res = await fetch(`http://localhost:5000/api/songs/search?q=${encodeURIComponent(songQuery)}`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setSearchResults(data);
        if (data.length > 0) {
          handleSongPlay(data[0], data);
        }
      }
    } catch (e) {
      console.warn("Failed listen along search", e);
    } finally {
      setIsSearching(false);
    }
  };

  const updatePresence = async (status: 'Online' | 'Offline' | 'Away' | 'Busy', customStatusText: string) => {
    setMyPresence(prev => ({ ...prev, status, customStatus: customStatusText }));
    try {
      await fetch('http://localhost:5000/api/friends/status', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status, customStatus: customStatusText })
      });
    } catch (err) {}
  };

  const handleAddFriend = async (friendName: string) => {
    try {
      const res = await fetch('http://localhost:5000/api/friends/add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ friendUsername: friendName })
      });
      if (res.ok) {
        fetchBuddies();
      } else {
        const d = await res.json();
        playError();
        alert(d.error || 'Failed to add friend');
      }
    } catch (e) {}
  };

  const handleOpenChat = (friend: string) => {
    playClick();
    setActiveChatFriend(friend);
    setCurrentView('chat');
  };

  const handleSendChatMessage = async (friend: string, text: string, isNudge?: boolean) => {
    try {
      const res = await fetch('http://localhost:5000/api/chat/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ receiver: friend, text, isNudge })
      });
      if (res.ok) {
        fetchChatMessages(friend);
        if (!isNudge) {
          setTimeout(() => {
            setFriendTyping(pt => ({ ...pt, [friend]: true }));
          }, 800);
        }
      }
    } catch (e) {}
  };

  // --- AI INTEGRATION ---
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
      alert(`AI Playlist saved as "${playlistName}" in your library!`);
    } catch (e) {
      playError();
      alert("Failed saving AI Playlist.");
    }
  };

  // --- VIEW RENDERING ROUTER ---
  const getFilteredSongs = () => {
    if (currentView === 'search') {
      return searchResults;
    }
    if (currentView === 'playlists' && selectedPlaylistId) {
      const activeList = playlists.find(p => p._id === selectedPlaylistId);
      if (!activeList) return [];
      return songs.filter(s => activeList.songs.includes(s._id));
    }
    if (currentView === 'moods') {
      return songs.filter(s => s.moods.includes(selectedMood));
    }
    return songs;
  };

  const activeWallpaper = WALLPAPERS[wallpaperIdx].url;

  return (
    <div
      className="w-screen h-screen flex flex-col justify-between font-tahoma overflow-hidden relative select-none"
      style={{
        backgroundImage: activeWallpaper !== 'solid-teal' ? `url(${activeWallpaper})` : 'none',
        backgroundColor: activeWallpaper === 'solid-teal' ? '#008080' : 'transparent',
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }}
    >
      {/* Hidden Audio Element */}
      <audio
        ref={audioRef}
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleAudioEnded}
        crossOrigin="anonymous"
      />

      {/* Toggleable Full-Screen CRT Display Overlay Scanline filter */}
      {crtActive && <div className="crt-screen-overlay" />}

      {/* System Title Bar (Silver Theme with Y2K sparkle accents) */}
      <div className="xp-titlebar-silver h-[22px] border-b border-[#808080] flex items-center justify-between px-2 text-black text-[11px] font-bold shadow-sm relative">
        <div className="flex items-center gap-1.5 pl-0.5">
          <span>💿</span>
          <span className="y2k-chrome-text text-[11.5px]">Spotify 2006 Media Workstation</span>
          <Y2kSparkle className="ml-1" />
        </div>
        <div className="flex gap-2.5 items-center">
          <div className="flex gap-1 items-center bg-[#f0f0f5] border border-gray-400 rounded px-1.5 text-[9.5px]">
            <span>USER:</span>
            <span className="text-blue-900 font-bold">{username}</span>
          </div>
        </div>
      </div>

      {/* Main Multi-Column Stable Grid Workspace */}
      <div className="flex-1 w-full flex min-h-0 p-3 gap-3 overflow-hidden">
        
        {/* ================= COLUMN 1: LEFT NAVIGATION SIDEBAR ================= */}
        <div className="w-[200px] bg-[#d4d0c8] xp-border-outset p-2 flex flex-col justify-between select-none flex-shrink-0">
          <div className="flex flex-col gap-2 min-h-0 overflow-y-auto pr-0.5">
            {/* Library Navigation Links */}
            <div className="flex flex-col gap-1">
              <span className="font-bold text-[9px] text-gray-500 uppercase tracking-wider pl-1 flex items-center gap-0.5">
                <span>Media Library</span>
                <Y2kSparkle className="w-2.5 h-2.5" />
              </span>
              <div className="xp-border-inset bg-white p-1 flex flex-col gap-0.5 text-[11px]">
                <div
                  onClick={() => { playClick(); setCurrentView('songs'); }}
                  className={`px-2 py-1 rounded cursor-pointer font-bold ${currentView === 'songs' ? 'bg-[#0a246a] text-white' : 'hover:bg-blue-100 text-gray-800'}`}
                >
                  💿 All Songs catalog
                </div>
                <div
                  onClick={() => { playClick(); setCurrentView('search'); }}
                  className={`px-2 py-1 rounded cursor-pointer font-bold ${currentView === 'search' ? 'bg-[#0a246a] text-white' : 'hover:bg-blue-100 text-gray-800'}`}
                >
                  🔍 Search Catalog
                </div>
                <div
                  onClick={() => { playClick(); setCurrentView('ai'); }}
                  className={`px-2 py-1 rounded cursor-pointer font-bold ${currentView === 'ai' ? 'bg-[#0a246a] text-white' : 'hover:bg-blue-100 text-gray-800'}`}
                >
                  🤖 AI Playlist assistant
                </div>
                <div
                  onClick={() => { playClick(); setCurrentView('burn'); }}
                  className={`px-2 py-1 rounded cursor-pointer font-bold text-red-800 ${currentView === 'burn' ? 'bg-[#0a246a] text-white' : 'hover:bg-blue-100 text-red-800'}`}
                >
                  🔥 Burn to CD ROM
                </div>
                <div
                  onClick={() => { playClick(); setCurrentView('lyrics'); }}
                  className={`px-2 py-1 rounded cursor-pointer font-bold ${currentView === 'lyrics' ? 'bg-[#0a246a] text-white' : 'hover:bg-blue-100 text-gray-800'}`}
                >
                  🎤 Karaoke Lyrics
                </div>
              </div>
            </div>

            {/* Custom Playlist Folders Accordion */}
            <div className="flex flex-col gap-1">
              <span className="font-bold text-[9px] text-gray-500 uppercase tracking-wider pl-1">My Playlists</span>
              <div className="xp-border-inset bg-white p-1.5 max-h-[90px] overflow-y-auto flex flex-col gap-0.5 text-[10.5px]">
                {playlists.map(p => (
                  <div
                    key={p._id}
                    onClick={() => { playClick(); setSelectedPlaylistId(p._id); setCurrentView('playlists'); }}
                    className={`px-1.5 py-0.5 rounded cursor-pointer truncate ${currentView === 'playlists' && selectedPlaylistId === p._id ? 'bg-[#0a246a] text-white' : 'hover:bg-blue-100 text-gray-800'}`}
                  >
                    📁 {p.name}
                  </div>
                ))}
                {playlists.length === 0 && (
                  <span className="text-gray-400 italic text-[9.5px]">No playlists.</span>
                )}
              </div>
            </div>

            {/* Mood Station Selector */}
            <div className="flex flex-col gap-1">
              <span className="font-bold text-[9px] text-gray-500 uppercase tracking-wider pl-1">Mood Stations</span>
              <div className="xp-border-inset bg-white p-1 grid grid-cols-2 gap-1 text-[9px]">
                {['Happy', 'Workout', 'Gaming', 'Sleep', 'Study', 'Travel', 'Party', 'Rainy Day'].map(mood => (
                  <button
                    key={mood}
                    onClick={() => { playClick(); setSelectedMood(mood); setCurrentView('moods'); }}
                    className={`p-1 border rounded text-center truncate ${currentView === 'moods' && selectedMood === mood ? 'bg-[#3c812d] text-white border-[#3c812d]' : 'bg-[#eff4fc] hover:bg-blue-100 text-gray-800 border-gray-400'}`}
                  >
                    {mood}
                  </button>
                ))}
              </div>
            </div>

            {/* ================= SONY DISCMAN CD PLAYER VISUALIZER ================= */}
            <div className="border-2 border-gray-400 p-2 bg-[#b2b2b2] rounded shadow-xp-outset flex flex-col items-center gap-1.5 mt-1 select-none">
              <span className="font-bold text-[8px] text-gray-700 tracking-wider uppercase font-mono flex items-center gap-0.5">
                <span>Discman D-121</span>
                <Y2kSparkle className="w-2.5 h-2.5" />
              </span>
              
              {/* Circular Lid container */}
              <div className="w-[100px] h-[100px] rounded-full bg-gradient-to-b from-[#e1e1e1] to-[#7b7b99] border-2 border-gray-600 flex items-center justify-center relative shadow-md">
                {/* Lid glass viewport */}
                <div className="w-[75px] h-[75px] rounded-full bg-black bg-opacity-35 border border-gray-500 flex items-center justify-center overflow-hidden relative">
                  {/* Spinning CD Disk (album cover art print) */}
                  <div 
                    className={`w-[68px] h-[68px] rounded-full relative flex items-center justify-center shadow-inner animate-spin-cd ${
                      isPlaying ? 'play-state-running' : 'play-state-paused'
                    }`}
                    style={{
                      backgroundImage: `radial-gradient(circle, transparent 20%, #ccc 21%, #eee 40%, #b2b2b2 41%, #fff 60%, #b2b2b2 61%, #888 80%, #aaa 81%, #e1e1e1 100%)`
                    }}
                  >
                    {/* Art core */}
                    <div className="w-[32px] h-[32px] rounded-full border border-gray-500 overflow-hidden relative bg-black flex items-center justify-center">
                      {currentSong ? (
                        <img src={currentSong.coverUrl} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full bg-[#1c1c1f] flex items-center justify-center text-[10px] text-gray-600">💿</div>
                      )}
                    </div>
                    {/* Spindle hole */}
                    <div className="absolute w-[10px] h-[10px] rounded-full bg-black border border-gray-600 flex items-center justify-center">
                      <div className="w-[3px] h-[3px] rounded-full bg-gray-400"></div>
                    </div>
                  </div>
                  
                  {/* Bezel glass reflections */}
                  <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white to-transparent opacity-25 pointer-events-none rounded-full" />
                </div>
              </div>

              {/* LCD digital monitor */}
              <div className="w-full bg-black p-1 rounded border border-gray-600 flex flex-col items-center justify-center font-mono text-[9px] text-[#39ff14] leading-tight">
                <div className="flex justify-between w-full px-1">
                  <span>{currentSong ? `T-${(currentQueueIndex + 1).toString().padStart(2, '0')}` : 'STDBY'}</span>
                  <span>{isPlaying ? 'PLAY' : 'PAUSE'}</span>
                </div>
                <div className="text-[10px] tracking-widest font-bold">
                  {currentSong 
                    ? `${Math.floor(currentTime / 60).toString().padStart(2, '0')}:${Math.floor(currentTime % 60).toString().padStart(2, '0')}` 
                    : '00:00'}
                </div>
              </div>

              {/* Latch key buttons */}
              <div className="flex gap-2">
                <button 
                  onClick={() => { playClick(); handlePrevSong(); }} 
                  className="px-1.5 py-[1px] bg-gray-300 border border-gray-500 hover:bg-gray-200 active:bg-gray-400 text-[8px] rounded font-bold cursor-pointer"
                >
                  ⏮
                </button>
                <button 
                  onClick={() => { playClick(); handlePlayPause(); }} 
                  className="px-2 py-[1px] bg-gray-300 border border-gray-500 hover:bg-gray-200 active:bg-gray-400 text-[8px] rounded font-bold cursor-pointer"
                >
                  {isPlaying ? '⏸' : '▶'}
                </button>
                <button 
                  onClick={() => { playClick(); handleNextSong(); }} 
                  className="px-1.5 py-[1px] bg-gray-300 border border-gray-500 hover:bg-gray-200 active:bg-gray-400 text-[8px] rounded font-bold cursor-pointer"
                >
                  ⏭
                </button>
              </div>
            </div>
          </div>

          {/* Desktop wallpaper customizer bottom anchor */}
          <div className="border-t border-gray-400 pt-2 flex flex-col gap-1">
            <span className="font-bold text-[8.5px] text-gray-500 uppercase tracking-wider pl-0.5">Desktop Wallpaper:</span>
            <select
              value={wallpaperIdx}
              onChange={e => { playClick(); setWallpaperIdx(parseInt(e.target.value)); }}
              className="bg-white border border-gray-400 text-[9.5px] rounded outline-none p-[1.5px] text-gray-800 cursor-pointer"
            >
              {WALLPAPERS.map((wp, idx) => (
                <option key={idx} value={idx}>{wp.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* ================= COLUMN 2: CENTER VIEW WORKSPACE ================= */}
        <div className="flex-1 bg-[#d4d0c8] xp-border-outset p-[3px] flex flex-col min-w-0">
          
          {/* Inner Title bar (Silver with Y2K sparkles) */}
          <div className="xp-titlebar flex justify-between items-center p-[3px] h-[20px] text-white font-bold text-[10px] relative">
            <div className="flex items-center gap-1.5 pl-1 truncate">
              <span>💿</span>
              <span className="truncate">
                {currentView === 'songs' && 'Media Catalog - All Loaded Audio Tracks'}
                {currentView === 'search' && 'Media Finder - Live Directory Filter'}
                {currentView === 'playlists' && `Folder - ${playlists.find(p => p._id === selectedPlaylistId)?.name || 'Playlist View'}`}
                {currentView === 'moods' && `Radio Station - ${selectedMood}`}
                {currentView === 'ai' && 'AI intelligent Playlist wizard setup'}
                {currentView === 'burn' && 'CD Writer ROM - Burn custom compile disk'}
                {currentView === 'chat' && `MSN Messenger Dialog Session - ${activeChatFriend}`}
                {currentView === 'lyrics' && 'MiniLyrics - Live Sync Karaoke Lyrics'}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Y2kSparkle />
              <span className="text-[8px] bg-white bg-opacity-20 px-1 py-[0.5px] rounded mr-1">STABLE GRID</span>
            </div>
          </div>

          {/* Central view body container */}
          <div className="flex-1 bg-white xp-border-inset p-2.5 overflow-hidden flex flex-col min-h-0 relative">
            
            {/* View router condition checks */}
            {(currentView === 'songs' || currentView === 'search' || currentView === 'playlists' || currentView === 'moods') && (
              <div className="flex-1 flex flex-col min-h-0">
                {/* Meta details bar */}
                <div className="border-b border-[#ddd] pb-2 mb-2 flex justify-between items-center">
                  <div>
                    <h3 className="font-bold text-[12.5px] text-blue-900 capitalize flex items-center gap-1">
                      <span>
                        {currentView === 'playlists'
                          ? playlists.find(p => p._id === selectedPlaylistId)?.name || 'Playlist tracks'
                          : currentView === 'moods'
                          ? `${selectedMood} Station`
                          : currentView === 'search'
                          ? 'Search Catalog'
                          : 'All Library Songs'}
                      </span>
                      <Y2kSparkle className="w-3 h-3" />
                    </h3>
                    <span className="text-[9.5px] text-gray-400 font-semibold block">
                      Double-click track to play queue
                    </span>
                  </div>

                  {currentView === 'playlists' && selectedPlaylistId && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleDownloadPlaylist(playlists.find(p => p._id === selectedPlaylistId)!)}
                        className="px-2 py-0.5 bg-yellow-400 hover:bg-yellow-300 text-black text-[9.5px] font-bold rounded border border-yellow-600 cursor-pointer"
                      >
                        💾 Offline Download
                      </button>
                      <button
                        onClick={() => handleDeletePlaylist(selectedPlaylistId)}
                        className="px-2 py-0.5 bg-red-600 hover:bg-red-500 text-white text-[9.5px] font-bold rounded border border-red-700 cursor-pointer"
                      >
                        Delete Playlist
                      </button>
                    </div>
                  )}
                </div>

                {/* Playlist Manager Input */}
                {currentView === 'playlists' && (
                  <form onSubmit={handleCreatePlaylist} className="flex gap-1.5 mb-2.5">
                    <input
                      type="text"
                      placeholder="New playlist name..."
                      value={newPlaylistName}
                      onChange={e => setNewPlaylistName(e.target.value)}
                      className="flex-1 px-1.5 py-0.5 border border-gray-400 rounded text-[10.5px] bg-[#fafafa] outline-none xp-border-inset"
                    />
                    <button
                      type="submit"
                      className="px-3 bg-gradient-to-b from-[#e8f1fc] to-[#cbdcf4] border border-[#7a96b9] text-[10px] font-bold rounded hover:to-[#9cbce5] cursor-pointer"
                    >
                      Create
                    </button>
                  </form>
                )}

                {/* Search dialog input */}
                {currentView === 'search' && (
                  <div className="mb-2.5">
                    <input
                      type="text"
                      placeholder="Type song title, artist, or album name to filter catalog..."
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-gray-400 rounded text-[11px] outline-none bg-blue-50/20"
                    />
                  </div>
                )}

                {/* Fake downloader */}
                {isDownloading && (
                  <div className="mb-2.5 p-2 bg-[#eff4fc] border border-blue-200 rounded text-[10px]">
                    <div className="flex justify-between font-bold mb-1">
                      <span className="animate-pulse">📥 Downloading: {downloadingSongName}...</span>
                      <span>{downloadProgress}%</span>
                    </div>
                    <div className="w-full h-3 border border-gray-400 bg-gray-200 rounded-sm overflow-hidden p-[1px]">
                      <div className="h-full bg-xp-green transition-all duration-150" style={{ width: `${downloadProgress}%` }}></div>
                    </div>
                  </div>
                )}

                {/* Song Table Listing Grid */}
                <div className="flex-1 overflow-y-auto border border-[#ccc] rounded">
                  <table className="w-full text-left text-[10.5px] border-collapse">
                    <thead>
                      <tr className="bg-[#eff4fc] border-b border-[#abc7ec] text-gray-600 font-bold sticky top-0">
                        <th className="p-1 pl-2">#</th>
                        <th className="p-1">Title</th>
                        <th className="p-1">Artist</th>
                        <th className="p-1">Album</th>
                        <th className="p-1 text-right pr-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {getFilteredSongs().map((song, i) => (
                        <tr
                          key={song._id}
                          onDoubleClick={() => handleSongPlay(song, getFilteredSongs())}
                          className="hover:bg-blue-50 border-b border-gray-100 cursor-pointer"
                        >
                          <td className="p-1 pl-2 text-gray-400">{i + 1}</td>
                          <td className="p-1 font-bold text-gray-800">{song.title}</td>
                          <td className="p-1">{song.artist}</td>
                          <td className="p-1 italic text-gray-500">{song.album}</td>
                          <td className="p-1 text-right pr-2">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleSongPlay(song, getFilteredSongs())}
                                className="px-1.5 py-[2.5px] bg-[#3c812d] hover:bg-[#307a22] text-white font-bold rounded border border-[#1c5211] text-[9.5px] cursor-pointer"
                              >
                                Play
                              </button>
                              
                              {playlists.length > 0 && (
                                <select
                                  onChange={e => {
                                    if (e.target.value) {
                                      handleAddSongToPlaylist(e.target.value, song._id);
                                      e.target.value = '';
                                    }
                                  }}
                                  className="bg-[#d4d0c8] border border-gray-400 rounded text-[9.5px] px-1 outline-none text-gray-800 cursor-pointer"
                                >
                                  <option value="">+ Add to</option>
                                  {playlists.map(p => (
                                    <option key={p._id} value={p._id}>{p.name}</option>
                                  ))}
                                </select>
                              )}

                              {currentView === 'playlists' && selectedPlaylistId && (
                                <button
                                  onClick={() => handleRemoveSongFromPlaylist(selectedPlaylistId, song._id)}
                                  className="px-1 bg-red-100 hover:bg-red-200 text-red-600 rounded border border-red-300 text-[9.5px]"
                                  title="Remove song"
                                >
                                  X
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                      {isSearching ? (
                        <tr>
                          <td colSpan={5} className="text-center py-10 text-blue-900 font-bold animate-pulse text-[11px] font-mono">
                            🔍 Searching global database for "{searchQuery}"...
                          </td>
                        </tr>
                      ) : getFilteredSongs().length === 0 ? (
                        <tr>
                          <td colSpan={5} className="text-center py-10 text-gray-400 italic">
                            No tracks found.
                          </td>
                        </tr>
                      ) : null}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Render AI Assistant View */}
            {currentView === 'ai' && (
              <AiAssistant
                token={token}
                onPlayPlaylist={handleAiPlay}
                onSavePlaylist={handleAiSave}
              />
            )}

            {/* Render CD Burner View */}
            {currentView === 'burn' && (
              <CdBurner songs={songs} />
            )}

            {/* Render MSN Active Chat View */}
            {currentView === 'chat' && activeChatFriend && (
              <MsnChatWindow
                friendUsername={activeChatFriend}
                friendAvatarUrl={buddies.find(b => b.username === activeChatFriend)?.avatarUrl}
                currentUser={myPresence}
                messages={messagesByFriend[activeChatFriend] || []}
                onSendMessage={(text, isNudge) => handleSendChatMessage(activeChatFriend, text, isNudge)}
                isFriendTyping={friendTyping[activeChatFriend]}
                onClose={() => {
                  setActiveChatFriend(null);
                  setCurrentView('songs');
                }}
              />
            )}

            {/* Render Karaoke Lyrics View */}
            {currentView === 'lyrics' && (
              <KaraokeLyrics currentSong={currentSong} currentTime={currentTime} token={token} />
            )}
          </div>
        </div>

        {/* ================= COLUMN 3: RIGHT MSN SIDEBAR & WIDGETS ================= */}
        <div className="w-[235px] flex flex-col gap-3 min-h-0 select-none flex-shrink-0">
          
          {/* MSN Buddy Messenger Panel (Upper segment) */}
          <div className="h-[210px] bg-[#d4d0c8] xp-border-outset p-[3px] flex flex-col min-h-0">
            <div className="xp-titlebar flex justify-between items-center p-[2px] h-[18px] text-white font-bold text-[9.5px]">
              <span className="pl-1">💬 MSN Messenger 7.5</span>
              <span className="text-[8px] flex items-center gap-0.5">
                <span>BUDDIES</span>
                <Y2kSparkle className="w-2.5 h-2.5" />
              </span>
            </div>
            <div className="flex-1 bg-white xp-border-inset overflow-hidden">
              <MsnBuddyList
                currentUser={myPresence}
                buddies={buddies}
                onStatusChange={updatePresence}
                onAddFriend={handleAddFriend}
                onOpenChat={handleOpenChat}
                onListenAlong={handleListenAlong}
              />
            </div>
          </div>

          {/* Portal Modules and Guestbook Scroll Panel (Lower segment) */}
          <div className="flex-1 bg-[#d4d0c8] xp-border-outset p-[3px] flex flex-col min-h-0">
            <div className="xp-titlebar-silver flex justify-between items-center p-[2px] h-[18px] text-black font-bold text-[9.5px] border-b border-[#808080]">
              <span className="pl-1">📟 Portal Web Gadgets</span>
              <span>v2006</span>
            </div>
            <div className="flex-1 bg-white xp-border-inset p-1.5 overflow-y-auto">
              <RetroModules />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Fixed Full-Width Footer containing docked Winamp Music Player */}
      <div className="bg-[#d4d0c8] border-t border-[#808080] p-1.5 flex flex-col gap-1 select-none z-40">
        
        {/* Winamp Audio Component Row */}
        <div className="w-full flex justify-center">
          <div className="w-full max-w-[800px]">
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
            />
          </div>
        </div>

        {/* Windows XP style bottom Taskbar */}
        <div className="h-[24px] bg-gradient-to-b from-[#245dd7] via-[#00309a] to-[#245dd7] border-t border-[#002c91] flex justify-between items-center px-1 rounded-sm text-white text-[10px] mt-1 shadow-md">
          {/* Start button & toggles */}
          <div className="flex items-center gap-2 h-full">
            <button
              onClick={() => { playClick(); onLogout(); }}
              className="h-[20px] px-2.5 bg-gradient-to-b from-[#3c812d] via-[#307a22] to-[#1c5211] hover:from-[#54b23d] hover:via-[#307a22] rounded shadow flex items-center gap-1 font-bold text-[10.5px] italic text-white cursor-pointer"
            >
              <span>🟢</span>
              <span>log out</span>
            </button>
            <div className="h-4 w-[1px] bg-blue-800 ml-1"></div>
            
            {/* Quick Launch Icons */}
            <span className="cursor-pointer" onClick={() => { playClick(); setCurrentView('songs'); }} title="All Songs">💿</span>
            <span className="cursor-pointer" onClick={() => { playClick(); setCurrentView('search'); }} title="Search">🔍</span>
            <span className="cursor-pointer" onClick={() => { playClick(); setCurrentView('burn'); }} title="Burn CD">🔥</span>
            
            <div className="h-4 w-[1px] bg-blue-800 ml-1"></div>

            {/* CRT Screen Toggle button */}
            <button
              onClick={() => { playClick(); setCrtActive(!crtActive); }}
              className={`h-[18px] px-2 rounded border text-[9px] font-bold cursor-pointer flex items-center gap-1 transition-all ${
                crtActive
                  ? 'bg-green-700 border-green-800 text-white shadow-inner font-bold'
                  : 'bg-[#d4d0c8] border-gray-500 text-gray-800 hover:bg-[#e4e0d8] active:translate-y-[1px]'
              }`}
              title="Toggle Cathode Ray Monitor CRT Scanline Filter"
            >
              <span>📺</span>
              <span>CRT MODE: {crtActive ? 'ON' : 'OFF'}</span>
            </button>
          </div>

          {/* System tray clock indicators */}
          <div className="h-full flex items-center bg-[#0053e1] border-l border-blue-900 px-3 gap-2 font-bold select-none text-[10px]">
            <span title="Volume Settings">🔊</span>
            <span title="Dial-up Speed Connected">🌐</span>
            <span>{systemTime || '11:15 AM'}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
