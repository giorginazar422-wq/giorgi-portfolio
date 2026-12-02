import { describe, expect, it } from 'vitest';
import { NAV_MS, SCENE_CROSSFADE, SCENES, JOURNEY_SCROLL, SKILLS, PROJECTS, CONTACT_EMAIL, chapterAt, chapterPosition, contactHref } from './journey';

describe('Portfolio rules', () => {
  it('only lists the seven supplied skills', () => expect(SKILLS).toEqual(['HTML5', 'CSS3', 'JavaScript', 'AI', 'Figma', 'Figma to Code', 'GitHub']));
  it('uses the supplied Orbit Delivery URL', () => expect(PROJECTS[0]?.url).toBe('https://giorginazar422-wq.github.io/giorgi-portfolio/orbit-delivery/'));
  it('addresses contact to the supplied email', () => { expect(CONTACT_EMAIL).toBe('khuchuagiorgi568@gmail.com'); expect(contactHref('Giorgi', 'test@example.com', 'Hello')).toContain('mailto:khuchuagiorgi568@gmail.com?'); });
  it('encodes the actual contact details in the composed message', () => { const href = contactHref('A & B', 'test@example.com', 'Hello Mars'); const query = new URLSearchParams(href.split('?')[1]); expect(query.get('body')).toBe('Hello Mars\n\nFrom: A & B\nEmail: test@example.com'); });
  it('keeps About active during both the approach and launch, in either direction', () => {
    expect(SCENES.map(scene => scene.id)).toEqual(['earth', 'approach', 'launch', 'space', 'mars', 'command']);
    expect([0, 29999, 30000, 69999, 70000, 78999, 79000, 89000, 107000, 69999].map(y => chapterAt(y, 1000)))
      .toEqual([0, 0, 1, 1, 1, 1, 2, 3, 4, 1]);
    expect(JOURNEY_SCROLL).toBe(115);
  });

  it('lands navigation inside its corresponding chapter and About before liftoff', () => {
    const height = 844;
    expect([0, 1, 2, 3, 4].map(chapter => chapterAt(chapterPosition(chapter, height), height)))
      .toEqual([0, 1, 2, 3, 4]);
    expect(chapterPosition(1, height)).toBeLessThan(32 * height);
    expect(SCENE_CROSSFADE).toBe(0.6);
    expect(NAV_MS).toBe(3400);
  });

  it('lists actual 3D work without placeholder cards', () => {
    expect(PROJECTS.map(project => project.title)).toEqual([
      'Orbit Delivery', 'The City Opens', 'Patchwork', 'Doodlo', 'Kaiten Studio', 'APEX / F1',
    ]);
    expect(new Set(PROJECTS.map(project => project.url)).size).toBe(PROJECTS.length);
  });
});
