import { useState } from 'react';
import { BrainViewer } from './scene/BrainViewer.tsx';
import { AboutDialog } from './ui/About.tsx';
import { InfoPanel } from './ui/InfoPanel.tsx';
import { Progress } from './ui/Progress.tsx';
import { StructureList } from './ui/StructureList.tsx';

/**
 * Page layout (plan §5.3): a header with the progress indicator, the medical note and the
 * About button, the structure list on the left, the 3D view and the info panel on the right.
 */
export default function App() {
  const [aboutOpen, setAboutOpen] = useState(false);

  return (
    <div className="app">
      <header className="app-header">
        <h1>Cerebrum homo</h1>
        <Progress />
        <p className="header-note">For learning, not medical advice</p>
        <button type="button" className="about-open" onClick={() => setAboutOpen(true)}>
          About
        </button>
      </header>
      <main className="app-main">
        <StructureList />
        <BrainViewer />
        <InfoPanel />
      </main>
      <AboutDialog open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </div>
  );
}
