// Robust API Client that automatically falls back to localStorage mock implementation
// if the local Express backend is not running or we are in production static mode.

const API_BASE = import.meta.env.PROD ? '' : 'http://localhost:5000';
const BASE_PATH = import.meta.env.BASE_URL || '/';

// 8 Default retro tracks from Dil Chahta Hai (2001)
const DEFAULT_SONGS = [
  {
    _id: "s1",
    title: "Dil Chahta Hai",
    artist: "Shankar Mahadevan",
    album: "Dil Chahta Hai (2001)",
    duration: 311,
    url: `${BASE_PATH}songs/dil_chahta_hai.mp3`,
    coverUrl: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&q=80",
    moods: ["Happy", "Travel", "Workout"]
  },
  {
    _id: "s2",
    title: "Jaane Kyon",
    artist: "Udit Narayan, Alka Yagnik",
    album: "Dil Chahta Hai (2001)",
    duration: 278,
    url: `${BASE_PATH}songs/jaane_kyon.mp3`,
    coverUrl: "https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=300&q=80",
    moods: ["Happy", "Study", "Sleep"]
  },
  {
    _id: "s3",
    title: "Woh Ladki Hai Kahan",
    artist: "Shaan, Kavita Krishnamurthy",
    album: "Dil Chahta Hai (2001)",
    duration: 307,
    url: `${BASE_PATH}songs/woh_ladki.mp3`,
    coverUrl: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300&q=80",
    moods: ["Party", "Happy", "Travel"]
  },
  {
    _id: "s4",
    title: "Kaisi Hai Yeh Rut",
    artist: "Srinivas",
    album: "Dil Chahta Hai (2001)",
    duration: 329,
    url: `${BASE_PATH}songs/kaisi_hai_rut.mp3`,
    coverUrl: "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=300&q=80",
    moods: ["Sleep", "Rainy Day", "Study"]
  },
  {
    _id: "s5",
    title: "Koi Kahe Kehta Rahe",
    artist: "Shankar Mahadevan, Shaan, Udit Narayan",
    album: "Dil Chahta Hai (2001)",
    duration: 346,
    url: `${BASE_PATH}songs/koi_kahe.mp3`,
    coverUrl: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&q=80",
    moods: ["Party", "Workout", "Gaming"]
  },
  {
    _id: "s6",
    title: "Akash's Love Theme",
    artist: "Shankar-Ehsaan-Loy",
    album: "Dil Chahta Hai (2001)",
    duration: 130,
    url: `${BASE_PATH}songs/akash_theme.mp3`,
    coverUrl: "https://images.unsplash.com/photo-1506157786151-b8491531f063?w=300&q=80",
    moods: ["Sleep", "Study"]
  },
  {
    _id: "s7",
    title: "Tanhayee",
    artist: "Sonu Nigam",
    album: "Dil Chahta Hai (2001)",
    duration: 370,
    url: `${BASE_PATH}songs/tanhayee.mp3`,
    coverUrl: "https://images.unsplash.com/photo-1487180142328-0c4e37023af5?w=300&q=80",
    moods: ["Sleep", "Rainy Day", "Study"]
  },
  {
    _id: "s8",
    title: "Dil Chahta Hai (Reprise)",
    artist: "Shankar Mahadevan",
    album: "Dil Chahta Hai (2001)",
    duration: 258,
    url: `${BASE_PATH}songs/dil_chahta_reprise.mp3`,
    coverUrl: "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=300&q=80",
    moods: ["Happy", "Travel"]
  }
];

// Helper to initialize local storage data
const initLocalStorage = () => {
  if (!localStorage.getItem('spot_users')) {
    localStorage.setItem('spot_users', JSON.stringify([]));
  }
  if (!localStorage.getItem('spot_playlists')) {
    localStorage.setItem('spot_playlists', JSON.stringify([]));
  }
  if (!localStorage.getItem('spot_messages')) {
    localStorage.setItem('spot_messages', JSON.stringify([]));
  }
  if (!localStorage.getItem('spot_friends')) {
    localStorage.setItem('spot_friends', JSON.stringify([
      { username: 'CoolGuy_99', status: 'Online', customStatus: 'Chillin...' },
      { username: 'Sk8rBoy_90', status: 'Away', customStatus: 'Listening to Tanhayee' },
      { username: 'Neo_Matrix_06', status: 'Busy', customStatus: 'In the Matrix...' },
      { username: 'MsnHelperBot', status: 'Online', customStatus: 'Ready to chat!' }
    ]));
  }
};

initLocalStorage();

