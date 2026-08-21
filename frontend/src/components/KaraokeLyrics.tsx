import React, { useEffect, useRef, useState } from 'react';
import { Disc, Mic } from 'lucide-react';
import { apiFetch } from '../utils/apiClient';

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
        const path = `lyrics?title=${encodeURIComponent(currentSong.title)}&artist=${encodeURIComponent(currentSong.artist)}&duration=${currentSong.duration || 180}`;
        const data = await apiFetch(path);
        
        if (active) {
          if (data && Array.isArray(data.lyrics)) {
            setLyrics(data.lyrics);
          } else if (Array.isArray(data)) {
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
      <div className="w-full h-full flex flex-col items-center justify-center text-amber-200/60 p-8 text-center select-none glass-card rounded-3xl">
        <Disc size={48} className="text-amber-400/40 animate-spin mb-4" style={{ animationDuration: '8s' }} />
        <span className="font-bold text-base text-amber-100 mb-1">Synkra Karaoke Engine Standby</span>
        <span className="text-xs text-amber-200/70 max-w-xs leading-relaxed">
          Select and play a song from the 3D Deck or Catalog to activate synchronized live lyrics.
        </span>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col glass-card rounded-3xl p-6 text-white min-h-0 select-none border border-amber-500/20 shadow-2xl">
      
      {/* Synkra Karaoke Header */}
      <div className="flex justify-between items-center border-b border-white/10 pb-4 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-300">
            <Mic size={20} />
          </div>
          <div>
            <h3 className="font-bold text-base text-white">Synkra Live Sync Lyrics</h3>
            <p className="text-xs text-amber-200/70 truncate max-w-xs">
              Now Playing: {currentSong.title} — {currentSong.artist}
            </p>
          </div>
        </div>
        <span className="text-[10px] bg-amber-500/20 border border-amber-400/40 text-amber-300 font-extrabold px-3 py-1 rounded-full animate-pulse">LIVE LRC</span>
      </div>

      {/* Main Lyrics Viewport */}
      <div 
        ref={containerRef}
        className="flex-1 overflow-y-auto bg-black/40 border border-white/10 rounded-2xl p-6 flex flex-col gap-6 min-h-0 relative select-text"
      >
        <div className="h-12 shrink-0" />
        
        {lyrics.map((line, idx) => {
          const isActive = idx === activeIndex;
          return (
            <div
              key={idx}
              ref={isActive ? activeLineRef : null}
              className={`text-center transition-all duration-300 py-1.5 px-4 rounded-xl text-sm leading-relaxed cursor-default ${
                isActive 
                  ? 'text-amber-300 font-extrabold text-lg scale-110 drop-shadow-[0_0_15px_rgba(245,158,11,0.9)] bg-amber-500/10 border border-amber-400/30'
                  : idx < activeIndex
                  ? 'text-amber-100/30 opacity-40 text-xs'
                  : 'text-amber-100/70 text-sm opacity-80'
              }`}
            >
              {line.text}
            </div>
          );
        })}

        {lyrics.length === 0 && (
          <div className="text-center text-amber-200/50 italic py-16 text-sm">
            Generating live synchronized lyrics for this track...
          </div>
        )}

        <div className="h-12 shrink-0" />
      </div>
    </div>
  );
};

