import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, Square, SkipBack, SkipForward, Volume2, Shuffle, Repeat } from 'lucide-react';
import { playClick } from '../utils/soundSynth';

interface Song {
  _id: string;
  title: string;
  artist: string;
  album: string;
  duration: number; // in seconds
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
}

export const WinampPlayer: React.FC<WinampPlayerProps> = ({
  currentSong,
  isPlaying,
  onPlayPause,
  onStop,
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
  audioRef
}) => {
  const [timeMode, setTimeMode] = useState<'elapsed' | 'remaining'>('elapsed');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);


  // Toggle elapsed/remaining time display
  const toggleTimeMode = () => {
    playClick();
    setTimeMode(prev => prev === 'elapsed' ? 'remaining' : 'elapsed');
  };

  // Format digital time
  const formatDigitalTime = () => {
    let t = currentTime;
    if (timeMode === 'remaining' && duration) {
      t = duration - currentTime;
    }
    const mins = Math.floor(t / 60);
    const secs = Math.floor(t % 60);
    const prefix = timeMode === 'remaining' ? '-' : '';
    return `${prefix}${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Real-time canvas visualizer with fallback
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bufferLength = 16;
    const dataArray = new Uint8Array(bufferLength);

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Background grill
      ctx.fillStyle = '#0f1115';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#171a22';
      for (let y = 1; y < canvas.height; y += 3) {
        ctx.fillRect(0, y, canvas.width, 1);
      }

      if (isPlaying) {
        // Procedural visualizer data: fluctuate bands rhythmically
        for (let i = 0; i < bufferLength; i++) {
          const speed = 0.05 + (i * 0.02);
          const peak = 50 + Math.sin(Date.now() * speed) * 35 + Math.random() * 20;
          dataArray[i] = Math.max(10, Math.min(255, peak));
        }
      } else {
        // Zero state
        dataArray.fill(0);
      }

      const barWidth = (canvas.width / bufferLength) - 1;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        const value = dataArray[i];
        const percent = value / 255;
        const barHeight = percent * canvas.height;

        // Visualizer Gradient (Green -> Orange -> Red)
        const grad = ctx.createLinearGradient(0, canvas.height, 0, 0);
        grad.addColorStop(0, '#00e600');
        grad.addColorStop(0.6, '#ffcc00');
        grad.addColorStop(0.9, '#ff3300');

        ctx.fillStyle = grad;
        ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);

        x += barWidth + 1;
      }

      animationRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isPlaying, audioRef]);

  const handleSeekChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onSeek(parseFloat(e.target.value));
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onVolumeChange(parseFloat(e.target.value));
  };

  return (
    <div className="w-full bg-[#1b1c20] text-gray-300 font-mono text-[11px] p-2 border-2 border-[#3c3e46] shadow-winamp-outset rounded select-none flex flex-col gap-2">
      {/* Top Titlebar */}
      <div className="winamp-titlebar flex justify-between items-center px-1 py-0.5 text-[9px] font-bold text-gray-400">
        <span className="text-[#39ff14] text-[10px]">⚡ WINAMP 2006</span>
        <div className="flex gap-1.5">
          <div className="w-[9px] h-[9px] bg-red-800 border border-red-900 rounded-sm"></div>
          <div className="w-[9px] h-[9px] bg-yellow-700 border border-yellow-800 rounded-sm"></div>
          <div className="w-[9px] h-[9px] bg-green-800 border border-green-900 rounded-sm"></div>
        </div>
      </div>

      {/* Main Panel */}
      <div className="grid grid-cols-12 gap-2 bg-[#0e0f11] p-1.5 border border-[#30323a] rounded">
        {/* Left Side: Status, Timer, Visualizer */}
        <div className="col-span-8 flex flex-col gap-1.5">
          {/* Ticker & Metadata Info */}
          <div className="h-[20px] bg-black border border-[#2d2e34] overflow-hidden flex items-center justify-between px-1 text-[#39ff14] font-bold text-[10px]">
            {currentSong ? (
              <div className="w-full overflow-hidden relative">
                <div className="animate-marquee whitespace-nowrap">
                  *** NOW PLAYING: {currentSong.title} - {currentSong.artist} ({currentSong.album}) ***
                </div>
              </div>
            ) : (
              <span className="text-gray-500 font-semibold italic">WINAMP: STANDBY...</span>
            )}
          </div>

          <div className="flex items-center justify-between gap-2">
            {/* O-CLOCK / Digital Timer */}
            <div
              onClick={toggleTimeMode}
              className="px-2 py-0.5 bg-black rounded border border-[#2d2e34] cursor-pointer hover:border-gray-600 flex items-center justify-center min-w-[70px]"
            >
              <span className="text-[17px] font-bold text-[#39ff14] tracking-widest font-mono text-shadow-glow">
                {formatDigitalTime()}
              </span>
            </div>

            {/* KBPS / KHZ Indicators */}
            <div className="flex flex-col text-[8px] text-gray-500 leading-tight">
              <span className={currentSong ? 'text-[#39ff14]' : ''}>192 KBPS</span>
              <span className={currentSong ? 'text-[#39ff14]' : ''}>44 KHZ</span>
              <span className="text-[#39ff14] text-[9px] font-bold tracking-tighter">
                {isPlaying ? '▶ PLAYING' : '■ STOPPED'}
              </span>
            </div>
          </div>

          {/* Equalizer Visualizer Screen */}
          <div className="h-[30px] border border-[#2d2e34] bg-black rounded relative overflow-hidden">
            <canvas ref={canvasRef} width={220} height={30} className="w-full h-full block" />
          </div>
        </div>

        {/* Right Side: Track Position sliders, Balance, Volume */}
        <div className="col-span-4 flex flex-col justify-between items-center bg-[#171a22] border border-[#2d2e34] p-1.5 rounded gap-1">
          {/* Album Cover Art Thumbnail */}
          <div className="w-[48px] h-[48px] bg-black border border-gray-700 flex items-center justify-center overflow-hidden">
            {currentSong ? (
              <img src={currentSong.coverUrl} alt="Cover" className="w-full h-full object-cover" />
            ) : (
              <span className="text-[16px]">💿</span>
            )}
          </div>

          {/* Volume Control */}
          <div className="w-full flex items-center gap-1">
            <Volume2 size={11} className="text-gray-400" />
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={handleVolumeChange}
              className="w-full h-1 bg-black rounded outline-none appearance-none cursor-pointer accent-[#39ff14]"
              style={{
                background: `linear-gradient(to right, #39ff14 ${volume * 100}%, #333 ${volume * 100}%)`
              }}
            />
          </div>
        </div>
      </div>

      {/* Seek Track Position Slider */}
      <div className="flex items-center gap-1.5 px-1 bg-black py-0.5 rounded border border-[#2d2e34]">
        <span className="text-[8px] text-gray-500 font-bold">POS</span>
        <input
          type="range"
          min="0"
          max={duration || 100}
          value={currentTime}
          onChange={handleSeekChange}
          className="flex-1 h-[6px] bg-gray-800 rounded appearance-none cursor-pointer outline-none accent-[#39ff14]"
          style={{
            background: `linear-gradient(to right, #39ff14 ${(currentTime / (duration || 1)) * 100}%, #333 ${(currentTime / (duration || 1)) * 100}%)`
          }}
        />
      </div>

      {/* Button Controls Row */}
      <div className="flex justify-between items-center px-1 bg-[#141518] py-1 border border-[#30323a] rounded">
        <div className="flex items-center gap-1.5">
          {/* Prev */}
          <button
            onClick={() => { playClick(); onPrev(); }}
            className="p-1 rounded bg-[#2a2b34] hover:bg-[#3d3f4b] border border-black active:bg-black"
            title="Previous"
          >
            <SkipBack size={10} className="fill-current text-white" />
          </button>
          
          {/* Play/Pause */}
          <button
            onClick={() => { playClick(); onPlayPause(); }}
            className={`p-1.5 rounded border border-black ${isPlaying ? 'bg-[#39ff14] text-black hover:bg-[#2bff00]' : 'bg-[#2a2b34] text-white hover:bg-[#3d3f4b]'}`}
            title={isPlaying ? "Pause" : "Play"}
          >
            {isPlaying ? <Pause size={12} className="fill-current" /> : <Play size={12} className="fill-current" />}
          </button>

          {/* Stop */}
          <button
            onClick={() => { playClick(); onStop(); }}
            className="p-1 rounded bg-[#2a2b34] hover:bg-[#3d3f4b] border border-black active:bg-black"
            title="Stop"
          >
            <Square size={10} className="fill-current text-white" />
          </button>

          {/* Next */}
          <button
            onClick={() => { playClick(); onNext(); }}
            className="p-1 rounded bg-[#2a2b34] hover:bg-[#3d3f4b] border border-black active:bg-black"
            title="Next"
          >
            <SkipForward size={10} className="fill-current text-white" />
          </button>
        </div>

        {/* Shuffle & Repeat Toggles */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => { playClick(); onToggleShuffle(); }}
            className={`px-1.5 py-0.5 rounded border text-[8px] font-bold ${isShuffle ? 'bg-[#39ff14] text-black border-[#39ff14] shadow-glow-green' : 'bg-[#2a2b34] text-gray-400 border-black'}`}
            title="Shuffle"
          >
            <Shuffle size={8} className="inline mr-0.5" /> SHUF
          </button>

          <button
            onClick={() => { playClick(); onToggleRepeat(); }}
            className={`px-1.5 py-0.5 rounded border text-[8px] font-bold ${isRepeat ? 'bg-[#39ff14] text-black border-[#39ff14] shadow-glow-green' : 'bg-[#2a2b34] text-gray-400 border-black'}`}
            title="Repeat"
          >
            <Repeat size={8} className="inline mr-0.5" /> REP
          </button>
        </div>
      </div>
    </div>
  );
};
