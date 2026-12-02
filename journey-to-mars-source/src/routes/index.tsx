import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { JourneyContent } from '@/components/JourneyContent';
import { mountScrollWorld } from '@/lib/scroll-world/scrub-engine';
import { JOURNEY_SCROLL, SCENES, SCENE_CROSSFADE, NAV_MS, chapterAt, chapterPosition } from '@/lib/journey';
import cityPoster from '@/assets/night-city.jpg';
import launchPoster from '@/assets/launch-site.jpg';
import marsPoster from '@/assets/mars-base.jpg';
import commandPoster from '@/assets/command-center.jpg';

const mediaBase = `${import.meta.env.BASE_URL}journey/`;
const chapters = ['Home', 'About Me', 'Skills', 'Projects', 'Contact'] as const;
const posters = {
  earth: cityPoster,
  approach: `${mediaBase}bugatti-arrival.jpg`,
  launch: launchPoster,
  space: `${mediaBase}space.jpg`,
  mars: marsPoster,
  command: commandPoster,
};
const clips = {
  earth: 'city',
  approach: 'bugatti-arrival',
  launch: 'launch',
  space: 'space',
  mars: 'mars',
  command: 'command',
};
const scenes = SCENES.map(scene => ({
  ...scene,
  label: chapters[scene.chapter],
  clip: `${mediaBase}${clips[scene.id]}.mp4`,
  still: posters[scene.id],
  ...(scene.id === 'approach' ? {
    clipMobile: `${mediaBase}bugatti-arrival-mobile.mp4`,
    stillMobile: `${mediaBase}bugatti-arrival-mobile.jpg`,
  } : {}),
}));

export const Route = createFileRoute('/')({
  ssr: false,
  head: () => ({ meta: [
    { title: 'GIORGI.K — Journey to Mars | Giorgi Khuchua' },
    { name: 'description', content: 'Explore Giorgi Khuchua’s frontend development and UI/UX design portfolio on an interactive cinematic journey from Earth to Mars.' },
    { property: 'og:title', content: 'GIORGI.K — Journey to Mars | Giorgi Khuchua' },
    { property: 'og:description', content: 'Skills, real projects and contact with Giorgi Khuchua, Junior Frontend Developer & UI/UX Designer.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: Index,
});

export function Index() {
  const world = useRef<HTMLDivElement>(null);
  const navigationFrame = useRef(0);
  const layout = useRef({ height: 1, width: 1 });
  const [chapter, setChapter] = useState(0);
  const [progress, setProgress] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!world.current) return;
    const cleanup = mountScrollWorld(world.current, {
      sections: scenes.map(scene => ({ ...scene })),
      crossfade: SCENE_CROSSFADE, nav: false, atmosphere: false,
    });
    const coarse = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    function update() {
      setChapter(chapterAt(window.scrollY, layout.current.height));
      setProgress(Math.min(1, Math.max(0, window.scrollY / (JOURNEY_SCROLL * layout.current.height))));
    }
    function syncLayout() {
      layout.current = { height: window.innerHeight, width: window.innerWidth };
      update();
    }
    function resize() {
      if (coarse && layout.current.width === window.innerWidth) return;
      syncLayout();
    }
    function cancelNavigation() { cancelAnimationFrame(navigationFrame.current); }
    syncLayout();
    window.addEventListener('load', syncLayout);
    window.addEventListener('orientationchange', syncLayout);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', resize);
    window.addEventListener('wheel', cancelNavigation, { passive: true });
    window.addEventListener('touchstart', cancelNavigation, { passive: true });
    window.addEventListener('keydown', cancelNavigation);
    return () => {
      cancelNavigation();
      cleanup?.();
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', resize);
      window.removeEventListener('load', syncLayout);
      window.removeEventListener('orientationchange', syncLayout);
      window.removeEventListener('wheel', cancelNavigation);
      window.removeEventListener('touchstart', cancelNavigation);
      window.removeEventListener('keydown', cancelNavigation);
    };
  }, []);

  function goTo(index: number) {
    setMenuOpen(false);
    cancelAnimationFrame(navigationFrame.current);
    const target = chapterPosition(index, layout.current.height);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      window.scrollTo(0, target);
      return;
    }
    const origin = window.scrollY;
    const start = performance.now();
    function step(now: number) {
      const t = Math.min(1, (now - start) / NAV_MS);
      const eased = t * t * (3 - 2 * t);
      window.scrollTo(0, origin + (target - origin) * eased);
      if (t < 1) navigationFrame.current = requestAnimationFrame(step);
    }
    navigationFrame.current = requestAnimationFrame(step);
  }

  const navItems = chapters.map((label, index) => <Button key={label} variant="ghost" aria-current={chapter === index ? 'page' : undefined} onClick={() => goTo(index)}>{label}</Button>);

  return <>
    <div className="journey-world" ref={world} aria-hidden="true" />
    <div className={`journey-shade ${chapter === 1 ? "journey-shade-launch" : chapter === 3 ? "journey-shade-projects" : ""}`} />
    <header className="journey-header">
      <Button className="brand-button" variant="ghost" onClick={() => goTo(0)} aria-label="GIORGI.K — Home">GIORGI<span>.K</span></Button>
      <nav className="desktop-nav" aria-label="Main navigation">{navItems}</nav>
      <div className="availability"><span className="status-light" />EARTH → MARS</div>
      <Button className="mobile-menu-button" variant="ghost" size="icon" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={menuOpen} aria-controls="mobile-navigation" onClick={() => setMenuOpen(open => !open)}>{menuOpen ? <X /> : <Menu />}</Button>
      {menuOpen && <nav id="mobile-navigation" className="mobile-nav" aria-label="Mobile navigation">{navItems}</nav>}
    </header>
    <JourneyContent chapter={chapter} onContinue={() => goTo(1)} />
    <nav className="chapter-rail" aria-label="Journey chapters">{chapters.map((label, index) => <Button key={label} variant="ghost" size="icon" aria-label={label} title={label} aria-current={chapter === index ? 'step' : undefined} onClick={() => goTo(index)}>0{index + 1}</Button>)}</nav>
    <footer className="journey-footer">
      <div><span className="flight-label">JOURNEY TO MARS</span><strong>0{chapter + 1}</strong> / 05 · {chapters[chapter]?.toUpperCase()}</div>
      <Button variant="ghost" className="scroll-cue" onClick={() => goTo(chapter === 4 ? 0 : chapter + 1)}>{chapter === 4 ? <ArrowUp /> : <ArrowDown />}{chapter === 4 ? 'Back to Earth' : 'Continue the journey'}</Button>
      <div className="flight-progress"><span>{Math.round(progress * 100).toString().padStart(2, '0')}%</span><progress className="flight-progress-track" value={progress} max={1} aria-label="Journey progress" /></div>
    </footer>
  </>;
}
