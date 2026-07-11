import React, { useState, useEffect } from 'react';
import { playClick } from '../utils/soundSynth';

// Fake Rotating Ads Data
const MOCK_ADS = [
  {
    title: "⚡ CRAZY FROG RINGTONE!",
    desc: "Text FROG to 99099 now! Only $4.99/mo! Standard SMS rates apply.",
    bg: "bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500",
    badge: "SMS SERVICE"
  },
  {
    title: "🔥 LIMEWIRE FREE DOWNLOAD",
    desc: "Download MP3s, videos, and games instantly! (Warning: 99% chance of trojan horse viruses).",
    bg: "bg-gradient-to-r from-green-600 to-emerald-800",
    badge: "P2P SOFTWARE"
  },
  {
    title: "🎧 NEW IPOD NANO (Sleek Silver)",
    desc: "1,000 songs. 4GB capacity. Fits inside your coin pocket. Get yours today!",
    bg: "bg-gradient-to-r from-gray-700 via-gray-900 to-black",
    badge: "APPLE AQUA"
  },
  {
    title: "💬 MSN MESSENGER 7.5",
    desc: "Say it with winks, nudges, and emoticons. Download the new client!",
    bg: "bg-gradient-to-r from-sky-400 to-blue-600",
    badge: "MESSENGER"
  }
];

