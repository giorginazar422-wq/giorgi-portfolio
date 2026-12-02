export const SCENES = [
  { id: 'earth', chapter: 0, scroll: 30, linger: 0.15 },
  { id: 'approach', chapter: 1, scroll: 40, linger: 0 },
  { id: 'launch', chapter: 1, scroll: 9, linger: 0.2 },
  { id: 'space', chapter: 2, scroll: 10, linger: 0.3 },
  { id: 'mars', chapter: 3, scroll: 18, linger: 0.15 },
  { id: 'command', chapter: 4, scroll: 8, linger: 0.4 },
] as const;

const sceneStarts = SCENES.map((_, index) =>
  SCENES.slice(0, index).reduce((distance, scene) => distance + scene.scroll, 0),
);
export const JOURNEY_SCROLL = SCENES.reduce((distance, scene) => distance + scene.scroll, 0);

export const SCENE_CROSSFADE = 0.6;
export const NAV_MS = 3400;
export const SKILLS = ['HTML5', 'CSS3', 'JavaScript', 'AI', 'Figma', 'Figma to Code', 'GitHub'];
export const CONTACT_EMAIL = 'khuchuagiorgi568@gmail.com';
const projectBase = 'https://giorginazar422-wq.github.io/giorgi-portfolio/';
export const PROJECTS = [
  { title: 'Orbit Delivery', path: 'orbit-delivery', label: 'Interactive 3D globe' },
  { title: 'The City Opens', path: 'the-city-opens', label: 'Cinematic scroll experience' },
  { title: 'Patchwork', path: 'patchwork', label: 'Animated workflow concept' },
  { title: 'Doodlo', path: 'doodlo', label: 'Creative drawing playground' },
  { title: 'Kaiten Studio', path: 'sushi-conveyor', label: 'Interactive sushi conveyor menu' },
  { title: 'APEX / F1', path: 'apex-f1', label: 'Scroll-driven 3D racing study' },
].map(({ title, path, label }) => ({ title, url: new URL(`${path}/`, projectBase).href, label }));

export function chapterAt(y: number, height: number) {
  const offset = y / Math.max(1, height);
  const next = sceneStarts.findIndex(start => offset < start);
  const index = next < 0 ? SCENES.length - 1 : next - 1;
  return SCENES[Math.max(0, index)]?.chapter ?? 0;
}
export function chapterPosition(chapter: number, height: number) {
  if (chapter === 0) return 0;
  const index = SCENES.findIndex(scene => scene.chapter === chapter);
  if (index < 0) return 0;
  // Enter About while the Bugatti is still on the access road.
  const fraction = chapter === 1 ? 0.03 : 0.5;
  const scene = SCENES[index];
  const start = sceneStarts[index];
  return scene && start !== undefined ? (start + scene.scroll * fraction) * height : 0;
}
export function contactHref(name: string, email: string, message: string) {
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Portfolio enquiry from ${name}`)}&body=${encodeURIComponent(`${message}\n\nFrom: ${name}\nEmail: ${email}`)}`;
}
