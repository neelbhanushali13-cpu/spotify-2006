// Web Audio API Synthesizer for classic 2006 retro sound effects

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

// 1. Classic XP Critical Error sound
export function playError() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    
    // Low metallic punch
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(150, now);
    
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(155, now);

    gainNode.gain.setValueAtTime(0.3, now);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.35);

    osc1.connect(gainNode);
    osc2.connect(gainNode);
    gainNode.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.4);
    osc2.stop(now + 0.4);
  } catch (e) {
    console.warn("Web Audio API not supported or blocked", e);
  }
}

// 2. MSN Messenger Nudge sound (Aggressive vibration buzz)
export function playNudge() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(95, now);
    
    // Apply pitch modulation (vibration)
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    mod.frequency.value = 35; // 35Hz vibration speed
    modGain.gain.value = 15; // 15Hz pitch variance
    
    mod.connect(modGain);
    modGain.connect(osc.frequency);
    
    // Envelope
    gainNode.gain.setValueAtTime(0.4, now);
    // Pulsing volumes to mimic buzzer
    gainNode.gain.setValueAtTime(0.4, now + 0.15);
    gainNode.gain.setValueAtTime(0.1, now + 0.16);
    gainNode.gain.setValueAtTime(0.4, now + 0.3);
    gainNode.gain.setValueAtTime(0.1, now + 0.31);
    gainNode.gain.setValueAtTime(0.4, now + 0.5);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.85);
    
    osc.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    mod.start(now);
    osc.start(now);
    
    mod.stop(now + 0.9);
    osc.stop(now + 0.9);
  } catch (e) {
    console.warn(e);
  }
}

// 3. MSN Messenger Online Alert (Double bubble pop/chime)
export function playOnlineChime() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    
    // First high note
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(880, now); // A5
    gain1.gain.setValueAtTime(0.15, now);
    gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
    
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.2);

    // Second higher note (staggered by 0.08s)
    setTimeout(() => {
      try {
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(1320, ctx.currentTime); // E6
        gain2.gain.setValueAtTime(0.18, ctx.currentTime);
        gain2.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);
        
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.start(ctx.currentTime);
        osc2.stop(ctx.currentTime + 0.3);
      } catch (e) {}
    }, 80);
  } catch (e) {
    console.warn(e);
  }
}

// 4. Mouse click snap
export function playClick() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1200, now);
    osc.frequency.exponentialRampToValueAtTime(200, now + 0.05);
    
    gainNode.gain.setValueAtTime(0.05, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    
    osc.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    osc.start(now);
    osc.stop(now + 0.06);
  } catch (e) {}
}

// 5. Synthesized XP Startup Chime (A classic Eb Major pad chord cascade)
export function playXpStartup() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    
    const notes = [
      { f: 155.56, start: 0, length: 3.5, type: 'triangle' as OscillatorType }, // Eb3
      { f: 233.08, start: 0.2, length: 3.3, type: 'sine' as OscillatorType },    // Bb3
      { f: 311.13, start: 0.4, length: 3.1, type: 'sine' as OscillatorType },    // Eb4
      { f: 392.00, start: 0.6, length: 2.9, type: 'sine' as OscillatorType },    // G4
      { f: 466.16, start: 0.8, length: 2.7, type: 'sine' as OscillatorType },    // Bb4
      { f: 622.25, start: 1.0, length: 2.5, type: 'sine' as OscillatorType }     // Eb5
    ];
    
    notes.forEach(n => {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      osc.type = n.type;
      osc.frequency.setValueAtTime(n.f, now + n.start);
      
      // Soft fade in, long release
      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(0.08, now + n.start + 0.6);
      gainNode.gain.setValueAtTime(0.08, now + n.start + 1.2);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.length);
      
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      
      osc.start(now + n.start);
      osc.stop(now + n.start + n.length);
    });
  } catch (e) {
    console.warn(e);
  }
}

// 6. Mechanical CD Tray Closing Whirr + Snap
export function playTrayClose() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.linearRampToValueAtTime(120, now + 1.2);
    
    gainNode.gain.setValueAtTime(0.001, now);
    gainNode.gain.linearRampToValueAtTime(0.08, now + 0.1);
    gainNode.gain.setValueAtTime(0.08, now + 1.1);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 1.25);
    
    osc.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    osc.start(now);
    osc.stop(now + 1.3);
    
    // Play tray latch snap at the end
    setTimeout(() => {
      playClick();
    }, 1200);
  } catch (e) {}
}

// 7. Mechanical CD Tray Releasing Snap + Eject Motor Whirr
export function playTrayOpen() {
  try {
    // Play release snap first
    playClick();
    
    setTimeout(() => {
      try {
        const ctx = getAudioContext();
        const now = ctx.currentTime;
        
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(120, now);
        osc.frequency.linearRampToValueAtTime(320, now + 1.2);
        
        gainNode.gain.setValueAtTime(0.001, now);
        gainNode.gain.linearRampToValueAtTime(0.08, now + 0.1);
        gainNode.gain.setValueAtTime(0.08, now + 1.1);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 1.25);
        
        osc.connect(gainNode);
        gainNode.connect(ctx.destination);
        
        osc.start(now);
        osc.stop(now + 1.3);
      } catch (e) {}
    }, 100);
  } catch (e) {}
}

// 8. Success Bell Ding
export function playSuccessDing() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(1500, now); // Sweet bell chime
    
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(2000, now); // Upper harmonic ring
    
    gainNode.gain.setValueAtTime(0.15, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
    
    osc1.connect(gainNode);
    osc2.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    osc1.start(now);
    osc2.start(now);
    
    osc1.stop(now + 1.6);
    osc2.stop(now + 1.6);
  } catch (e) {}
}

