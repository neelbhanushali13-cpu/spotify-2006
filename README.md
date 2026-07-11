# 💿 Spotify 2006 (Retro Web App)

> A nostalgic, pixel-perfect music player experience styled after Windows XP, Winamp, and MSN Messenger from the year 2006!

### 🔗 **[Click here to play the live web demo!](https://neelbhanushali13-cpu.github.io/spotify-2006/)**

---

## 🎨 Visual Preview & Features

*   **Winamp-style Music Player:** Custom audio player controls with track playback, timeline seeking, volume adjustment, and cover art.
*   **MSN Buddy List & Chat:** A fully interactive retro chat client to talk with buddy bots or add friends.
*   **AI Playlist Generator:** Describe a mood or theme, and the dial-up AI algorithm will assemble a personalized retro compilation.
*   **Karaoke Timed Lyrics:** Watch synchronous scrolling timed lyrics as your favorite tracks play.
*   **XP Theme Engine:** Nostalgic Windows XP styled windows, error windows, start-up chimes, and dial-up animations.
*   **Offline Mock Database:** Fully playable directly in the browser using a local client-side database wrapper when the backend is offline.

---

## 🛠️ Local Development & Running the App

The repository is structured as a full-stack JavaScript application containing a **React/Vite frontend** and an **Express/Node backend** (which features optional Spotify API search integration and JioSaavn fallback APIs).

### Prerequisites
*   Node.js (v18 or higher)
*   npm

### 1. Running the Backend Server
1. Navigate to the `backend` folder:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. *(Optional)* Configure a `.env` file to enable the Spotify search engine:
   ```env
   PORT=5000
   SPOTIFY_CLIENT_ID=your_spotify_client_id
   SPOTIFY_CLIENT_SECRET=your_spotify_client_secret
   ```
4. Start the backend:
   ```bash
   npm start
   ```
   The backend server will run on `http://localhost:5000`.

### 2. Running the Frontend (Vite)
1. Navigate to the `frontend` folder:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173/` in your browser to run the app. It will automatically connect to your local backend server on port 5000 (and fall back to client-side Mock Mode if the server isn't running).

---

## 📦 Building & Deploying the Static App

To build and compile the self-contained static app (e.g. for GitHub Pages deployment):
```bash
cd frontend
npm run build
```
This outputs compiled static files including built scripts, stylesheets, and assets (copied MP3 songs) into `frontend/dist`.
