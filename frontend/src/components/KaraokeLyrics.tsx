import React, { useEffect, useRef, useState } from 'react';
import { Disc } from 'lucide-react';

interface Song {
  _id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  url: string;
  coverUrl: string;
}

interface KaraokeLyricsProps {
  currentSong: Song | null;
  currentTime: number;
  token: string;
}

interface LyricLine {
  time: number; // in seconds
  text: string;
}

// Timed Lyrics Database for the Dil Chahta Hai album
const LYRICS_DB: Record<string, LyricLine[]> = {
  // s1: Dil Chahta Hai Title Track
  "s1": [
    { time: 0, text: "[🎵 Instrumental Beats Intro]" },
    { time: 10, text: "Dil chahta hai..." },
    { time: 15, text: "Dil chahta hai..." },
    { time: 20, text: "Dil chahta hai, kabhi na beete chamkeele din" },
    { time: 27, text: "Dil chahta hai, hum na rahein kabhi yaaron ke bin" },
    { time: 34, text: "Din din bhar ho pyaari baatein" },
    { time: 38, text: "Jhoomein shaamein, gaayein raatein" },
    { time: 42, text: "Masti mein rahe dooba dooba hamesha jahaan" },
    { time: 49, text: "Dil chahta hai, kabhi na beete chamkeele din" },
    { time: 56, text: "Dil chahta hai, hum na rahein kabhi yaaron ke bin" },
    { time: 64, text: "Koi kahe, kehta rahe..." },
    { time: 68, text: "Hum ko toh hai milkar rehna" },
    { time: 72, text: "Apni toh hai aisi hi raah, apna toh hai yahi sapna" },
    { time: 79, text: "Dil chahta hai, kabhi na beete chamkeele din" },
    { time: 86, text: "Dil chahta hai, hum na rahein kabhi yaaron ke bin" }
  ],
  // s2: Jaane Kyon
  "s2": [
    { time: 0, text: "[🎸 Acoustic Strumming Intro]" },
    { time: 10, text: "Jaane kyon log pyaar karte hain..." },
    { time: 15, text: "Jaane kyon log pyaar karte hain" },
    { time: 22, text: "Jaane kyon woh kisi pe marte hain" },
    { time: 29, text: "Jaane kyon, jaane kyon..." },
    { time: 36, text: "Pyaar mein toh mila hai sirph dhokha" },
    { time: 41, text: "Maine dil ko hazar baar roka" },
    { time: 45, text: "Jaane kyon log pyaar karte hain" },
    { time: 51, text: "Jaane kyon woh kisi pe marte hain" },
    { time: 58, text: "Pyaar toh hai ek meetha sa nagma" },
    { time: 63, text: "Jisne sun liya woh kho gaya" },
    { time: 67, text: "Jaane kyon log pyaar karte hain" }
  ],
  // s3: Woh Ladki Hai Kahan
  "s3": [
    { time: 0, text: "[🎻 Irish Whistle Beat Intro]" },
    { time: 12, text: "Jiski dhadaqan mein hai meri dhadaqan" },
    { time: 17, text: "Jiski har saans mein hai mera jeevan" },
    { time: 22, text: "Woh ladki hai kahan..." },
    { time: 27, text: "Woh ladki hai kahan" },
    { time: 32, text: "Jise dhoondhta hoon main har su" },
    { time: 37, text: "Jiski chahat mein bahaata hoon main aanso" },
    { time: 42, text: "Woh ladki hai kahan..." },
    { time: 47, text: "Woh ladki hai kahan" },
    { time: 53, text: "Rang hai, khushboo hai, phoolon jaisi hai" },
    { time: 58, text: "Kya kahoon, kaise kahoon, woh kaisi hai" },
    { time: 63, text: "Woh ladki hai kahan..." }
  ],
  // s4: Kaisi Hai Yeh Rut
  "s4": [
    { time: 0, text: "[🎹 Saxophone Melody Intro]" },
    { time: 10, text: "Kaisi hai yeh rut..." },
    { time: 15, text: "Kaisi hai yeh rut ke jis mein" },
    { time: 21, text: "Phool ban kar dil khile hain" },
    { time: 28, text: "Mil rahe hain do dilon ke saaye" },
    { time: 34, text: "Jaise do darya mile hain" },
    { time: 41, text: "Kaisi hai yeh rut..." },
    { time: 46, text: "Badli badli si hai hawaaon ki chaal" },
    { time: 52, text: "Gulshan mein ho raha hai kamaal" },
    { time: 58, text: "Kaisi hai yeh rut ke jis mein..." }
  ],
  // s5: Koi Kahe Kehta Rahe
  "s5": [
    { time: 0, text: "[⚡ Fast Dance Synth Beats]" },
    { time: 15, text: "Koi kahe kehta rahe kitna bhi humko deewana" },
    { time: 21, text: "Koi kahe kehta rahe kitna bhi humko deewana" },
    { time: 27, text: "Hum logon ki thokar mein hai yeh saara zamana" },
    { time: 33, text: "Ruhaani hai humara pyar, hum hain dil-phenk yaar" },
    { time: 39, text: "Hum karenge jo dil kahega, hum hain bebaak yaar" },
    { time: 45, text: "Koi kahe kehta rahe kitna bhi humko deewana" },
    { time: 52, text: "Hum logon ki thokar mein hai yeh saara zamana" },
    { time: 59, text: "Aise jiyo ki sab dekhein, aise gaao ki sab nachein" },
    { time: 65, text: "Hum hain bebaak yaar!" }
  ],
  // s6: Akash's Love Theme
  "s6": [
    { time: 0, text: "[🎵 Beautiful Solo Flute Melody]" },
    { time: 15, text: "[Flute pitch rises with soft acoustic guitar chords]" },
    { time: 30, text: "[Mellow violin strings join in background support]" },
    { time: 45, text: "[Chords resolve softly, flute continues in D major]" },
    { time: 60, text: "[Tempo slows down, acoustic fade out]" }
  ],
  // s7: Tanhayee
  "s7": [
    { time: 0, text: "[🎸 Deep Melodramatic Guitar Chords]" },
    { time: 10, text: "Tanhayee, tanhayee..." },
    { time: 18, text: "Tanhayee, dil ke raste mein kaisi tanhayee hai" },
    { time: 27, text: "Apnon ke darmiyan bhi kaisi ruswayee hai" },
    { time: 36, text: "Zakhm gehre hain par kisi ko na dikhayein" },
    { time: 45, text: "Apni hi aag mein khud hi jalte jaayein" },
    { time: 53, text: "Tanhayee, tanhayee..." },
    { time: 61, text: "Poochhti hai mujhse meri hi khamoshi" },
    { time: 67, text: "Kahan gayi woh haseen dosti..." }
  ],
  // s8: Dil Chahta Hai (Reprise)
  "s8": [
    { time: 0, text: "[🎸 Reprise Acoustic Intro]" },
    { time: 12, text: "Dil chahta hai..." },
    { time: 16, text: "Dil chahta hai, kabhi na beete chamkeele din" },
    { time: 23, text: "Dil chahta hai, hum na rahein kabhi yaaron ke bin" },
    { time: 30, text: "Yeh dosti hum nahi todenge..." },
    { time: 36, text: "Chhodenge dum magar tera saath na chhodenge" },
    { time: 43, text: "Dil chahta hai, kabhi na beete chamkeele din" }
  ]
};

