require('dotenv').config();
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const path = require('path');
const { connectDb, getModels } = require('./db');
const { ensureSongsDownloaded } = require('./downloadSongs');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'spotify2006-retro-secret-key';

// Shared LLM caller for AI Playlists, MSN Bot Chat roleplay, and Timed Lyrics generation
async function callLLM(prompt, jsonMode = false) {
  const apiKey = process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("No API keys configured");
  }

  if (process.env.GEMINI_API_KEY) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [{ text: prompt }]
        }],
        generationConfig: jsonMode ? { responseMimeType: "application/json" } : {}
      })
    });
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error?.message || "Gemini API Error");
    }
    return result.candidates[0].content.parts[0].text;
  } else {
    // OpenAI API
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: prompt }],
        response_format: jsonMode ? { type: "json_object" } : undefined
      })
    });
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error?.message || "OpenAI API Error");
    }
    return result.choices[0].message.content;
  }
}
// --- SPOTIFY INTEGRATION HELPER ---
let spotifyAccessToken = null;
let spotifyTokenExpiry = 0;

async function getSpotifyToken() {
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("Spotify credentials not configured");
  }

  if (spotifyAccessToken && Date.now() < spotifyTokenExpiry) {
    return spotifyAccessToken;
  }

  const creds = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${creds}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: 'grant_type=client_credentials'
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error_description || "Failed getting Spotify token");
  }

  spotifyAccessToken = data.access_token;
  spotifyTokenExpiry = Date.now() + (data.expires_in - 60) * 1000;
  return spotifyAccessToken;
}

async function searchSpotify(query) {
  try {
    const token = await getSpotifyToken();
    const url = `https://api.spotify.com/v1/search?q=${encodeURIComponent(query)}&type=track&limit=15`;
    const response = await fetch(url, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error?.message || "Spotify search error");
    }

    if (data.tracks && data.tracks.items) {
      const results = [];
      for (const track of data.tracks.items) {
        const img = track.album?.images?.[0]?.url || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&q=80';
        
        // Find stream URL (use preview_url, or fallback to search saavn matching title/artist)
        let audioUrl = track.preview_url;
        if (!audioUrl) {
          try {
            const queryName = `${track.name} ${track.artists?.[0]?.name || ''}`;
            const fallbackRes = await fetch(`https://saavn.sumit.co/api/search/songs?query=${encodeURIComponent(queryName)}`);
            const fallbackData = await fallbackRes.json();
            if (fallbackData.success && fallbackData.data && fallbackData.data.results?.[0]) {
              const saavnTrack = fallbackData.data.results[0];
              audioUrl = saavnTrack.downloadUrl ? (saavnTrack.downloadUrl.find(a => a.quality === '160kbps') || saavnTrack.downloadUrl.find(a => a.quality === '320kbps') || saavnTrack.downloadUrl[saavnTrack.downloadUrl.length - 1] || {}).url : '';
            }
          } catch (e) {
            console.warn("Spotify stream fallback resolve failed:", e.message);
          }
        }

        results.push({
          _id: `spotify_${track.id}`,
          title: track.name,
          artist: track.artists?.map(a => a.name).join(', ') || 'Unknown Artist',
          album: track.album?.name || 'Single',
          duration: Math.floor(track.duration_ms / 1000),
          url: audioUrl || 'https://dl.dropboxusercontent.com/s/sample_music.mp3', // default play link
          coverUrl: img,
          moods: ['Happy', 'Party']
        });
      }
      return results;
    }
    return [];
  } catch (err) {
    console.warn("Spotify API search failed:", err.message);
    throw err;
  }
}