// Mock database CRUD helpers
const mockDb = {
  getUsers: () => JSON.parse(localStorage.getItem('spot_users') || '[]'),
  saveUsers: (users: any[]) => localStorage.setItem('spot_users', JSON.stringify(users)),
  
  getPlaylists: () => JSON.parse(localStorage.getItem('spot_playlists') || '[]'),
  savePlaylists: (p: any[]) => localStorage.setItem('spot_playlists', JSON.stringify(p)),
  
  getMessages: () => JSON.parse(localStorage.getItem('spot_messages') || '[]'),
  saveMessages: (m: any[]) => localStorage.setItem('spot_messages', JSON.stringify(m)),
  
  getFriends: () => JSON.parse(localStorage.getItem('spot_friends') || '[]'),
  saveFriends: (f: any[]) => localStorage.setItem('spot_friends', JSON.stringify(f))
};

// Bot auto-responses for fun MSN interaction in offline/static mode
const triggerBotResponse = (friend: string, userText: string) => {
  if (friend === 'MsnHelperBot' || friend === 'CoolGuy_99' || friend === 'Sk8rBoy_90') {
    setTimeout(() => {
      const messages = mockDb.getMessages();
      let replyText = "Hey! That's awesome. I'm just listening to some retro tracks on Spotify 2006. What are you up to?";
      
      const lower = userText.toLowerCase();
      if (lower.includes('hello') || lower.includes('hi') || lower.includes('hey')) {
        replyText = `Hey there! Nostalgia check: it is 2006 right now! How's your MSN buddy list lookin?`;
      } else if (lower.includes('song') || lower.includes('music') || lower.includes('play')) {
        replyText = "Dil Chahta Hai is literally my favorite track right now! The album is so iconic.";
      } else if (lower.includes('ai') || lower.includes('bot') || lower.includes('help')) {
        replyText = "I'm your friendly MSN Bot! Since we are in Offline/Static Mode, I'm here to chat with you locally.";
      }
      
      const botMessage = {
        _id: Math.random().toString(36).substring(2, 9),
        sender: friend,
        receiver: 'current_user', // Will be matched dynamically in frontend
        text: replyText,
        timestamp: new Date().toISOString()
      };
      
      messages.push(botMessage);
      mockDb.saveMessages(messages);
      
      // Dispatch a custom event to notify components to reload chat messages
      window.dispatchEvent(new CustomEvent('mock-message-received', { detail: { friend } }));
    }, 1500);
  }
};

// Main apiFetch wrapper
export const apiFetch = async (endpoint: string, options: RequestInit = {}): Promise<any> => {
  // Parse clean endpoint path
  const cleanPath = endpoint.replace(/^\/?api\//, '');
  const url = API_BASE ? `${API_BASE}/api/${cleanPath}` : `${BASE_PATH}api/${cleanPath}`;
  
  // Clean headers
  const token = localStorage.getItem('spotify2006_token');
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  if (token) {
    (headers as any)['Authorization'] = `Bearer ${token}`;
  }

  // Fast-path: If we are running on a static hosting provider (like GitHub Pages or Vercel) and have
  // no custom API_BASE configured, we skip network calls entirely and directly run in Mock Mode.
  const isStaticHost = typeof window !== 'undefined' && (
    window.location.hostname.endsWith('github.io') ||
    window.location.hostname.endsWith('vercel.app') ||
    window.location.hostname.endsWith('netlify.app')
  );

  if (isStaticHost && !API_BASE) {
    console.log(`[API Client] Static host detected (${window.location.hostname}). Direct fallback to local Mock Mode.`);
    return handleMockRequest(cleanPath, options);
  }
  
  try {
    // Attempt real API call if not in pure static mode
    const response = await fetch(url, {
      ...options,
      headers
    });
    
    // Check if the response is JSON (static servers return HTML for 404 pages)
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      throw new TypeError('Response was not JSON (probably a static 404 page)');
    }
    
    // Parse response
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Request failed');
    }
    return data;
  } catch (error: any) {
    // If the error is a Network Error, invalid response format, or JSON parsing error, proceed to fallback logic
    const isNetworkError = 
      error instanceof TypeError || 
      error instanceof SyntaxError ||
      error.message?.includes('Failed to fetch') || 
      error.message?.includes('NetworkError') ||
      error.message?.includes('Response was not JSON') ||
      error.message?.includes('Unexpected token') ||
      error.message?.includes('is not valid JSON');
      
    if (!isNetworkError) {
      throw error; // Re-throw actual backend error responses (like 400 Bad Request)
    }
    
    console.warn(`[API Client] Connection to backend at ${url} failed/returned static page. Falling back to local Mock Mode.`, error);
    return handleMockRequest(cleanPath, options);
  }
};

