import { usePlayback, useKeyboardShortcuts } from './hooks/usePlayback';
import { Toolbar }    from './components/Toolbar/Toolbar';
import { MediaBin }   from './components/MediaBin/MediaBin';
import { Timeline }   from './components/Timeline/Timeline';
import { Preview }    from './components/Preview/Preview';
import { Properties } from './components/Properties/Properties';
import './App.css';

export default function App() {
  usePlayback();
  useKeyboardShortcuts();

  return (
    <div className="editor">
      <Toolbar />
      <div className="workspace">
        <MediaBin />
        <div className="center">
          <Timeline />
          <Properties />
        </div>
        <Preview />
      </div>
    </div>
  );
}