// Middleware
app.use(cors({
  origin: '*', // For development, allow all origins
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());
app.use('/songs', express.static(path.join(__dirname, 'public', 'songs')));

// Fake Delay Middleware to simulate 2006 dial-up speeds!
app.use((req, res, next) => {
  // Let AI and standard chat request bypass long delays, but fake small delays for loading state nostalgia
  let delay = 300; // default nostalgia delay
  if (req.url.startsWith('/api/chat') || req.url.startsWith('/api/friends')) {
    delay = 50; // Chat and polling should be responsive
  } else if (req.url.startsWith('/api/ai')) {
    delay = 1000; // AI thinking feels better with a long delay
  }
  setTimeout(next, delay);
});

// Authentication Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) return res.status(401).json({ error: 'Token missing' });
  
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Token invalid or expired' });
    req.user = user;
    next();
  });
};

// --- AUTHENTICATION ROUTES ---
app.post('/api/auth/register', async (req, res) => {
  const { username, password, avatarUrl } = req.body;
  const { User } = getModels();
  
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  try {
    const existing = await User.findOne({ username });
    if (existing) {
      return res.status(400).json({ error: 'Username already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const newUser = await User.create({
      username,
      passwordHash,
      avatarUrl: avatarUrl || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${username}`,
      status: 'Online',
      customStatus: 'Listening to Spotify 2006'
    });

    const token = jwt.sign({ username: newUser.username }, JWT_SECRET);
    res.status(201).json({ token, username: newUser.username, avatarUrl: newUser.avatarUrl });
  } catch (err) {
    res.status(500).json({ error: 'Server error during registration' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;
  const { User } = getModels();

  try {
    const user = await User.findOne({ username });
    if (!user) {
      return res.status(400).json({ error: 'Invalid username or password' });
    }

    // In local JSON mode, password hashing might be skipped or simulated
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(400).json({ error: 'Invalid username or password' });
    }

    // Mark online
    await User.updateOne({ username }, { status: 'Online' });

    const token = jwt.sign({ username: user.username }, JWT_SECRET);
    res.json({ token, username: user.username, avatarUrl: user.avatarUrl, status: 'Online' });
  } catch (err) {
    res.status(500).json({ error: 'Server error during login' });
  }
});

app.post('/api/auth/guest', async (req, res) => {
  const { User } = getModels();
  const guestNum = Math.floor(Math.random() * 9000) + 1000;
  const username = `Guest_${guestNum}`;
  
  try {
    const passwordHash = await bcrypt.hash('guestpass', 10);
    const newUser = await User.create({
      username,
      passwordHash,
      avatarUrl: `https://api.dicebear.com/7.x/pixel-art/svg?seed=${username}`,
      status: 'Online',
      customStatus: 'Just Signed In'
    });

    const token = jwt.sign({ username: newUser.username }, JWT_SECRET);
    res.json({ token, username: newUser.username, avatarUrl: newUser.avatarUrl, status: 'Online' });
  } catch (err) {
    res.status(500).json({ error: 'Server error during Guest entry' });
  }
});

app.get('/api/auth/me', authenticateToken, async (req, res) => {
  const { User } = getModels();
  try {
    const user = await User.findOne({ username: req.user.username });
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ username: user.username, avatarUrl: user.avatarUrl, status: user.status, customStatus: user.customStatus });
  } catch (err) {
    res.status(500).json({ error: 'Server error fetching user info' });
  }
});

// --- SONG ROUTES ---
app.get('/api/songs', async (req, res) => {
  const { Song } = getModels();
  try {
    const songs = await Song.find({});
    res.json(songs);
  } catch (err) {
    res.status(500).json({ error: 'Error fetching songs' });
  }
});