// Helper to match seeded tracks by ID or title (case-insensitive substring)
const getSeededLyrics = (song: Song): LyricLine[] | null => {
  if (!song) return null;
  if (LYRICS_DB[song._id]) return LYRICS_DB[song._id];
  
  const lowerTitle = song.title.toLowerCase();
  const seedTitles: Record<string, string> = {
    "s1": "dil chahta hai",
    "s2": "jaane kyon",
    "s3": "woh ladki hai kahan",
    "s4": "kaisi hai yeh rut",
    "s5": "koi kahe kehta rahe",
    "s6": "akash's love theme",
    "s7": "tanhayee",
    "s8": "reprise"
  };

  for (const [key, lines] of Object.entries(LYRICS_DB)) {
    const seedTitle = seedTitles[key];
    if (seedTitle && (lowerTitle.includes(seedTitle) || seedTitle.includes(lowerTitle))) {
      return lines;
    }
  }
  return null;
};

// Procedural lyric generator for custom online songs
const generateProceduralLyrics = (song: Song): LyricLine[] => {
  const duration = song.duration || 180; // fallback to 3 mins
  const title = song.title;
  const artist = song.artist;
  
  return [
    { time: 0, text: `[🎵 Instrumental Beats Intro - Playing ${title}]` },
    { time: Math.max(2, Math.floor(duration * 0.05)), text: `[Intro: ${artist} sets up the melody]` },
    { time: Math.floor(duration * 0.12), text: `Verse 1: (Instruments hum softly in background)` },
    { time: Math.floor(duration * 0.22), text: `(Catch the beat... singing along to the rhythm of ${title})` },
    { time: Math.floor(duration * 0.35), text: `(Vocal layers rise, drum syncopation starts)` },
    { time: Math.floor(duration * 0.45), text: `Chorus: [Hook section begins]` },
    { time: Math.floor(duration * 0.55), text: `🎵 ${title.toUpperCase()} - ${artist.toUpperCase()} 🎵` },
    { time: Math.floor(duration * 0.65), text: `[Guitar & Synth Solo Interlude - Feel the chords]` },
    { time: Math.floor(duration * 0.75), text: `Verse 2: (Soft vocal hums, tempo locks back in)` },
    { time: Math.floor(duration * 0.85), text: `Chorus: (Double harmony chorus peak)` },
    { time: Math.floor(duration * 0.92), text: `Outro: (Instruments slow down, fadeout begins)` },
    { time: Math.floor(duration * 0.97), text: `[🎵 Thank you for listening to ${title} on Spotify 2006!]` }
  ];
};

