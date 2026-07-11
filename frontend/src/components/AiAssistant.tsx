import React, { useState, useEffect } from 'react';
import { Sparkles, Play, Plus } from 'lucide-react';
import { playClick, playError } from '../utils/soundSynth';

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

interface AiAssistantProps {
  token: string;
  onPlayPlaylist: (name: string, songs: Song[]) => void;
  onSavePlaylist: (name: string, songs: Song[]) => void;
}

const THINKING_PHASES = [
  "Connecting to Spotify supercomputer via 56k dial-up... 🔌",
  "Pinging AI server matrix... 🛸",
  "Analyzing mood wavelengths... 🧠",
  "Sorting vintage 2006 MP3 files... 💿",
  "Consulting with DJ 2006 algorithm... 🎧",
  "Finalizing nostalgic track compression... 💾"
];

export const AiAssistant: React.FC<AiAssistantProps> = ({ token, onPlayPlaylist, onSavePlaylist }) => {
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentPhase, setCurrentPhase] = useState(0);
  const [result, setResult] = useState<{ playlistName: string; songs: Song[]; engine: string } | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Rotate thinking phases when loading
  useEffect(() => {
    let timer: any;
    if (isLoading) {
      timer = setInterval(() => {
        setCurrentPhase(prev => (prev + 1) % THINKING_PHASES.length);
      }, 1500);
    } else {
      setCurrentPhase(0);
    }
    return () => clearInterval(timer);
  }, [isLoading]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    
    playClick();
    setIsLoading(true);
    setErrorMsg('');
    setResult(null);

    try {
      const response = await fetch('http://localhost:5000/api/ai/playlist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ prompt: prompt.trim() })
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Playlist generation failed');
      }

      setResult(data);
    } catch (err: any) {
      playError();
      setErrorMsg(err.message || 'API connection failed. Please ensure backend is running.');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlayResult = () => {
    if (!result) return;
    playClick();
    onPlayPlaylist(result.playlistName, result.songs);
  };

  const handleSaveResult = () => {
    if (!result) return;
    playClick();
    onSavePlaylist(result.playlistName, result.songs);
  };

  return (
    <div className="w-full h-full flex flex-col bg-xp-panel font-tahoma text-[11px] p-2 text-black select-none">
      {/* Intro branding banner */}
      <div className="bg-[#eff4fc] border border-[#abc7ec] p-2 rounded mb-2.5 flex items-center gap-2">
        <div className="text-[16px] bg-[#dbeafe] p-1.5 rounded border border-[#a0c0f0]">🤖</div>
        <div>
          <h2 className="font-bold text-[12px] text-blue-900">AI Playlist Assistant Wizard</h2>
          <p className="text-[9.5px] text-gray-500">
            Tell the AI how you feel (e.g. "I want gym hype music" or "sad rainy day tunes") and it will curate a vintage 2006 soundtrack for you.
          </p>
        </div>
      </div>

      {/* Main Panel Content */}
      <div className="flex-1 bg-white xp-border-inset p-2.5 flex flex-col gap-3 min-h-0 overflow-y-auto">
        {/* Error message */}
        {errorMsg && (
          <div className="bg-red-50 text-[#e81123] border border-red-200 p-2 rounded flex gap-1.5 items-center font-bold">
            <span>⚠️</span>
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Input Form */}
        {!isLoading && !result && (
          <form onSubmit={handleGenerate} className="flex flex-col gap-2">
            <span className="font-bold text-[10px] text-gray-600 block">Describe your vibe:</span>
            <input
              type="text"
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              placeholder="e.g. I want to rock out to emo bands, or relaxing rainy day sleep tracks"
              className="w-full px-2 py-1.5 border border-[#ccc] rounded outline-none text-[11px] xp-border-inset bg-[#fafafa]"
              maxLength={80}
              required
            />
            <div className="text-[9px] text-gray-400 italic">
              Example prompt ideas: "nostalgic love songs", "gaming workout beat", "happy party mix"
            </div>
            
            <button
              type="submit"
              className="mt-1 flex items-center justify-center gap-1.5 py-1.5 xp-btn-blue font-bold cursor-pointer"
            >
              <Sparkles size={12} className="text-yellow-300" />
              <span>Generate Playlist!</span>
            </button>
          </form>
        )}

        {/* Loading / Thinking Screen */}
        {isLoading && (
          <div className="flex-1 flex flex-col items-center justify-center py-6 text-center">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4"></div>
            
            <span className="font-bold text-[11px] text-blue-900 animate-pulse block">
              {THINKING_PHASES[currentPhase]}
            </span>
            
            <div className="w-[180px] h-[10px] border border-gray-300 rounded p-[1px] mt-4 bg-gray-100 overflow-hidden">
              <div className="h-full bg-xp-green w-[40%] rounded-sm animate-[bounce_1.2s_infinite_ease-in-out]"></div>
            </div>
          </div>
        )}

        {/* Generated Result display */}
        {result && (
          <div className="flex-1 flex flex-col min-h-0 gap-2 font-tahoma">
            {/* Meta Header */}
            <div className="flex justify-between items-center bg-blue-50 border border-blue-100 p-2 rounded">
              <div>
                <span className="font-bold text-[12px] text-blue-950 block">✨ Curated Playlist Ready</span>
                <span className="text-[8.5px] text-gray-500 uppercase tracking-wider font-semibold">
                  Resolved by: {result.engine}
                </span>
              </div>
              
              <div className="flex gap-1.5">
                <button
                  onClick={handlePlayResult}
                  className="flex items-center gap-1 px-2.5 py-1 bg-[#3c812d] hover:bg-[#307a22] text-white rounded font-bold border border-[#1c5211] shadow-sm cursor-pointer"
                  title="Play generated tracks now"
                >
                  <Play size={10} className="fill-current" />
                  <span>Play</span>
                </button>

                <button
                  onClick={handleSaveResult}
                  className="flex items-center gap-1 px-2.5 py-1 bg-[#f0f0f5] border border-[#a0a0b0] hover:bg-[#e4e4ec] text-gray-800 rounded font-bold shadow-sm cursor-pointer"
                  title="Save to your music library"
                >
                  <Plus size={10} />
                  <span>Save</span>
                </button>
              </div>
            </div>

            {/* Songs List */}
            <div className="flex-1 overflow-y-auto border border-gray-200 rounded p-1 flex flex-col gap-1">
              {result.songs.length === 0 ? (
                <div className="text-gray-400 italic py-6 text-center">
                  No matching songs found in database matching that description.
                </div>
              ) : (
                result.songs.map((song, index) => (
                  <div
                    key={song._id}
                    className="flex justify-between items-center p-1.5 hover:bg-blue-50 rounded border border-transparent hover:border-blue-100"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-[24px] h-[24px] bg-black border border-gray-400 p-[1px] flex-shrink-0">
                        <img src={song.coverUrl} alt="" className="w-full h-full object-cover" />
                      </div>
                      <div className="min-w-0 leading-tight">
                        <span className="font-bold block truncate text-gray-800">
                          {index + 1}. {song.title}
                        </span>
                        <span className="text-[9.5px] text-gray-500 truncate block">
                          {song.artist} • {song.album}
                        </span>
                      </div>
                    </div>
                    <span className="text-[9.5px] text-gray-400">
                      {Math.floor(song.duration / 60)}:{(song.duration % 60).toString().padStart(2, '0')}
                    </span>
                  </div>
                ))
              )}
            </div>

            {/* Back search */}
            <button
              onClick={() => { playClick(); setResult(null); }}
              className="py-1 bg-gray-200 border border-[#808080] hover:bg-gray-100 font-bold rounded cursor-pointer mt-1"
            >
              ← Search Another Vibe
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