app.get('/api/songs/search', async (req, res) => {
  const { q } = req.query;
  const { Song } = getModels();
  if (!q) return res.json([]);
  
  try {
    // 1. Try Spotify search if credentials are present
    if (process.env.SPOTIFY_CLIENT_ID && process.env.SPOTIFY_CLIENT_SECRET) {
      try {
        const spotifyResults = await searchSpotify(q);
        if (spotifyResults.length > 0) {
          // Cache results in DB
          for (const song of spotifyResults) {
            try {
              const exists = await Song.findOne({ _id: song._id });
              if (!exists) {
                await Song.create(song);
              }
            } catch (e) {}
          }
          return res.json(spotifyResults);
        }
      } catch (spotifyErr) {
        console.warn("Spotify search failed, falling back to JioSaavn:", spotifyErr.message);
      }
    }

    // 2. Default fallback search to JioSaavn
    const response = await fetch(`https://saavn.sumit.co/api/search/songs?query=${encodeURIComponent(q)}`);
    const saavnJson = await response.json();
    
    if (saavnJson.success && saavnJson.data && saavnJson.data.results) {
      const results = saavnJson.data.results.map((song, idx) => {
        // Find highest quality image
        const img = song.image ? (song.image.find(i => i.quality === '150x150') || song.image[song.image.length - 1] || {}).url : '';
        // Find highest quality audio (prefer 160kbps/320kbps)
        const audio = song.downloadUrl ? (song.downloadUrl.find(a => a.quality === '160kbps') || song.downloadUrl.find(a => a.quality === '320kbps') || song.downloadUrl[song.downloadUrl.length - 1] || {}).url : '';
        
        return {
          _id: `online_${song.id || idx}`,
          title: song.name,
          artist: song.artists?.primary?.map(a => a.name).join(', ') || 'Unknown Artist',
          album: song.album?.name || 'Single',
          duration: parseInt(song.duration) || 200,
          url: audio,
          coverUrl: img || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&q=80',
          moods: ['Happy', 'Party']
        };
      });

      // Save these songs to the database so they can be loaded by playlists, CD burning, etc.
      for (const song of results) {
        try {
          const exists = await Song.findOne({ _id: song._id });
          if (!exists) {
            await Song.create(song);
          }
        } catch (e) {
          // Ignore unique constraint or file write errors
        }
      }

      return res.json(results);
    }
    
    // If not successful, throw to trigger fallback
    throw new Error('API request failed');
  } catch (err) {
    console.warn("Live API search failed, falling back to local DB:", err.message);
    try {
      const songs = await Song.find({});
      const query = q.toLowerCase();
      const filtered = songs.filter(song => 
        song.title.toLowerCase().includes(query) ||
        song.artist.toLowerCase().includes(query) ||
        song.album.toLowerCase().includes(query)
      );
      res.json(filtered);
    } catch (dbErr) {
      res.status(500).json({ error: 'Error searching songs' });
    }
  }
});

// --- PLAYLIST CRUD ROUTES ---
app.get('/api/playlists', authenticateToken, async (req, res) => {
  const { Playlist } = getModels();
  try {
    const lists = await Playlist.find({ createdBy: req.user.username });
    res.json(lists);
  } catch (err) {
    res.status(500).json({ error: 'Error fetching playlists' });
  }
});

app.post('/api/playlists/create', authenticateToken, async (req, res) => {
  const { name } = req.body;
  const { Playlist } = getModels();
  if (!name) return res.status(400).json({ error: 'Playlist name required' });

  try {
    const newList = await Playlist.create({
      name,
      createdBy: req.user.username,
      songs: []
    });
    res.status(201).json(newList);
  } catch (err) {
    res.status(500).json({ error: 'Error creating playlist' });
  }
});

app.put('/api/playlists/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { name, songs } = req.body;
  const { Playlist } = getModels();

  try {
    const playlist = await Playlist.findById(id);
    if (!playlist) return res.status(404).json({ error: 'Playlist not found' });
    if (playlist.createdBy !== req.user.username) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const updated = await Playlist.findByIdAndUpdate(id, { name, songs }, { new: true });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Error updating playlist' });
  }
});

app.delete('/api/playlists/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { Playlist } = getModels();

  try {
    const playlist = await Playlist.findById(id);
    if (!playlist) return res.status(404).json({ error: 'Playlist not found' });
    if (playlist.createdBy !== req.user.username) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    await Playlist.deleteOne({ _id: id });
    res.json({ message: 'Playlist deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Error deleting playlist' });
  }
});

