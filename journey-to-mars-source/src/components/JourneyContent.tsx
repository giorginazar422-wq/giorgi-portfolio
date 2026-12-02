import { Component, lazy, Suspense, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowUpRight, ArrowRight, Check, Github, Mail, Send, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CONTACT_EMAIL, PROJECTS, SKILLS, contactHref } from '@/lib/journey';

const SkillConstellation = lazy(() => import('./SkillConstellation'));

class SkillCanvasBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function JourneyContent({ chapter, onContinue }: { chapter: number; onContinue: () => void }) {
  const [skill, setSkill] = useState('');
  const [category, setCategory] = useState('web');
  const [emailOpened, setEmailOpened] = useState(false);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    window.location.href = contactHref(String(data.get('name') ?? ''), String(data.get('email') ?? ''), String(data.get('message') ?? ''));
    setEmailOpened(true);
  }

  return <>
    {chapter === 2 && <SkillCanvasBoundary><Suspense fallback={null}><SkillConstellation onSelect={setSkill} /></Suspense></SkillCanvasBoundary>}
    <main className={`journey-content chapter-${chapter}`} key={chapter}>
      <div className="chapter-kicker"><span className="status-light" />{['EARTH · NIGHT CITY', 'EARTH · LAUNCH FACILITY', 'IN TRANSIT · DEEP SPACE', 'MARS · TECHNOLOGY BASE', 'MARS · COMMAND CENTER'][chapter]}</div>
      {chapter === 0 && <><h1>GIORGI<span>.K</span></h1><p className="hero-role">Junior Frontend Developer<br />& UI/UX Designer</p><div className="hero-line" /><p className="hero-caption">From a first idea.<br />To a new world.</p><Button className="journey-cta" variant="outline" onClick={onContinue}>Begin the journey <ArrowRight /></Button></>}
      {chapter === 1 && <><h2>Every journey<br />starts with<br /><span>curiosity.</span></h2><p className="about-text">I'm Giorgi Khuchua, a Junior Frontend Developer and UI/UX Designer studying at the Creative Technologies Centre, Caritas Georgia.</p><div className="about-signature">Giorgi Khuchua <span>DESIGN → CODE → EXPLORE</span></div></>}
      {chapter === 2 && <><h2>Built to<br /><span>go further.</span></h2><div className="skill-list" aria-label="Skills">{SKILLS.map(s => <Button key={s} variant="ghost" className={skill === s ? 'selected-skill' : ''} onClick={() => setSkill(s)}>{s}<ArrowUpRight /></Button>)}</div>{skill && <div className="skill-selection"><span>{skill}</span><Button size="icon" variant="ghost" aria-label="Clear selected skill" onClick={() => setSkill('')}><X /></Button></div>}</>}
      {chapter === 3 && <>
        <h2>Projects</h2>
        <div className="project-tabs" role="tablist" aria-label="Project categories">
          <Button role="tab" aria-selected={category === 'web'} variant="ghost" onClick={() => setCategory('web')}>3D Web Design</Button>
          <Button role="tab" aria-selected={category === 'caritas'} variant="ghost" onClick={() => setCategory('caritas')}>Caritas Final Project</Button>
        </div>
        <div role="tabpanel" aria-label={category === 'web' ? '3D Web Design' : 'Caritas Final Project'}>
          {category === 'web' && <div className="project-grid">
            {PROJECTS.map(project => <Button asChild variant="ghost" className="project-tile" key={project.title}>
              <a href={project.url} target="_blank" rel="noopener noreferrer">
                <div className="project-overlay">
                  <ArrowUpRight />
                  <div><strong>{project.title}</strong><span>{project.label}</span></div>
                </div>
              </a>
            </Button>)}
          </div>}
        </div>
      </>}
      {chapter === 4 && <><h2>Let's build<br /><span>the future.</span></h2><p className="contact-name">Giorgi Khuchua <span>Junior Frontend Developer & UI/UX Designer</span></p><form onSubmit={submit} className="contact-form"><div className="form-row"><label>Your name<input name="name" placeholder="Name" autoComplete="name" required maxLength={100} /></label><label>Your email<input name="email" type="email" placeholder="Email address" autoComplete="email" required /></label></div><label>Your message<textarea name="message" placeholder="What's on your mind?" rows={2} required maxLength={5000} /></label><div className="contact-submit"><Button type="submit">Compose email <Send /></Button>{emailOpened && <span role="status"><Check />Email prepared</span>}</div></form><div className="contact-links"><Button asChild variant="link"><a href={`mailto:${CONTACT_EMAIL}`}><Mail />{CONTACT_EMAIL}</a></Button><Button asChild variant="ghost" size="icon"><a href="https://github.com/giorginazar422-wq" target="_blank" rel="noopener noreferrer" aria-label="Giorgi on GitHub"><Github /></a></Button></div></>}
    </main>
  </>;
}