const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

// File path for JSON fallback
const MOCK_DB_FILE = path.join(__dirname, 'mock-db.json');

// Global flag to track if we are using MongoDB or JSON fallback
let useMongo = false;

// Default initial database content for the JSON fallback
const initialData = {
  users: [],
  songs: [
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
  ],
  playlists: [],
  messages: []
};

// Helper for JSON DB file operations
function readMockDb() {
  if (!fs.existsSync(MOCK_DB_FILE)) {
    fs.writeFileSync(MOCK_DB_FILE, JSON.stringify(initialData, null, 2));
    return initialData;
  }
  try {
    const data = fs.readFileSync(MOCK_DB_FILE, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    console.error("Error reading JSON fallback DB:", err);
    return initialData;
  }
}

function writeMockDb(data) {
  try {
    fs.writeFileSync(MOCK_DB_FILE, JSON.stringify(data, null, 2));
  } catch (err) {
    console.error("Error writing JSON fallback DB:", err);
  }
}

// Custom mock model class that acts like Mongoose models
class MockModel {
  constructor(collectionName) {
    this.coll = collectionName;
  }

  generateId() {
    return Math.random().toString(36).substring(2, 11);
  }

  async find(query = {}) {
    const db = readMockDb();
    let items = db[this.coll] || [];
    
    // Simple query filtering
    return items.filter(item => {
      for (let key in query) {
        if (query[key] && typeof query[key] === 'object' && query[key].$in) {
          if (!Array.isArray(item[key]) || !item[key].some(val => query[key].$in.includes(val))) {
            return false;
          }
        } else if (query[key] !== undefined && item[key] !== query[key]) {
          return false;
        }
      }
      return true;
    });
  }

  async findOne(query = {}) {
    const items = await this.find(query);
    return items[0] || null;
  }

  async findById(id) {
    const db = readMockDb();
    const items = db[this.coll] || [];
    return items.find(item => item._id === id) || null;
  }

  async create(data) {
    const db = readMockDb();
    const newDoc = {
      _id: this.generateId(),
      createdAt: new Date().toISOString(),
      ...data
    };
    db[this.coll] = db[this.coll] || [];
    db[this.coll].push(newDoc);
    writeMockDb(db);
    return newDoc;
  }

  async findByIdAndUpdate(id, update, options = {}) {
    const db = readMockDb();
    db[this.coll] = db[this.coll] || [];
    const index = db[this.coll].findIndex(item => item._id === id);
    if (index === -1) return null;
    
    const original = db[this.coll][index];
    const updated = {
      ...original,
      ...(update.$set || update),
      _id: id // Ensure ID doesn't change
    };
    
    db[this.coll][index] = updated;
    writeMockDb(db);
    return options.new ? updated : original;
  }

  async deleteOne(query = {}) {
    const db = readMockDb();
    db[this.coll] = db[this.coll] || [];
    const beforeCount = db[this.coll].length;
    
    db[this.coll] = db[this.coll].filter(item => {
      for (let key in query) {
        if (item[key] !== query[key]) return true;
      }
      return false;
    });
    
    writeMockDb(db);
    return { deletedCount: beforeCount - db[this.coll].length };
  }

  async updateOne(query = {}, update = {}) {
    const db = readMockDb();
    db[this.coll] = db[this.coll] || [];
    const index = db[this.coll].findIndex(item => {
      for (let key in query) {
        if (item[key] !== query[key]) return false;
      }
      return true;
    });
    
    if (index === -1) return { nModified: 0 };
    const original = db[this.coll][index];
    db[this.coll][index] = {
      ...original,
      ...(update.$set || update)
    };
    writeMockDb(db);
    return { nModified: 1 };
  }
}

// Schemas & Models container
let dbModels = {};

// We initialize the fallback models right away
const fallbackModels = {
  User: new MockModel('users'),
  Song: new MockModel('songs'),
  Playlist: new MockModel('playlists'),
  Message: new MockModel('messages')
};

// Initialize connection
async function connectDb(mongoUri) {
  if (!mongoUri) {
    console.log("No MongoDB URI provided. Starting in Local JSON fallback mode.");
    useMongo = false;
    dbModels = fallbackModels;
    // Load initial seeds into the fallback JSON db
    readMockDb();
    return false;
  }

  try {
    console.log("Connecting to MongoDB...");
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 3000
    });
    console.log("MongoDB connection successful!");
    useMongo = true;
    
    // Define Mongoose Schemas
    const userSchema = new mongoose.Schema({
      username: { type: String, required: true, unique: true },
      passwordHash: { type: String, required: true },
      avatarUrl: String,
      status: { type: String, default: "Online" }, // Online, Offline, Away, Busy
      customStatus: String, // E.g., "Listening to Shakira"
      friends: [String] // List of usernames
    });

    const songSchema = new mongoose.Schema({
      title: String,
      artist: String,
      album: String,
      duration: Number,
      url: String,
      coverUrl: String,
      moods: [String],
      lyrics: [{ time: Number, text: String }]
    });

    const playlistSchema = new mongoose.Schema({
      name: String,
      createdBy: String, // username
      songs: [String], // Array of song IDs
      isPublic: { type: Boolean, default: true }
    });

    const messageSchema = new mongoose.Schema({
      sender: String, // username
      receiver: String, // username
      text: String,
      timestamp: { type: Date, default: Date.now }
    });

    // Register mongoose models
    dbModels = {
      User: mongoose.model('User', userSchema),
      Song: mongoose.model('Song', songSchema),
      Playlist: mongoose.model('Playlist', playlistSchema),
      Message: mongoose.model('Message', messageSchema)
    };

    // Seed database if empty
    const count = await dbModels.Song.countDocuments();
    if (count === 0) {
      await dbModels.Song.insertMany(initialData.songs);
      console.log("Seeded database with default 2006 tracks!");
    }

    return true;
  } catch (err) {
    console.warn("MongoDB connection failed. Falling back to Local JSON database.", err.message);
    useMongo = false;
    dbModels = fallbackModels;
    // Setup JSON fallback database files
    readMockDb();
    return false;
  }
}

module.exports = {
  connectDb,
  getModels: () => dbModels,
  isMongo: () => useMongo
};
