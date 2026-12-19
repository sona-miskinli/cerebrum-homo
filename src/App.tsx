import { BrainViewer } from './scene/BrainViewer.tsx';
import { InfoPanel } from './ui/InfoPanel.tsx';

/** Page layout (plan §5.3): a header, the 3D view and the info panel on the right. */
export default function App() {
  return (
    <div className="app">
      <header className="app-header">
        <h1>Cerebrum homo</h1>
      </header>
      <main className="app-main">
        <BrainViewer />
        <InfoPanel />
      </main>
    </div>
  );
}
