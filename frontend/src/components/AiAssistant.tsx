import React, { useState, useEffect } from 'react';
import { Sparkles, Play, Plus } from 'lucide-react';
import { playClick, playError } from '../utils/soundSynth';
import { apiFetch } from '../utils/apiClient';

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
  "Pinging Synkra AI neural matrix... ⚡",
  "Analyzing vibe & audio frequency... 🧠",
  "Selecting floating track deck cards... 🎶",
  "Synthesizing customized AI playlist... 🪄"
];

export const AiAssistant: React.FC<AiAssistantProps> = ({ token: _token, onPlayPlaylist, onSavePlaylist }) => {
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentPhase, setCurrentPhase] = useState(0);
  const [result, setResult] = useState<{ playlistName: string; songs: Song[]; engine: string } | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let timer: any;
    if (isLoading) {
      timer = setInterval(() => {
        setCurrentPhase(prev => (prev + 1) % THINKING_PHASES.length);
      }, 1200);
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
      const data = await apiFetch('ai/playlist', {
        method: 'POST',
        body: JSON.stringify({ prompt: prompt.trim() })
      });

      setResult(data);
    } catch (err: any) {
      playError();
      setErrorMsg(err.message || 'API connection failed. Please ensure server is active.');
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
    <div className="w-full h-full flex flex-col glass-card rounded-3xl p-6 text-white select-none border border-amber-500/20 shadow-2xl min-h-0">
      {/* Synkra AI Header */}
      <div className="flex items-center gap-3 bg-amber-500/10 border border-amber-400/20 p-4 rounded-2xl mb-4">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-yellow-400 text-black flex items-center justify-center shrink-0 font-bold shadow">
          <Sparkles size={20} />
        </div>
        <div>
          <h2 className="font-extrabold text-base text-white">Synkra AI Music Engine</h2>
          <p className="text-xs text-amber-200/70">
            Describe any vibe (e.g. "late night chill", "energetic gym workout", "happy summer roadtrip") and Synkra AI will curate a floating playlist deck for you.
          </p>
        </div>
      </div>

      {/* Main Glass Panel */}
      <div className="flex-1 bg-black/30 border border-white/10 rounded-2xl p-5 flex flex-col gap-4 min-h-0 overflow-y-auto">
        {errorMsg && (
          <div className="bg-red-500/20 border border-red-400/40 text-red-200 text-xs p-3 rounded-xl font-medium">
            ⚠️ {errorMsg}
          </div>
        )}

        {/* Prompt Input Form */}
        {!isLoading && !result && (
          <form onSubmit={handleGenerate} className="flex flex-col gap-3">
            <label className="font-semibold text-xs text-amber-200/90">Describe your audio vibe:</label>
            <input
              type="text"
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              placeholder="e.g. Energetic workout hype, or relaxing rainy evening acoustics"
              className="w-full px-4 py-3 bg-black/40 border border-white/15 rounded-2xl outline-none text-sm text-white placeholder-amber-200/40 focus:border-amber-400/60 transition-all"
              maxLength={80}
              required
            />
            <div className="text-[11px] text-amber-200/50 italic">
              Ideas: "focus study ambient", "high energy dance party", "chill sunset acoustic"
            </div>
            
            <button
              type="submit"
              className="mt-2 py-3 bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-black font-extrabold text-sm rounded-2xl shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <Sparkles size={16} />
              <span>Generate Synkra AI Deck</span>
            </button>
          </form>
        )}

        {/* Loading / Thinking Screen */}
        {isLoading && (
          <div className="flex-1 flex flex-col items-center justify-center py-10 text-center">
            <div className="w-14 h-14 border-4 border-amber-400 border-t-transparent rounded-full animate-spin mb-4"></div>
            <span className="font-bold text-sm text-amber-200 animate-pulse block">
              {THINKING_PHASES[currentPhase]}
            </span>
          </div>
        )}

        {/* Generated Result display */}
        {result && (
          <div className="flex-1 flex flex-col min-h-0 gap-3">
            <div className="flex justify-between items-center bg-amber-500/10 border border-amber-400/20 p-3 rounded-2xl">
              <div>
                <span className="font-extrabold text-sm text-white block">✨ Curated AI Deck</span>
                <span className="text-[10px] text-amber-200/60 font-medium">
                  Engine: {result.engine}
                </span>
              </div>
              
              <div className="flex gap-2">
                <button
                  onClick={handlePlayResult}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-amber-500 to-yellow-400 text-black rounded-xl font-extrabold text-xs shadow-md cursor-pointer hover:scale-105 transition-all"
                >
                  <Play size={12} className="fill-current" />
                  <span>Play Deck</span>
                </button>

                <button
                  onClick={handleSaveResult}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 border border-white/15 text-amber-100 rounded-xl font-bold text-xs shadow-md cursor-pointer transition-all"
                >
                  <Plus size={12} />
                  <span>Save</span>
                </button>
              </div>
            </div>

            {/* Songs List */}
            <div className="flex-1 overflow-y-auto border border-white/10 rounded-2xl p-2 flex flex-col gap-1.5">
              {result.songs.length === 0 ? (
                <div className="text-amber-200/50 italic py-10 text-center text-xs">
                  No matching tracks found.
                </div>
              ) : (
                result.songs.map((song, index) => (
                  <div
                    key={song._id}
                    className="flex justify-between items-center p-2 hover:bg-white/10 rounded-xl transition-all border border-transparent hover:border-white/10"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img src={song.coverUrl} alt="" className="w-8 h-8 rounded-lg object-cover shrink-0 border border-white/10" />
                      <div className="min-w-0 leading-tight">
                        <span className="font-bold block truncate text-xs text-white">
                          {index + 1}. {song.title}
                        </span>
                        <span className="text-[10.5px] text-amber-200/70 truncate block">
                          {song.artist} • {song.album}
                        </span>
                      </div>
                    </div>
                    <span className="text-[11px] text-amber-200/60 font-mono">
                      {Math.floor(song.duration / 60)}:{(song.duration % 60).toString().padStart(2, '0')}
                    </span>
                  </div>
                ))
              )}
            </div>

            <button
              onClick={() => { playClick(); setResult(null); }}
              className="py-2 bg-white/10 hover:bg-white/15 border border-white/15 text-amber-200 font-bold rounded-2xl text-xs cursor-pointer transition-all"
            >
              ← Search Another Vibe
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

