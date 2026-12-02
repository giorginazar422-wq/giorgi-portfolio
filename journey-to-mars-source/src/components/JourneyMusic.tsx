import { useRef, useState } from 'react';
import mp3 from '@/assets/music/floating-cities.mp3?inline';
import ogg from '@/assets/music/floating-cities.ogg?inline';
import { Button } from '@/components/ui/button';

export function JourneyMusic() {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  async function toggleMusic() {
    const track = audio.current;
    if (!track) return;
    if (!track.paused) {
      track.pause();
      return;
    }
    try {
      setFailed(false);
      track.volume = 0.2;
      await track.play();
    } catch {
      setFailed(true);
    }
  }

  return <div className="journey-music">
    <audio ref={audio}
      preload="none" loop onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
      onError={() => { setPlaying(false); setFailed(true); }}>
      <source src={mp3} type="audio/mpeg" />
      <source src={ogg} type="audio/ogg" />
    </audio>
    <Button variant="ghost" aria-pressed={playing} onClick={toggleMusic}>Music {playing ? 'on' : 'off'}</Button>
    <a href={import.meta.env.BASE_URL + 'music/credits.txt'} target="_blank" rel="noopener">Credits</a>
    {failed && <span role="status">Audio unavailable</span>}
  </div>;
}
