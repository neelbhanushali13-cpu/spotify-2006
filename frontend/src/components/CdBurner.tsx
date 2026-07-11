import React, { useState, useEffect } from 'react';
import { Disc, Trash2, Plus, CheckCircle2 } from 'lucide-react';
import { playClick, playTrayClose, playTrayOpen, playSuccessDing } from '../utils/soundSynth';
import confetti from 'canvas-confetti';

interface Song {
  _id: string;
  title: string;
  artist: string;
  album: string;
  duration: number; // in seconds
  url: string;
  coverUrl: string;
}

interface CdBurnerProps {
  songs: Song[];
}

type BurnState = 'idle' | 'tray-closing' | 'preparing' | 'writing' | 'finalizing' | 'success';

export const CdBurner: React.FC<CdBurnerProps> = ({ songs }) => {
  const [burnList, setBurnList] = useState<Song[]>([]);
  const [burnSpeed, setBurnSpeed] = useState<number>(52);
  const [burnState, setBurnState] = useState<BurnState>('idle');
  const [writingTrackIndex, setWritingTrackIndex] = useState<number>(0);
  const [trackProgress, setTrackProgress] = useState<number>(0);
  const [globalProgress, setGlobalProgress] = useState<number>(0);
  const [burnLog, setBurnLog] = useState<string[]>([]);

  // CD limits: 80 Minutes of audio
  const DISC_LIMIT_SECONDS = 80 * 60; 

  const totalSeconds = burnList.reduce((acc, song) => acc + song.duration, 0);
  const totalMinutes = Math.floor(totalSeconds / 60);
  const totalRemainingSeconds = Math.floor(totalSeconds % 60);
  const capacityPercent = Math.min(100, (totalSeconds / DISC_LIMIT_SECONDS) * 100);
  const isOverflow = totalSeconds > DISC_LIMIT_SECONDS;

  // Add song to burn list
  const handleAdd = (song: Song) => {
    if (burnState !== 'idle') return;
    playClick();
    if (burnList.some(s => s._id === song._id)) return;
    setBurnList(prev => [...prev, song]);
    setBurnLog(prev => [...prev, `Added: "${song.title}" to compile list.`]);
  };

  // Remove song from burn list
  const handleRemove = (songId: string) => {
    if (burnState !== 'idle') return;
    playClick();
    setBurnList(prev => prev.filter(s => s._id !== songId));
  };

  // Clear burn list
  const handleClear = () => {
    if (burnState !== 'idle') return;
    playClick();
    setBurnList([]);
    setBurnLog([]);
  };

  // CD Burn execution state loop
  useEffect(() => {
    if (burnState === 'idle' || burnState === 'success') return;

    let timer: any;

    if (burnState === 'tray-closing') {
      timer = setTimeout(() => {
        setBurnState('preparing');
        setBurnLog(prev => [...prev, 'System: CD Tray Closed. Initializing disc write stream...']);
      }, 1500);
    } 
    else if (burnState === 'preparing') {
      setBurnLog(prev => [...prev, `System: Calibrating laser at ${burnSpeed}x write speed. Allocating buffers...`]);
      timer = setTimeout(() => {
        setBurnState('writing');
        setWritingTrackIndex(0);
        setTrackProgress(0);
        setGlobalProgress(0);
        setBurnLog(prev => [...prev, `Burning: Starting Track 1: "${burnList[0].title}"`]);
      }, 1800);
    } 
    else if (burnState === 'writing') {
      // Speed multiplier for ticks
      // 52x: super fast. 2x: very slow and nostalgic
      const increment = burnSpeed >= 52 ? 25 : burnSpeed >= 16 ? 10 : burnSpeed >= 4 ? 4 : 1;
      const intervalDelay = burnSpeed >= 52 ? 60 : burnSpeed >= 16 ? 100 : 150;

      timer = setInterval(() => {
        setTrackProgress(prev => {
          const next = prev + increment;
          if (next >= 100) {
            // Track write complete
            clearInterval(timer);
            setTrackProgress(100);
            
            const nextTrackIndex = writingTrackIndex + 1;
            setBurnLog(prevLogs => [...prevLogs, `Finished writing Track ${writingTrackIndex + 1}. (100% verified)`]);

            if (nextTrackIndex < burnList.length) {
              setTimeout(() => {
                setWritingTrackIndex(nextTrackIndex);
                setTrackProgress(0);
                setBurnLog(prevLogs => [...prevLogs, `Burning: Starting Track ${nextTrackIndex + 1}: "${burnList[nextTrackIndex].title}"`]);
              }, 400);
            } else {
              // All tracks written
              setTimeout(() => {
                setBurnState('finalizing');
                setTrackProgress(0);
                setBurnLog(prevLogs => [...prevLogs, 'System: Writing lead-out session tags. Finalizing track indexes...']);
              }, 600);
            }
            return 100;
          }
          
          // Calculate global progress
          const individualContribution = 100 / burnList.length;
          const finishedContribution = writingTrackIndex * individualContribution;
          const currentContribution = (next / 100) * individualContribution;
          setGlobalProgress(Math.round(finishedContribution + currentContribution));
          
          return next;
        });
      }, intervalDelay);
    } 
    else if (burnState === 'finalizing') {
      timer = setTimeout(() => {
        setBurnState('success');
        setGlobalProgress(100);
        setBurnLog(prev => [...prev, 'SUCCESS: Burn process completed! CD ejecting. Enjoy your custom mix CD!']);
        
        // Success audio + CD ejection whirr sound
        playSuccessDing();
        playTrayOpen();
        
        // Throw confetti for hackathon marks!
        confetti({
          particleCount: 150,
          spread: 70,
          origin: { y: 0.6 }
        });
      }, 2500);
    }

    return () => {
      if (timer) {
        if (burnState === 'writing') clearInterval(timer);
        else clearTimeout(timer);
      }
    };
  }, [burnState, writingTrackIndex, burnSpeed, burnList]);

  // Start the burn process
  const startBurn = () => {
    if (burnList.length === 0 || isOverflow) return;
    playClick();
    setBurnState('tray-closing');
    setBurnLog(['System: Requesting disc burner block. Tray closing...']);
    
    // Play CD tray close mechanical sound!
    playTrayClose();
  };

  return (
    <div className="w-full h-full flex flex-col bg-xp-panel font-tahoma text-[11px] p-2 text-black select-none">
      
      {/* Header Wizard Panel */}
      <div className="bg-[#eff4fc] border border-[#abc7ec] p-2 rounded mb-2.5 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <span className="text-[20px]">💿</span>
          <div>
            <h2 className="font-bold text-[12px] text-blue-900">Nero Burning ROM 2006</h2>
            <p className="text-[9.5px] text-gray-500">
              Compile tracks, check disk limits, select write speed, and burn custom Audio CDs.
            </p>
          </div>
        </div>

        {/* Speed Selector */}
        {burnState === 'idle' && (
          <div className="flex items-center gap-1">
            <span className="font-bold text-gray-600 text-[9px] uppercase">Speed:</span>
            <select
              value={burnSpeed}
              onChange={e => { playClick(); setBurnSpeed(parseInt(e.target.value)); }}
              className="bg-white border border-gray-400 text-[9.5px] font-bold rounded p-[1px] text-gray-800 cursor-pointer"
            >
              <option value="52">52x (Max Speed)</option>
              <option value="32">32x</option>
              <option value="16">16x</option>
              <option value="4">4x</option>
              <option value="2">2x (Nostalgic Slow)</option>
            </select>
          </div>
        )}
      </div>

      {/* Capacity Bar Gauge */}
      <div className="bg-[#e4e0d8] border border-gray-400 p-2 rounded mb-3 flex flex-col gap-1 shadow-inner">
        <div className="flex justify-between font-bold text-[9.5px] text-gray-600">
          <span>Disc Capacity (Audio Length)</span>
          <span className={isOverflow ? 'text-red-600 animate-pulse' : 'text-green-700'}>
            {totalMinutes} min {totalRemainingSeconds} sec / 80 min max
          </span>
        </div>
        <div className="w-full h-4 border border-gray-400 bg-white rounded-sm p-[1.5px] relative overflow-hidden">
          <div
            className={`h-full transition-all duration-300 rounded-sm ${
              isOverflow 
                ? 'bg-gradient-to-r from-red-500 to-red-700' 
                : 'bg-gradient-to-r from-blue-400 to-blue-600'
            }`}
            style={{ width: `${capacityPercent}%` }}
          />
          {/* Odometer ticks */}
          <div className="absolute inset-0 flex justify-between px-2 text-[8px] text-gray-500 font-bold items-center pointer-events-none">
            <span>0m</span>
            <span>20m</span>
            <span>40m</span>
            <span>60m</span>
            <span>80m (Limit)</span>
          </div>
        </div>
      </div>

      {/* Twin columns layout */}
      <div className="flex-1 grid grid-cols-12 gap-3 min-h-0">
        
        {/* Left Side: Library catalog selection */}
        <div className="col-span-6 flex flex-col bg-white border border-gray-300 rounded p-1.5 min-h-0">
          <span className="font-bold text-blue-900 border-b border-gray-100 pb-1 mb-1.5 block">
            🎵 Available Library Songs
          </span>
          
          <div className="flex-1 overflow-y-auto flex flex-col gap-1 pr-1">
            {songs.map(song => {
              const inList = burnList.some(s => s._id === song._id);
              return (
                <div
                  key={song._id}
                  onClick={() => !inList && handleAdd(song)}
                  className={`flex justify-between items-center p-1.5 rounded border border-transparent ${
                    inList 
                      ? 'bg-gray-50 opacity-40 cursor-default' 
                      : 'hover:bg-blue-50 hover:border-blue-100 cursor-pointer'
                  }`}
                >
                  <div className="min-w-0 leading-tight">
                    <span className="font-bold block truncate text-gray-800">{song.title}</span>
                    <span className="text-[9.5px] text-gray-500 truncate block">
                      {song.artist} • {Math.floor(song.duration / 60)}:{(song.duration % 60).toString().padStart(2, '0')}
                    </span>
                  </div>
                  {!inList && (
                    <button className="p-0.5 rounded-full bg-blue-100 text-blue-800 hover:bg-blue-200">
                      <Plus size={12} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Side: Disc Compiler list & Burning Logs */}
        <div className="col-span-6 flex flex-col min-h-0">
          {burnState === 'idle' || burnState === 'success' ? (
            // Compilation panel
            <div className="flex-1 flex flex-col bg-white border border-gray-300 rounded p-1.5 min-h-0">
              <div className="flex justify-between items-center border-b border-gray-100 pb-1 mb-1.5">
                <span className="font-bold text-gray-700">💿 Compilation Disc List</span>
                {burnList.length > 0 && (
                  <button
                    onClick={handleClear}
                    className="text-[9px] font-bold text-red-600 hover:underline flex items-center gap-0.5 cursor-pointer"
                  >
                    <Trash2 size={10} />
                    <span>Clear All</span>
                  </button>
                )}
              </div>

              {/* Added Tracks List */}
              <div className="flex-1 overflow-y-auto flex flex-col gap-1 pr-1 mb-2">
                {burnList.length === 0 ? (
                  <div className="text-gray-400 italic text-center py-10 flex flex-col items-center gap-1">
                    <span>Disc is empty.</span>
                    <span>Click songs on the left to add.</span>
                  </div>
                ) : (
                  burnList.map((song, index) => (
                    <div
                      key={song._id}
                      className="flex justify-between items-center p-1.5 bg-gray-50 border border-gray-200 rounded text-[10px]"
                    >
                      <span className="truncate max-w-[130px] font-semibold text-gray-700">
                        {index + 1}. {song.title}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-[9.5px] text-gray-400">
                          {Math.floor(song.duration / 60)}:{(song.duration % 60).toString().padStart(2, '0')}
                        </span>
                        {burnState === 'idle' && (
                          <button
                            onClick={() => handleRemove(song._id)}
                            className="text-red-500 hover:text-red-700"
                          >
                            <Trash2 size={11} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Start Burn Button */}
              {burnState === 'idle' ? (
                <button
                  disabled={burnList.length === 0 || isOverflow}
                  onClick={startBurn}
                  className={`w-full py-2 font-bold rounded border shadow flex items-center justify-center gap-1.5 cursor-pointer ${
                    burnList.length === 0 || isOverflow
                      ? 'bg-gray-100 border-gray-300 text-gray-400 cursor-not-allowed shadow-none'
                      : 'xp-btn-blue'
                  }`}
                >
                  <Disc size={13} className="animate-pulse" />
                  <span>Start Burning Mix CD!</span>
                </button>
              ) : (
                // Success banner
                <div className="bg-green-50 border border-green-200 p-2 rounded flex flex-col items-center text-center gap-1.5">
                  <div className="flex items-center gap-1 text-green-700 font-bold text-[12px]">
                    <CheckCircle2 size={14} />
                    <span>CD Burn Completed successfully!</span>
                  </div>
                  <p className="text-[9.5px] text-gray-600">
                    A mechanical eject signal was sent. CD drawer is now open. Please label your disc.
                  </p>
                  <button
                    onClick={() => { playClick(); setBurnState('idle'); setBurnList([]); }}
                    className="mt-1 px-3 py-1 bg-white hover:bg-gray-50 border border-gray-400 rounded text-[9.5px] font-bold"
                  >
                    Compile Another CD
                  </button>
                </div>
              )}
            </div>
          ) : (
            // Burning in progress diagnostics panel
            <div className="flex-1 flex flex-col bg-[#1e1e24] border-2 border-xp-silverDark rounded p-2.5 text-white font-mono min-h-0 shadow-inner">
              <span className="text-[9px] font-bold text-yellow-400 tracking-widest block mb-2 uppercase border-b border-[#333] pb-1">
                🔥 CD Burner Engine Active
              </span>

              {/* Track Write Detail */}
              {burnState === 'writing' && (
                <div className="bg-[#2d2e35] p-2 border border-[#444] rounded mb-3 flex flex-col gap-1.5 text-[10px]">
                  <div className="flex justify-between font-bold text-yellow-300">
                    <span className="truncate">Writing Track {writingTrackIndex + 1}/{burnList.length}</span>
                    <span>{trackProgress}%</span>
                  </div>
                  <div className="w-full h-2.5 bg-black rounded overflow-hidden">
                    <div className="h-full bg-yellow-400" style={{ width: `${trackProgress}%` }}></div>
                  </div>
                  <div className="text-[8.5px] text-gray-400 truncate">
                    Title: "{burnList[writingTrackIndex].title}" - {burnList[writingTrackIndex].artist}
                  </div>
                </div>
              )}

              {/* Global Progress */}
              <div className="bg-[#2d2e35] p-2 border border-[#444] rounded mb-3 flex flex-col gap-1.5 text-[10px]">
                <div className="flex justify-between font-bold text-green-400">
                  <span>Total Progress</span>
                  <span>{globalProgress}%</span>
                </div>
                <div className="w-full h-3 bg-black rounded overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-green-500 to-green-300 transition-all duration-100" style={{ width: `${globalProgress}%` }}></div>
                </div>
              </div>

              {/* Console log outputs */}
              <span className="font-bold text-[9px] text-gray-400 block mb-1">Diagnostic Log:</span>
              <div className="flex-1 bg-black rounded border border-[#333] p-1.5 overflow-y-auto text-[9px] text-[#39ff14] flex flex-col gap-0.5 font-mono select-text">
                {burnLog.map((log, idx) => (
                  <div key={idx} className="flex gap-1 items-start leading-snug">
                    <span className="text-gray-600">[{idx + 1}]</span>
                    <span className="break-all">{log}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