// --- FRIEND & PRESENCE ROUTES ---
// Simulated default 2006 buddies for MSN feel
const DEFAULT_BUDDIES = [
  { username: 'Sk8rBoy_90', status: 'Online', customStatus: 'Listening to My Chemical Romance', avatarUrl: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=sk8r' },
  { username: 'xX_PinkPrincess_Xx', status: 'Busy', customStatus: 'BRB, eating dinner', avatarUrl: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=pink' },
  { username: 'Neo_Matrix_06', status: 'Away', customStatus: 'Away from keyboard', avatarUrl: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=neo' },
  { username: 'EmoKid_Outcast', status: 'Offline', customStatus: '', avatarUrl: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=emo' }
];

app.get('/api/friends', authenticateToken, async (req, res) => {
  const { User } = getModels();
  try {
    const currentUser = await User.findOne({ username: req.user.username });
    if (!currentUser) {
      return res.status(404).json({ error: 'User session not found' });
    }
    const userFriends = currentUser.friends || [];
    
    // Fetch live user accounts that are in the user's friend list
    const dbFriends = await User.find({ username: { $in: userFriends } });
    
    // Add default mock buddies to populate the screen if list is small, removing duplicate names
    const merged = [...dbFriends];
    DEFAULT_BUDDIES.forEach(buddy => {
      if (buddy.username !== req.user.username && !merged.some(f => f.username === buddy.username)) {
        merged.push(buddy);
      }
    });

    res.json(merged);
  } catch (err) {
    res.status(500).json({ error: 'Error fetching friends' });
  }
});

app.post('/api/friends/add', authenticateToken, async (req, res) => {
  const { friendUsername } = req.body;
  const { User } = getModels();
  
  if (friendUsername === req.user.username) {
    return res.status(400).json({ error: "You cannot add yourself" });
  }

  try {
    const friend = await User.findOne({ username: friendUsername });
    const user = await User.findOne({ username: req.user.username });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    if (!friend) {
      // Create a mock account for this friend dynamically so the flow works
      const passwordHash = await bcrypt.hash('dummyfriend', 10);
      await User.create({
        username: friendUsername,
        passwordHash,
        avatarUrl: `https://api.dicebear.com/7.x/pixel-art/svg?seed=${friendUsername}`,
        status: 'Online',
        customStatus: 'Listening to Snow Patrol'
      });
    }

    if (user.friends && user.friends.includes(friendUsername)) {
      return res.status(400).json({ error: 'Already friends' });
    }

    const updatedFriends = [...(user.friends || []), friendUsername];
    await User.findByIdAndUpdate(user._id, { friends: updatedFriends });
    res.json({ message: 'Friend added successfully', friendUsername });
  } catch (err) {
    res.status(500).json({ error: 'Error adding friend' });
  }
});

app.put('/api/friends/status', authenticateToken, async (req, res) => {
  const { status, customStatus } = req.body;
  const { User } = getModels();

  try {
    const updated = await User.updateOne(
      { username: req.user.username },
      { $set: { status, customStatus } }
    );
    res.json({ message: 'Status updated', status, customStatus });
  } catch (err) {
    res.status(500).json({ error: 'Error updating status' });
  }
});

// --- CHAT MESSAGE ROUTES ---
app.get('/api/chat/messages', authenticateToken, async (req, res) => {
  const { friend } = req.query;
  const { Message } = getModels();
  if (!friend) return res.status(400).json({ error: 'Friend parameter required' });

  try {
    const msgs = await Message.find({});
    // Filter messages where sender & receiver are current user and friend
    const filtered = msgs.filter(m => 
      (m.sender === req.user.username && m.receiver === friend) ||
      (m.sender === friend && m.receiver === req.user.username)
    );
    res.json(filtered);
  } catch (err) {
    res.status(500).json({ error: 'Error loading chat messages' });
  }
});

app.post('/api/chat/send', authenticateToken, async (req, res) => {
  const { receiver, text, isNudge } = req.body;
  const { Message } = getModels();
  if (!receiver) return res.status(400).json({ error: 'Receiver required' });

  try {
    const newMsg = await Message.create({
      sender: req.user.username,
      receiver,
      text: text || (isNudge ? "[Sent you a Nudge!]" : ""),
      isNudge: !!isNudge,
      timestamp: new Date().toISOString()
    });

    // Determine the status of the receiver
    let receiverStatus = 'Online';
    const receiverUser = await User.findOne({ username: receiver });
    if (receiverUser) {
      receiverStatus = receiverUser.status || 'Online';
    } else {
      const mockBuddy = DEFAULT_BUDDIES.find(b => b.username === receiver);
      if (mockBuddy) {
        receiverStatus = mockBuddy.status;
      }
    }

    if (receiverStatus === 'Offline') {
      // Send standard MSN notification that message failed delivery
      setTimeout(async () => {
        await Message.create({
          sender: "System",
          receiver: req.user.username,
          text: `The following message could not be delivered to all recipients: ${receiver}`,
          timestamp: new Date().toISOString()
        });
      }, 500);
    } else if (DEFAULT_BUDDIES.some(b => b.username === receiver)) {
      // Auto-respond with mock answers if the receiver is online/busy/away
      setTimeout(async () => {
        let replyText = "Hey there! I'm busy right now, text you later!";
        const apiKey = process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY;

        if (apiKey) {
          try {
            let persona = "a 2006 teenager on MSN Messenger. Use 2000s slang (like g2g, brb, ttyl, lol, rofl, xD, :P, :D). Keep it short (1-2 sentences).";
            if (receiver === 'Sk8rBoy_90') {
              persona = "a 2006 skater boy teen. You love Avril Lavigne, Green Day, and skateboards. Use slang like 'dude', 'rad', 'rawr', 'sick', 'xD', '\\m/'. Keep it short.";
            } else if (receiver === 'xX_PinkPrincess_Xx') {
              persona = "a 2006 preppy gossip girl. Use lots of exclamation marks, 'omg', 'like totally', 'preppy', 'gurl', pink hearts, and 'lol'. Keep it short.";
            } else if (receiver === 'Neo_Matrix_06') {
              persona = "a 2006 computer hacker nerd. Obsessed with Linux, the Matrix, and cybersecurity. Speak using hacker/leetspeak hints, be slightly mysterious, and mention code/terminal. Keep it short.";
            }

            const prompt = `You are ${persona}. Respond to this message: "${text}" from ${req.user.username}. (Note: if it is a nudge "[Sent you a Nudge!]" or isNudge is true, respond to the screen shake/nudge!)`;
            replyText = await callLLM(prompt);
          } catch (e) {
            console.warn("LLM Chat Roleplay failed, falling back to mock templates", e);
            if (isNudge) {
              replyText = "WHOA! That nudge shook my computer screen! 😡😂";
            } else if (text.toLowerCase().includes("hello") || text.toLowerCase().includes("hi")) {
              replyText = `Hey! Check out this awesome song I'm listening to on Spotify 2006!`;
            } else if (text.toLowerCase().includes("playlist") || text.toLowerCase().includes("ai")) {
              replyText = `Dude, use the AI Playlist Assistant. It's so cool!`;
            } else {
              replyText = `g2g parent is calling me, talk to you on MSN tomorrow! TTYL!`;
            }
          }
        } else {
          // Fallback templates if no API key is present
          if (isNudge) {
            replyText = "WHOA! That nudge shook my computer screen! 😡😂";
          } else if (text.toLowerCase().includes("hello") || text.toLowerCase().includes("hi")) {
            replyText = `Hey! Check out this awesome song I'm listening to on Spotify 2006!`;
          } else if (text.toLowerCase().includes("playlist") || text.toLowerCase().includes("ai")) {
            replyText = `Dude, use the AI Playlist Assistant. It's so cool!`;
          } else {
            replyText = `g2g parent is calling me, talk to you on MSN tomorrow! TTYL!`;
          }
        }

        await Message.create({
          sender: receiver,
          receiver: req.user.username,
          text: replyText,
          timestamp: new Date().toISOString()
        });
      }, 1500);
    }

    res.status(201).json(newMsg);
  } catch (err) {
    res.status(500).json({ error: 'Error sending message' });
  }
});

// --- DYNAMIC TIMED LYRICS ASSISTANT ---
app.get('/api/lyrics', authenticateToken, async (req, res) => {
  const { title, artist, duration } = req.query;
  if (!title) return res.status(400).json({ error: 'Title required' });

  const { Song } = getModels();

  try {
    // 1. Check if the song has cached lyrics in the database
    const querySong = await Song.findOne({ title: { $regex: new RegExp("^" + title.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&') + "$", 'i') } });
    if (querySong && querySong.lyrics && querySong.lyrics.length > 0) {
      return res.json(querySong.lyrics);
    }

    // 2. Try to generate timed lyrics using Gemini/OpenAI
    const apiKey = process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY;
    if (apiKey) {
      try {
        const songDur = duration ? parseInt(duration) : 180;
        const prompt = `Generate real, accurate synchronized lyrics for the song: "${title}" by "${artist}".
Format the output as a valid JSON array of objects, where each object has "time" (integer offset in seconds from the start of the song) and "text" (the lyrics line).
Distribute the lines accurately across the song's duration of ${songDur} seconds. Include standard markers like "[Intro]", "[Chorus]", etc.
Output ONLY the raw JSON array. Example: [{"time": 0, "text": "[Intro]"}, {"time": 15, "text": "First lyric line"}]`;

        const responseText = await callLLM(prompt, true);
        const parsedLyrics = JSON.parse(responseText.trim());
        
        if (Array.isArray(parsedLyrics)) {
          // Cache the lyrics in database for this song so we don't query the LLM again
          if (querySong) {
            await Song.updateOne({ _id: querySong._id }, { $set: { lyrics: parsedLyrics } });
          }
          return res.json(parsedLyrics);
        }
      } catch (aiErr) {
        console.error("AI Lyrics Generation failed, falling back:", aiErr.message);
      }
    }

    // 3. Fallback: return empty so the client uses its procedural generation
    res.json([]);
  } catch (err) {
    res.status(500).json({ error: 'Error generating lyrics' });
  }
});

// --- AI PLAYLIST ASSISTANT ---
app.post('/api/ai/playlist', authenticateToken, async (req, res) => {
  const { prompt } = req.body;
  const { Song } = getModels();
  if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

  try {
    const allSongs = await Song.find({});
    let matchingSongIds = [];
    let methodUsed = "AI Engine";

    const apiKey = process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY;
    if (apiKey) {
      try {
        const songTitlesString = allSongs.map(s => `"${s.title}" by "${s.artist}" (ID: ${s._id})`).join(', ');
        
        let aiSelectedIds = [];
        
        if (process.env.GEMINI_API_KEY) {
          // Gemini API Fetch
          const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`;
          const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{
                parts: [{
                  text: `You are a 2006 DJ. Given the user's mood prompt: "${prompt}", select a relevant sublist of songs from this available list: [${songTitlesString}].
Your output MUST be a valid JSON array of strings containing ONLY the song IDs. Do not output markdown, code blocks, or explanations. Example output: ["s1", "s3"]`
                }]
              }],
              generationConfig: {
                responseMimeType: "application/json"
              }
            })
          });
          const result = await response.json();
          const responseText = result.candidates[0].content.parts[0].text;
          aiSelectedIds = JSON.parse(responseText.trim());
        } else {
          // OpenAI API Fetch
          const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`
            },
            body: JSON.stringify({
              model: 'gpt-3.5-turbo',
              messages: [{
                role: 'user',
                content: `You are a 2006 DJ. Given the user's mood prompt: "${prompt}", select a relevant sublist of songs from this available list: [${songTitlesString}].
Your output MUST be a valid JSON array of strings containing ONLY the song IDs. Example: ["s1", "s3"]`
              }],
              response_format: { type: "json_object" }
            })
          });
          const result = await response.json();
          const data = JSON.parse(result.choices[0].message.content);
          aiSelectedIds = data.songs || data.ids || Object.values(data)[0] || [];
        }

        if (Array.isArray(aiSelectedIds)) {
          matchingSongIds = aiSelectedIds.map(id => id.toString());
        }
      } catch (aiErr) {
        console.error("AI API failed, falling back to offline matcher:", aiErr.message);
        methodUsed = "Offline Nostalgia Parser";
      }
    } else {
      methodUsed = "Offline Nostalgia Parser";
    }

    // Offline rule-based matching if no API key or API call failed
    if (matchingSongIds.length === 0) {
      const lowerPrompt = prompt.toLowerCase();
      
      // Classify based on mood tags or content
      if (lowerPrompt.includes("relax") || lowerPrompt.includes("chill") || lowerPrompt.includes("sleep") || lowerPrompt.includes("rain") || lowerPrompt.includes("sad")) {
        matchingSongIds = allSongs.filter(s => s.moods.includes("Sleep") || s.moods.includes("Rainy Day") || s.moods.includes("Study")).map(s => s._id);
      } else if (lowerPrompt.includes("gym") || lowerPrompt.includes("workout") || lowerPrompt.includes("run") || lowerPrompt.includes("hype") || lowerPrompt.includes("energy")) {
        matchingSongIds = allSongs.filter(s => s.moods.includes("Workout") || s.moods.includes("Gaming")).map(s => s._id);
      } else if (lowerPrompt.includes("party") || lowerPrompt.includes("dance") || lowerPrompt.includes("club")) {
        matchingSongIds = allSongs.filter(s => s.moods.includes("Party") || s.moods.includes("Happy")).map(s => s._id);
      } else if (lowerPrompt.includes("game") || lowerPrompt.includes("gaming") || lowerPrompt.includes("rock") || lowerPrompt.includes("emo")) {
        matchingSongIds = allSongs.filter(s => s.moods.includes("Gaming") || s.artist.includes("Chemical")).map(s => s._id);
      } else {
        // Random mix of 4 songs
        matchingSongIds = allSongs.slice(0, 4).map(s => s._id);
      }
    }

    // Load full song details
    const selectedSongs = allSongs.filter(s => matchingSongIds.includes(s._id));
    res.json({
      playlistName: `AI: ${prompt.substring(0, 20)}${prompt.length > 20 ? '...' : ''}`,
      songs: selectedSongs,
      engine: methodUsed
    });
  } catch (err) {
    res.status(500).json({ error: 'AI Playlist generation error' });
  }
});

// Serve static frontend build assets in production
const frontendDist = path.join(__dirname, '../frontend/dist');
app.use(express.static(frontendDist));

// Fallback to React index.html for client side routing
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) {
    return next();
  }
  const indexPath = path.join(frontendDist, 'index.html');
  if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    res.status(404).send('Frontend not built. Please run "npm run build:frontend" in the root directory first.');
  }
});

// Start Express server
const MONGO_URI = process.env.MONGO_URI || '';
ensureSongsDownloaded().then(() => {
  connectDb(MONGO_URI).then(() => {
    app.listen(PORT, () => {
      console.log(`========================================`);
      console.log(`   Spotify 2006 Backend Server Active   `);
      console.log(`   Running on http://localhost:${PORT} `);
      console.log(`   Database Mode: ${getModels().User.constructor.name === 'MockModel' ? 'JSON Local fallback' : 'MongoDB'}`);
      console.log(`========================================`);
    });
  });
});
