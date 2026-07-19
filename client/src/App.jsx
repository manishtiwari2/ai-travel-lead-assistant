import Header from './components/layout/Header.jsx';
import ChatArea from './components/chat/ChatArea.jsx';
import LeadPanel from './components/lead/LeadPanel.jsx';

/**
 * Top-level layout: a fixed header, then a two-column body.
 * Left column is the chat; right column is the lead-info panel.
 * Both columns are placeholders for now.
 */
export default function App() {
  return (
    <div className="flex h-screen flex-col bg-slate-100 text-slate-900">
      <Header />

      <main className="flex flex-1 gap-4 overflow-hidden p-4">
        <ChatArea />
        <LeadPanel />
      </main>
    </div>
  );
}
