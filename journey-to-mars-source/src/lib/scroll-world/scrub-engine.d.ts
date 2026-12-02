export interface WorldSection {
  id: string;
  label: string;
  still: string;
  clip: string;
  clipMobile?: string;
  stillMobile?: string;
  scroll?: number;
  linger?: number;
}
export function mountScrollWorld(container: HTMLElement, config: {
  sections: WorldSection[];
  diveScroll?: number;
  crossfade?: number;
  nav?: boolean;
  atmosphere?: boolean;
}): (() => void) | undefined;