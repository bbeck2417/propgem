import React, { useState } from 'react';
import HitRate from './components/HitRate';
import StreakingPlayersLeaderboard from './components/StreakingPlayersLeaderboard';

function App() {
  const [activeTab, setActiveTab] = useState('playerSearch'); // 'playerSearch' or 'topStreaks'

  return (
    <div className="min-h-screen bg-gray-900 text-white p-4 sm:p-8 font-sans">
      <header className="text-center mb-10">
        <h1 className="text-4xl sm:text-5xl font-extrabold text-blue-400 mb-2">PropGem NBA Dashboard</h1>
        <p className="text-xl text-gray-300">Powered by FastAPI & React</p>
      </header>

      <main className="max-w-7xl mx-auto">
        <div className="flex justify-center mb-8">
          <button
            onClick={() => setActiveTab('playerSearch')}
            className={`px-4 py-2 text-lg font-semibold rounded-l-lg ${activeTab === 'playerSearch' ? 'bg-blue-500 text-white' : 'bg-gray-700 hover:bg-gray-600'}`}
          >
            Player Hit Rate
          </button>
          <button
            onClick={() => setActiveTab('topStreaks')}
            className={`px-4 py-2 text-lg font-semibold rounded-r-lg ${activeTab === 'topStreaks' ? 'bg-blue-500 text-white' : 'bg-gray-700 hover:bg-gray-600'}`}
          >
            Top Player Streaks
          </button>
        </div>

        {activeTab === 'playerSearch' && <HitRate />}
        {activeTab === 'topStreaks' && <StreakingPlayersLeaderboard />}
      </main>

      <footer className="text-center mt-10 text-gray-500 text-sm">
        <p>&copy; {new Date().getFullYear()} PropGem. All rights reserved.</p>
      </footer>
    </div>
  );
}

export default App;