import { BrainViewer } from './scene/BrainViewer.tsx';
import { InfoPanel } from './ui/InfoPanel.tsx';
import { Progress } from './ui/Progress.tsx';
import { StructureList } from './ui/StructureList.tsx';

/**
 * Page layout (plan §5.3): a header with the progress indicator, the structure list on the
 * left, the 3D view and the info panel on the right.
 */
export default function App() {
  return (
    <div className="app">
      <header className="app-header">
        <h1>Cerebrum homo</h1>
        <Progress />
      </header>
      <main className="app-main">
        <StructureList />
        <BrainViewer />
        <InfoPanel />
      </main>
    </div>
  );
}