export const KaraokeLyrics: React.FC<KaraokeLyricsProps> = ({ currentSong, currentTime, token }) => {
  const [lyrics, setLyrics] = useState<LyricLine[]>([]);
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const activeLineRef = useRef<HTMLDivElement>(null);

  // Load lyrics when song changes
  useEffect(() => {
    if (!currentSong) {
      setLyrics([]);
      setActiveIndex(-1);
      return;
    }

    const matched = getSeededLyrics(currentSong);
    if (matched) {
      setLyrics(matched);
      setActiveIndex(-1);
      return;
    }

    let active = true;
    const fetchLyrics = async () => {
      try {
        const url = `http://localhost:5000/api/lyrics?title=${encodeURIComponent(currentSong.title)}&artist=${encodeURIComponent(currentSong.artist)}&duration=${currentSong.duration || 180}`;
        const res = await fetch(url, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        
        if (active) {
          if (Array.isArray(data) && data.length > 0) {
            setLyrics(data);
          } else {
            // Fallback to procedural timed lyrics
            setLyrics(generateProceduralLyrics(currentSong));
          }
          setActiveIndex(-1);
        }
      } catch (err) {
        console.warn("Failed fetching lyrics from server:", err);
        if (active) {
          setLyrics(generateProceduralLyrics(currentSong));
          setActiveIndex(-1);
        }
      }
    };

    fetchLyrics();

    return () => {
      active = false;
    };
  }, [currentSong, token]);

  // Update active index based on current time
  useEffect(() => {
    if (lyrics.length === 0) return;

    let targetIdx = -1;
    for (let i = 0; i < lyrics.length; i++) {
      if (currentTime >= lyrics[i].time) {
        targetIdx = i;
      } else {
        break;
      }
    }

    if (targetIdx !== activeIndex) {
      setActiveIndex(targetIdx);
    }
  }, [currentTime, lyrics, activeIndex]);

  // Auto-scroll active line to center
  useEffect(() => {
    if (activeLineRef.current) {
      activeLineRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      });
    }
  }, [activeIndex]);

  if (!currentSong) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-black text-gray-500 font-tahoma text-[11px] p-6 select-none">
        <Disc size={40} className="text-gray-700 animate-spin mb-3" style={{ animationDuration: '6s' }} />
        <span className="font-bold text-[12px] text-gray-400">MiniLyrics Player Standby</span>
        <span className="text-[10px] mt-1 text-center max-w-[200px]">
          No track active. Please select and play a song from the Library to view lyrics.
        </span>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col bg-[#0f1115] border-2 border-xp-silverDark text-white p-3 font-tahoma text-[11px] min-h-0 select-none">
      
      {/* MiniLyrics header display */}
      <div className="flex justify-between items-center border-b border-[#2d2e35] pb-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="text-[14px]">🎤</span>
          <div>
            <h3 className="font-bold text-[11.5px] text-yellow-400">MiniLyrics Live Sync</h3>
            <p className="text-[9px] text-gray-500 truncate max-w-[220px]">
              Now Playing: {currentSong.title} - {currentSong.artist}
            </p>
          </div>
        </div>
        <span className="text-[8px] bg-red-800 text-white font-bold px-1 rounded animate-pulse">LRC SYNC</span>
      </div>

      {/* Main Lyrics viewport container */}
      <div 
        ref={containerRef}
        className="flex-1 overflow-y-auto bg-black border border-[#2d2e35] rounded-sm p-4 flex flex-col gap-5 min-h-0 relative select-text"
        style={{
          backgroundImage: 'radial-gradient(circle at center, #1b2030 0%, #000000 100%)'
        }}
      >
        {/* Top/bottom paddings for scroll margins */}
        <div className="h-10 shrink-0" />
        
        {lyrics.map((line, idx) => {
          const isActive = idx === activeIndex;
          return (
            <div
              key={idx}
              ref={isActive ? activeLineRef : null}
              className={`text-center transition-all duration-300 py-1 rounded text-[12.5px] leading-relaxed cursor-default ${
                isActive 
                  ? 'text-yellow-300 font-bold scale-105 drop-shadow-[0_0_10px_rgba(253,224,71,0.9)]'
                  : idx < activeIndex
                  ? 'text-gray-600 line-through opacity-40 text-[11.5px]' // read/passed lyrics
                  : 'text-gray-400 opacity-80' // coming up lyrics
              }`}
            >
              {line.text}
            </div>
          );
        })}

        {lyrics.length === 0 && (
          <div className="text-center text-gray-500 italic py-12">
            No lyrics found for this track.
          </div>
        )}

        <div className="h-10 shrink-0" />
      </div>
    </div>
  );
};
