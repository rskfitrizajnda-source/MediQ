function playTone(ctx, freq, startOffset, duration, peakGain) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const start = ctx.currentTime + startOffset;

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(peakGain, start + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration);
}

/** Mainkan nada lonceng ding-dong via Web Audio API. */
export function playChime() {
  return new Promise((resolve) => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return resolve();

      const ctx = new AudioCtx();
      playTone(ctx, 523.25, 0, 0.6, 0.4);
      playTone(ctx, 392.0, 0.35, 0.85, 0.5);
      setTimeout(resolve, 1100);
    } catch {
      resolve();
    }
  });
}

/** Bacakan panggilan antrean Bahasa Indonesia melalui Web Speech API. */
export async function announceQueue({ ticketNumber, polyclinicName, roomNumber, repeatCount = 1 }) {
  if (!('speechSynthesis' in window)) return;

  const formattedTicket = ticketNumber
    .split('')
    .map((c) => (c === '-' ? ' ' : `${c} `))
    .join('');
  const textToSpeak = `Nomor antrean ${formattedTicket}. Silakan menuju ${polyclinicName}, ${roomNumber}.`;

  await playChime();

  return new Promise((resolve) => {
    window.speechSynthesis.cancel();
    const indonesianVoice = window.speechSynthesis
      .getVoices()
      .find((v) => v.lang === 'id-ID' || v.lang === 'id_ID' || v.lang.startsWith('id'));

    let played = 0;
    function speakOnce() {
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      utterance.rate = 0.9;
      utterance.pitch = 1.05;
      if (indonesianVoice) utterance.voice = indonesianVoice;

      utterance.onend = () => {
        played += 1;
        if (played < repeatCount) setTimeout(speakOnce, 1200);
        else resolve();
      };
      utterance.onerror = () => resolve();
      window.speechSynthesis.speak(utterance);
    }

    speakOnce();
  });
}
