import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { CanvasTexture, SRGBColorSpace, type Group } from 'three';
import { SKILLS } from '@/lib/journey';

function SkillCards({ onSelect }: { onSelect: (skill: string) => void }) {
  const group = useRef<Group>(null);
  const [textures, setTextures] = useState<CanvasTexture[]>([]);
  useEffect(() => {
    const css = getComputedStyle(document.documentElement);
    const cards = SKILLS.map((skill, index) => {
      const canvas = document.createElement('canvas');
      canvas.width = 512; canvas.height = 320;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = css.getPropertyValue('--card'); ctx.fillRect(0, 0, 512, 320);
        ctx.strokeStyle = css.getPropertyValue('--primary'); ctx.lineWidth = 3; ctx.strokeRect(3, 3, 506, 314);
        ctx.fillStyle = css.getPropertyValue('--primary'); ctx.font = 'bold 82px monospace'; ctx.textAlign = 'center';
        ctx.fillText(['<5>', '#3', 'JS', '✦', 'F', '</>', 'git'][index] ?? '', 256, 145);
        ctx.fillStyle = css.getPropertyValue('--foreground'); ctx.font = '30px sans-serif'; ctx.fillText(skill, 256, 235);
      }
      const texture = new CanvasTexture(canvas); texture.colorSpace = SRGBColorSpace;
      return texture;
    });
    setTextures(cards);
    return () => cards.forEach(texture => texture.dispose());
  }, []);
  useFrame(({ clock, gl }) => {
    if (!group.current) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    group.current.children.forEach((child, i) => {
      const row = Math.floor(i / 3);
      child.position.y = 1.65 - row * 1.55 + (reduced ? 0 : Math.sin(clock.elapsedTime * 0.65 + i) * 0.12);
      child.rotation.y = reduced ? 0 : Math.sin(clock.elapsedTime * 0.4 + i) * 0.12;
    });
    gl.domElement.parentElement?.setAttribute('data-scene-ready', 'true');
  });
  return <group ref={group}>{textures.map((texture, i) => <mesh key={i} position={[(i % 3 - 1) * 2.15 + (i === 6 ? 2.15 : 0), 0, 0]} onClick={() => onSelect(SKILLS[i] ?? '')} onPointerOver={() => { document.body.style.cursor = 'pointer'; }} onPointerOut={() => { document.body.style.cursor = ''; }}><planeGeometry args={[1.9, 1.18]} /><meshBasicMaterial map={texture} /></mesh>)}</group>;
}

export default function SkillConstellation({ onSelect }: { onSelect: (skill: string) => void }) {
  return <div className="skill-constellation" aria-hidden="true"><Canvas dpr={[1, 1.5]} camera={{ position: [0, 0, 9], fov: 38 }} gl={{ alpha: true, antialias: true }}><SkillCards onSelect={onSelect} /></Canvas></div>;
}