export const RetroModules: React.FC = () => {
  // Visitor Counter
  const [visitorCount, setVisitorCount] = useState(148729);
  
  // Rotating Ad Index
  const [adIndex, setAdIndex] = useState(0);

  // Poll state
  const [voted, setVoted] = useState(false);
  const [pollVotes, setPollVotes] = useState({ ipod: 1542, zune: 211, walkman: 452, CD: 198 });

  // Guestbook Shoutbox state
  const [shouts, setShouts] = useState<Array<{ name: string; msg: string; time: string }>>([
    { name: 'Sk8rBoy_90', msg: 'first!! cool site bro', time: '10:14 AM' },
    { name: 'Neo_Matrix_06', msg: 'Does anyone have the link for the new MCR album?', time: '09:41 AM' },
    { name: 'xX_PinkPrincess_Xx', msg: 'OMG this looks just like Winamp! I love it ❤️', time: '08:12 AM' }
  ]);
  const [guestName, setGuestName] = useState('');
  const [guestMsg, setGuestMsg] = useState('');

  // Auto increment visitor counter & rotate ads
  useEffect(() => {
    const counterTimer = setInterval(() => {
      setVisitorCount(prev => prev + 1);
    }, 12000);

    const adTimer = setInterval(() => {
      setAdIndex(prev => (prev + 1) % MOCK_ADS.length);
    }, 7000);

    // Load Guestbook from localStorage
    const saved = localStorage.getItem('spotify2006_shouts');
    if (saved) {
      try {
        setShouts(JSON.parse(saved));
      } catch (e) {}
    }

    return () => {
      clearInterval(counterTimer);
      clearInterval(adTimer);
    };
  }, []);

  const handleVote = (player: 'ipod' | 'zune' | 'walkman' | 'CD') => {
    playClick();
    setPollVotes(prev => ({ ...prev, [player]: prev[player] + 1 }));
    setVoted(true);
  };

  const handleShoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim() || !guestMsg.trim()) return;
    playClick();

    const newShout = {
      name: guestName.trim(),
      msg: guestMsg.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const updated = [newShout, ...shouts].slice(0, 20); // Keep max 20 shouts
    setShouts(updated);
    localStorage.setItem('spotify2006_shouts', JSON.stringify(updated));
    setGuestMsg('');
  };

  return (
    <div className="flex flex-col gap-4 font-tahoma text-[11px] text-black">
      {/* 1. FAKE ROTATING AD PANEL */}
      <div className={`p-2.5 rounded text-white shadow-xp-outset flex flex-col justify-between h-[105px] relative overflow-hidden transition-all duration-500 ${MOCK_ADS[adIndex].bg}`}>
        {/* Reflection gloss overlay */}
        <div className="absolute top-0 left-0 w-full h-[50%] bg-white bg-opacity-25 pointer-events-none rounded-t" />
        
        <div className="flex justify-between items-start">
          <span className="font-bold text-[12px] tracking-tight text-yellow-300 drop-shadow">
            {MOCK_ADS[adIndex].title}
          </span>
          <span className="bg-black bg-opacity-40 text-[7px] font-bold px-1 py-[1px] border border-white border-opacity-20 rounded">
            {MOCK_ADS[adIndex].badge}
          </span>
        </div>
        <p className="text-[10px] text-gray-100 font-semibold leading-snug mt-1 flex-1">
          {MOCK_ADS[adIndex].desc}
        </p>
        <div className="text-right mt-1.5">
          <button
            onClick={() => playClick()}
            className="px-2 py-0.5 bg-yellow-400 hover:bg-yellow-300 text-black font-bold rounded shadow border border-yellow-500 text-[9px] active:translate-y-[1px] cursor-pointer"
          >
            CLICK HERE!
          </button>
        </div>
      </div>

      {/* 2. VISITOR COUNTER */}
      <div className="bg-[#1e1e24] p-2 border-2 border-xp-silverDark rounded flex flex-col items-center gap-1 shadow-inner">
        <span className="text-[8px] font-bold text-gray-400 tracking-widest font-mono uppercase">
          📟 Total Hits Counter
        </span>
        <div className="flex gap-[2px]">
          {visitorCount.toString().padStart(6, '0').split('').map((num, idx) => (
            <div
              key={idx}
              className="w-5 h-7 bg-black text-[#39ff14] border border-[#333] rounded flex items-center justify-center font-mono text-[16px] font-bold shadow-md"
              style={{ textShadow: '0 0 5px rgba(57, 255, 20, 0.8)' }}
            >
              {num}
            </div>
          ))}
        </div>
      </div>

      {/* 3. NEWS FEED ACCORDION */}
      <div className="xp-border-outset bg-[#d4d0c8] p-1.5 flex flex-col gap-1">
        <div className="bg-xp-blueDark text-white px-1.5 py-0.5 font-bold flex justify-between">
          <span>📰 Retro Billboard News</span>
          <span>v2006</span>
        </div>
        <div className="bg-white xp-border-inset p-1.5 h-[65px] overflow-y-auto text-[10px] text-gray-800 leading-tight">
          <ul className="list-disc pl-3 flex flex-col gap-1.5">
            <li><strong>Amy Winehouse</strong> releases critically acclaimed album <em>Back to Black</em>.</li>
            <li><strong>iTunes Store</strong> celebrates its 1 billionth song download milestone!</li>
            <li><strong>Justin Timberlake</strong> returns with massive hit <em>SexyBack</em>.</li>
            <li><strong>My Chemical Romance</strong> launches rock opera <em>The Black Parade</em>.</li>
          </ul>
        </div>
      </div>

      {/* 4. MUSIC POLL */}
      <div className="xp-border-outset bg-[#d4d0c8] p-1.5 flex flex-col gap-1">
        <div className="bg-[#3c812d] text-white px-1.5 py-0.5 font-bold">
          📊 Today's Hot Poll
        </div>
        <div className="bg-white xp-border-inset p-2">
          <p className="font-bold mb-1.5 text-[10px]">What is your primary music device?</p>
          
          {!voted ? (
            <div className="flex flex-col gap-1 pl-1">
              <label className="flex items-center gap-1.5 cursor-pointer hover:text-blue-700">
                <input type="radio" name="poll" onClick={() => handleVote('ipod')} />
                <span>Apple iPod Classic</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer hover:text-blue-700">
                <input type="radio" name="poll" onClick={() => handleVote('zune')} />
                <span>Microsoft Zune</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer hover:text-blue-700">
                <input type="radio" name="poll" onClick={() => handleVote('walkman')} />
                <span>Sony MP3 Walkman</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer hover:text-blue-700">
                <input type="radio" name="poll" onClick={() => handleVote('CD')} />
                <span>MP3 CD Disc Player</span>
              </label>
            </div>
          ) : (
            <div className="flex flex-col gap-1.5 mt-1 text-[10px]">
              {/* iPod */}
              <div>
                <div className="flex justify-between font-semibold">
                  <span>Apple iPod</span>
                  <span>{pollVotes.ipod} votes (64%)</span>
                </div>
                <div className="w-full h-2 bg-gray-200 border border-gray-400 rounded-sm overflow-hidden">
                  <div className="h-full bg-blue-600" style={{ width: '64%' }}></div>
                </div>
              </div>
              
              {/* Zune */}
              <div>
                <div className="flex justify-between font-semibold">
                  <span>Microsoft Zune</span>
                  <span>{pollVotes.zune} votes (9%)</span>
                </div>
                <div className="w-full h-2 bg-gray-200 border border-gray-400 rounded-sm overflow-hidden">
                  <div className="h-full bg-orange-500" style={{ width: '9%' }}></div>
                </div>
              </div>

              {/* Walkman */}
              <div>
                <div className="flex justify-between font-semibold">
                  <span>Sony Walkman</span>
                  <span>{pollVotes.walkman} votes (19%)</span>
                </div>
                <div className="w-full h-2 bg-gray-200 border border-gray-400 rounded-sm overflow-hidden">
                  <div className="h-full bg-purple-500" style={{ width: '19%' }}></div>
                </div>
              </div>

              {/* CD Disc */}
              <div>
                <div className="flex justify-between font-semibold">
                  <span>MP3 CD Disc</span>
                  <span>{pollVotes.CD} votes (8%)</span>
                </div>
                <div className="w-full h-2 bg-gray-200 border border-gray-400 rounded-sm overflow-hidden">
                  <div className="h-full bg-[#3c812d]" style={{ width: '8%' }}></div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 5. GUESTBOOK / SHOUTBOX */}
      <div className="xp-border-outset bg-[#d4d0c8] p-1.5 flex flex-col gap-1">
        <div className="bg-[#7b7b99] text-white px-1.5 py-0.5 font-bold flex justify-between">
          <span>📣 Shoutbox Guestbook</span>
          <span className="text-[8px] animate-pulse">LIVE FEED</span>
        </div>
        <div className="bg-white xp-border-inset p-1.5">
          {/* Scrollable Shout feed */}
          <div className="h-[90px] overflow-y-auto border border-[#ccc] p-1 rounded bg-[#fafafa] flex flex-col gap-1.5 mb-1.5 font-sans">
            {shouts.map((shout, i) => (
              <div key={i} className="border-b border-gray-100 pb-1 text-[9px] leading-tight">
                <div className="flex justify-between">
                  <strong className="text-blue-900">{shout.name}</strong>
                  <span className="text-gray-400 text-[7px]">{shout.time}</span>
                </div>
                <p className="text-gray-700 mt-[1px]">{shout.msg}</p>
              </div>
            ))}
          </div>

          {/* Shout Entry Form */}
          <form onSubmit={handleShoutSubmit} className="flex flex-col gap-1">
            <div className="grid grid-cols-2 gap-1">
              <input
                type="text"
                placeholder="Name"
                value={guestName}
                onChange={e => setGuestName(e.target.value)}
                className="px-1 py-[2px] border border-[#ccc] rounded outline-none text-[9px] xp-border-inset bg-white"
                maxLength={15}
                required
              />
              <button
                type="submit"
                className="bg-[#d4d0c8] border border-[#808080] hover:bg-[#e4e0d8] text-[9px] font-bold rounded cursor-pointer active:translate-y-[1px]"
              >
                Shout!
              </button>
            </div>
            <input
              type="text"
              placeholder="Your message..."
              value={guestMsg}
              onChange={e => setGuestMsg(e.target.value)}
              className="w-full px-1 py-[2px] border border-[#ccc] rounded outline-none text-[9px] xp-border-inset bg-white"
              maxLength={60}
              required
            />
          </form>
        </div>
      </div>
    </div>
  );
};