// Route and handle mock request locally
const handleMockRequest = async (path: string, options: RequestInit): Promise<any> => {
  const method = (options.method || 'GET').toUpperCase();
  const body = options.body ? JSON.parse(options.body as string) : {};
  
  // Helper to extract username from token
  const token = localStorage.getItem('spotify2006_token') || '';
  const currentUsername = token.replace('mock-token-', '') || 'GuestUser';
  
  // Delay slightly for loading state realism
  await new Promise(resolve => setTimeout(resolve, path.includes('ai') ? 1000 : 250));
  
  // 1. Auth routes
  if (path === 'auth/login') {
    const users = mockDb.getUsers();
    const user = users.find((u: any) => u.username === body.username);
    if (!user) {
      // Allow fallback login for preset profiles
      if (body.username === 'Neo_Matrix_06' || body.username === 'Sk8rBoy_90' || body.username === 'xX_PinkPrincess_Xx') {
        const mockUser = {
          username: body.username,
          avatarUrl: `https://api.dicebear.com/7.x/pixel-art/svg?seed=${body.username}`
        };
        localStorage.setItem('spotify2006_token', `mock-token-${body.username}`);
        return { token: `mock-token-${body.username}`, username: body.username, avatarUrl: mockUser.avatarUrl };
      }
      throw new Error('User not found. Please register first!');
    }
    localStorage.setItem('spotify2006_token', `mock-token-${user.username}`);
    return { token: `mock-token-${user.username}`, username: user.username, avatarUrl: user.avatarUrl };
  }
  
  if (path === 'auth/register') {
    const users = mockDb.getUsers();
    if (users.some((u: any) => u.username === body.username)) {
      throw new Error('Username already exists');
    }
    const newUser = {
      username: body.username,
      avatarUrl: body.avatarUrl || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${body.username}`
    };
    users.push(newUser);
    mockDb.saveUsers(users);
    
    localStorage.setItem('spotify2006_token', `mock-token-${body.username}`);
    return { token: `mock-token-${body.username}`, username: body.username, avatarUrl: newUser.avatarUrl };
  }
  
  if (path === 'auth/guest') {
    const guestName = `Guest_${Math.floor(1000 + Math.random() * 9000)}`;
    const guestAvatar = `https://api.dicebear.com/7.x/pixel-art/svg?seed=${guestName}`;
    localStorage.setItem('spotify2006_token', `mock-token-${guestName}`);
    return { token: `mock-token-${guestName}`, username: guestName, avatarUrl: guestAvatar };
  }
  
  // 2. Songs routes
  if (path === 'songs') {
    return DEFAULT_SONGS;
  }
  
  if (path.startsWith('songs/search')) {
    const query = new URLSearchParams(path.split('?')[1] || '').get('q') || '';
    if (!query) return DEFAULT_SONGS;
    
    try {
      const response = await fetch(`https://saavn.sumit.co/api/search/songs?query=${encodeURIComponent(query)}`);
      const saavnJson = await response.json();
      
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
        
        // Return search results combined with local matches for better coverage
        const localMatches = DEFAULT_SONGS.filter(s => 
          s.title.toLowerCase().includes(query.toLowerCase()) || 
          s.artist.toLowerCase().includes(query.toLowerCase())
        );
        return [...localMatches, ...results];
      }
    } catch (e) {
      console.warn("Direct online search failed in mock client:", e);
    }
    
    const lower = query.toLowerCase();
    return DEFAULT_SONGS.filter(s => 
      s.title.toLowerCase().includes(lower) || 
      s.artist.toLowerCase().includes(lower) || 
      s.album.toLowerCase().includes(lower)
    );
  }
  
  // 3. Playlists routes
  if (path === 'playlists') {
    const all = mockDb.getPlaylists();
    return all.filter((p: any) => p.createdBy === currentUsername);
  }
  
  if (path === 'playlists/create') {
    const playlists = mockDb.getPlaylists();
    const newPlaylist = {
      _id: Math.random().toString(36).substring(2, 9),
      name: body.name || 'New Playlist',
      songs: body.songs || [],
      createdBy: currentUsername,
      createdAt: new Date().toISOString()
    };
    playlists.push(newPlaylist);
    mockDb.savePlaylists(playlists);
    return newPlaylist;
  }
  
  if (path.startsWith('playlists/')) {
    const id = path.split('/')[1];
    const playlists = mockDb.getPlaylists();
    const index = playlists.findIndex((p: any) => p._id === id);
    
    if (method === 'DELETE') {
      if (index > -1) {
        playlists.splice(index, 1);
        mockDb.savePlaylists(playlists);
      }
      return { success: true };
    }
    
    if (method === 'PUT') {
      if (index > -1) {
        playlists[index] = {
          ...playlists[index],
          ...body
        };
        mockDb.savePlaylists(playlists);
        return playlists[index];
      }
      throw new Error('Playlist not found');
    }
  }
  
  // 4. Friends routes
  if (path === 'friends') {
    return mockDb.getFriends();
  }
  
  if (path === 'friends/status') {
    const friends = mockDb.getFriends();
    // Update current user status (not strictly a friend, but stored for completeness)
    const index = friends.findIndex((f: any) => f.username === currentUsername);
    const updatedUser = { username: currentUsername, status: body.status || 'Online', customStatus: body.customStatus || '' };
    if (index > -1) {
      friends[index] = updatedUser;
    } else {
      friends.push(updatedUser);
    }
    mockDb.saveFriends(friends);
    return { success: true };
  }
  
  if (path === 'friends/add') {
    const friends = mockDb.getFriends();
    if (friends.some((f: any) => f.username === body.username)) {
      throw new Error('Friend already in buddy list');
    }
    const newFriend = {
      username: body.username,
      status: 'Offline',
      customStatus: 'Offline'
    };
    friends.push(newFriend);
    mockDb.saveFriends(friends);
    return newFriend;
  }
  
  // 5. Chat messages routes
  if (path.startsWith('chat/messages')) {
    const friend = new URLSearchParams(path.split('?')[1] || '').get('friend') || '';
    const messages = mockDb.getMessages();
    return messages.filter((m: any) => 
      (m.sender === currentUsername && m.receiver === friend) ||
      (m.sender === friend && m.receiver === 'current_user' || m.receiver === currentUsername)
    );
  }
  
  if (path === 'chat/send') {
    const messages = mockDb.getMessages();
    const newMessage = {
      _id: Math.random().toString(36).substring(2, 9),
      sender: currentUsername,
      receiver: body.friend,
      text: body.text,
      timestamp: new Date().toISOString()
    };
    messages.push(newMessage);
    mockDb.saveMessages(messages);
    
    // Trigger auto-buddy reply!
    triggerBotResponse(body.friend, body.text);
    
    return newMessage;
  }
  
  // 6. Lyrics route
  if (path.startsWith('lyrics')) {
    const params = new URLSearchParams(path.split('?')[1] || '');
    const title = params.get('title') || 'Song';
    const artist = params.get('artist') || 'Artist';
    
    // Generate simple timed lyrics
    const lyricLines = [
      { time: 0, text: `[Playing: ${title} by ${artist}]` },
      { time: 5, text: "Yeah..." },
      { time: 10, text: "Dil Chahta Hai, Kabhi Na Beete Chamkeele Din" },
      { time: 20, text: "Dil Chahta Hai, Hum Na Rahein Kabhi Yaaron Ke Bin" },
      { time: 30, text: "Din Din Bhar Ho Pyaari Baatein" },
      { time: 40, text: "Jhoomein Shaamein, Gaayein Raatein" },
      { time: 50, text: "Masti Mein Rahe Dooba Dooba Hamesha Jahan..." },
      { time: 65, text: "Woohoo! Dil Chahta Hai..." },
      { time: 80, text: "[Guitar Solo Instrumental Break]" },
      { time: 110, text: "Kaisi Ajeeb Baat Hai, Hum Paas Hain" },
      { time: 120, text: "Phir Bhi Dooriyaan Hain Yeh Kyun?" },
      { time: 130, text: "Jaane Kyun Log Pyaar Karte Hain..." },
      { time: 150, text: "[Nostalgia hits right here]" }
    ];
    return { lyrics: lyricLines };
  }
  
  // 7. AI Playlist route
  if (path === 'ai/playlist') {
    const prompt = body.prompt || '';
    const lower = prompt.toLowerCase();
    
    let selectedSongIds: string[] = [];
    if (lower.includes('sleep') || lower.includes('relax') || lower.includes('chill') || lower.includes('study')) {
      selectedSongIds = ["s2", "s4", "s6", "s7"];
    } else if (lower.includes('party') || lower.includes('dance') || lower.includes('happy')) {
      selectedSongIds = ["s1", "s3", "s5", "s8"];
    } else if (lower.includes('workout') || lower.includes('gym') || lower.includes('energy')) {
      selectedSongIds = ["s1", "s5", "s8"];
    } else {
      // Pick random 4 songs
      selectedSongIds = ["s1", "s2", "s3", "s4"];
    }
    
    const matchingSongs = DEFAULT_SONGS.filter(s => selectedSongIds.includes(s._id));
    return {
      playlistName: `AI: ${prompt.substring(0, 18)}${prompt.length > 18 ? '...' : ''}`,
      songs: matchingSongs,
      engine: "Client Mock Engine"
    };
  }
  
  throw new Error(`Mock endpoint not implemented for path: ${path}`);
};
