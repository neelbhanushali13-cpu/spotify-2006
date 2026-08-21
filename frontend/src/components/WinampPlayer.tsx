import React from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, Shuffle, Repeat, Mic, Sparkles } from 'lucide-react';
import { playClick } from '../utils/soundSynth';

interface Song {
  _id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  url: string;
  coverUrl: string;
}

interface WinampPlayerProps {
  currentSong: Song | null;
  isPlaying: boolean;
  onPlayPause: () => void;
  onStop: () => void;
  onNext: () => void;
  onPrev: () => void;
  currentTime: number;
  duration: number;
  onSeek: (time: number) => void;
  volume: number;
  onVolumeChange: (vol: number) => void;
  isShuffle: boolean;
  onToggleShuffle: () => void;
  isRepeat: boolean;
  onToggleRepeat: () => void;
  audioRef: React.RefObject<HTMLAudioElement | null>;
  onToggleLyrics?: () => void;
  onToggleAi?: () => void;
}

export const WinampPlayer: React.FC<WinampPlayerProps> = ({
  currentSong,
  isPlaying,
  onPlayPause,
  onNext,
  onPrev,
  currentTime,
  duration,
  onSeek,
  volume,
  onVolumeChange,
  isShuffle,
  onToggleShuffle,
  isRepeat,
  onToggleRepeat,
  onToggleLyrics,
  onToggleAi
}) => {
  const formatTime = (secs: number) => {
    if (!secs || isNaN(secs)) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleSeekChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onSeek(parseFloat(e.target.value));
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onVolumeChange(parseFloat(e.target.value));
  };

  return (
    <div className="w-full flex flex-col items-center gap-2 px-4 select-none">
      {/* Floating Translucent Glass Player Bar */}
      <div className="w-full max-w-3xl glass-floating-bar rounded-full px-6 py-2.5 flex items-center justify-between gap-4 border border-white/20 shadow-2xl relative z-50">
        
        {/* Playback Controls (Left) */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => { playClick(); onPrev(); }}
            className="p-2 rounded-full text-amber-100/70 hover:text-amber-300 hover:bg-white/10 transition-all cursor-pointer"
            title="Previous Track"
          >
            <SkipBack size={18} className="fill-current" />
          </button>

          <button
            onClick={() => { playClick(); onPlayPause(); }}
            className="w-10 h-10 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-400 text-black flex items-center justify-center shadow-lg hover:scale-105 transition-all cursor-pointer"
            title={isPlaying ? "Pause" : "Play"}
          >
            {isPlaying ? <Pause size={20} className="fill-current" /> : <Play size={20} className="fill-current ml-0.5" />}
          </button>

          <button
            onClick={() => { playClick(); onNext(); }}
            className="p-2 rounded-full text-amber-100/70 hover:text-amber-300 hover:bg-white/10 transition-all cursor-pointer"
            title="Next Track"
          >
            <SkipForward size={18} className="fill-current" />
          </button>
        </div>

        {/* Current Track & Seek Center Card */}
        <div className="flex-1 flex items-center gap-3 bg-black/30 border border-white/10 rounded-2xl px-3 py-1.5 min-w-0">
          <div className="w-9 h-9 rounded-xl overflow-hidden bg-amber-950/40 shrink-0 border border-amber-400/20 shadow">
            {currentSong ? (
              <img src={currentSong.coverUrl} alt="Artwork" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-amber-400 font-bold text-xs">SY</div>
            )}
          </div>

          <div className="flex-1 min-w-0 flex flex-col justify-center">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold text-white truncate max-w-[160px]">
                {currentSong ? currentSong.title : 'Synkra Audio Engine'}
              </span>
              <span className="text-[10px] text-amber-200/60 font-mono shrink-0">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-[10.5px] text-amber-200/70 truncate max-w-[180px]">
                {currentSong ? currentSong.artist : 'Select a track to play'}
              </span>

              {/* Live Equalizer Wave Animation */}
              {isPlaying && (
                <div className="flex items-end gap-[2px] h-3 px-1">
                  <div className="w-[3px] bg-amber-400 rounded-full animate-eq-1" />
                  <div className="w-[3px] bg-yellow-300 rounded-full animate-eq-2" />
                  <div className="w-[3px] bg-amber-500 rounded-full animate-eq-3" />
                  <div className="w-[3px] bg-yellow-400 rounded-full animate-eq-4" />
                </div>
              )}
            </div>

            {/* Seek Bar */}
            <input
              type="range"
              min="0"
              max={duration || 100}
              value={currentTime}
              onChange={handleSeekChange}
              className="w-full h-1 bg-white/10 rounded-full appearance-none cursor-pointer outline-none accent-amber-400 mt-1"
            />
          </div>
        </div>

        {/* Action Toggles & Volume (Right) */}
        <div className="flex items-center gap-2">
          {onToggleLyrics && (
            <button
              onClick={() => { playClick(); onToggleLyrics(); }}
              className="p-2 rounded-full text-amber-100/70 hover:text-amber-300 hover:bg-white/10 transition-all cursor-pointer"
              title="Karaoke Lyrics"
            >
              <Mic size={16} />
            </button>
          )}

          {onToggleAi && (
            <button
              onClick={() => { playClick(); onToggleAi(); }}
              className="p-2 rounded-full text-amber-100/70 hover:text-amber-300 hover:bg-white/10 transition-all cursor-pointer"
              title="AI Playlist Generator"
            >
              <Sparkles size={16} />
            </button>
          )}

          <button
            onClick={() => { playClick(); onToggleShuffle(); }}
            className={`p-2 rounded-full transition-all cursor-pointer ${isShuffle ? 'text-amber-400 bg-amber-500/20' : 'text-amber-100/50 hover:text-amber-200'}`}
            title="Shuffle"
          >
            <Shuffle size={15} />
          </button>

          <button
            onClick={() => { playClick(); onToggleRepeat(); }}
            className={`p-2 rounded-full transition-all cursor-pointer ${isRepeat ? 'text-amber-400 bg-amber-500/20' : 'text-amber-100/50 hover:text-amber-200'}`}
            title="Repeat"
          >
            <Repeat size={15} />
          </button>

          {/* Volume Control */}
          <div className="flex items-center gap-1.5 ml-1">
            <Volume2 size={16} className="text-amber-100/70 shrink-0" />
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={handleVolumeChange}
              className="w-16 h-1 bg-white/10 rounded-full appearance-none cursor-pointer outline-none accent-amber-400"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

