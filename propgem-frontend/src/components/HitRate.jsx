import React, { useState } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

function HitRate() {
  const [playerName, setPlayerName] = useState('');
  const [statType, setStatType] = useState('points');
  const [threshold, setThreshold] = useState(10);
  const [gamesBack, setGamesBack] = useState(10);
  const [hitRateData, setHitRateData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setHitRateData(null);

    try {
      const response = await fetch(`${API_BASE_URL}/hit-rate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          player_name: playerName,
          stat_type: statType,
          threshold: threshold,
          games_back: gamesBack,
        }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.detail || `HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      setHitRateData(data);
    } catch (error) {
      setError(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="bg-gray-800 rounded-lg shadow-lg p-6">
      <h2 className="text-3xl font-bold text-teal-400 mb-6 border-b-2 border-teal-400 pb-2">
        Player Hit Rate
      </h2>
      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-4">
        <div>
          <label htmlFor="player-name-input" className="block text-gray-300 text-sm font-bold mb-2">
            Player Name:
          </label>
          <input
            id="player-name-input"
            type="text"
            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline bg-gray-700 border-gray-600 text-white"
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            placeholder="e.g., LeBron James"
          />
        </div>
        <div>
          <label htmlFor="stat-type-select" className="block text-gray-300 text-sm font-bold mb-2">
            Stat Type:
          </label>
          <select
            id="stat-type-select"
            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline bg-gray-700 border-gray-600 text-white"
            value={statType}
            onChange={(e) => setStatType(e.target.value)}
          >
            <option value="points">Points</option>
            <option value="rebounds">Rebounds</option>
            <option value="assists">Assists</option>
            <option value="points+rebounds">Points + Rebounds</option>
            <option value="points+assists">Points + Assists</option>
            <option value="assists+rebounds">Assists + Rebounds</option>
            <option value="points+assists+rebounds">Points + Assists + Rebounds</option>
          </select>
        </div>
        <div>
          <label htmlFor="threshold-input" className="block text-gray-300 text-sm font-bold mb-2">
            Threshold:
          </label>
          <input
            id="threshold-input"
            type="number"
            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline bg-gray-700 border-gray-600 text-white"
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
          />
        </div>
        <div>
          <label htmlFor="games-back-input" className="block text-gray-300 text-sm font-bold mb-2">
            Games Back:
          </label>
          <input
            id="games-back-input"
            type="number"
            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline bg-gray-700 border-gray-600 text-white"
            value={gamesBack}
            onChange={(e) => setGamesBack(Number(e.target.value))}
          />
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
            disabled={loading}
          >
            {loading ? 'Loading...' : 'Get Hit Rate'}
          </button>
        </div>
      </form>

      {error && (
        <div className="text-red-500">
          <p>Error: {error.message}</p>
        </div>
      )}

      {hitRateData && (
        <div className="mt-8">
          <h3 className="text-xl font-bold text-teal-300 mb-4">
            {hitRateData.player_name} - {hitRateData.stat_type.toUpperCase()} ({hitRateData.threshold}+ in L{hitRateData.games_played} Games)
          </h3>
          <p className="text-lg mb-4">
            Overall Hit Rate: <span className="font-bold text-blue-300">{hitRateData.hit_rate}%</span> ({hitRateData.games_exceeded} of {hitRateData.games_played} games)
          </p>

          <div className="overflow-x-auto">
            <table className="min-w-full bg-gray-700 rounded-md text-sm">
              <thead>
                <tr className="bg-gray-600 text-gray-200 uppercase text-left text-xs sm:text-sm">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Opponent</th>
                  <th className="py-3 px-4">Stat Value</th>
                  <th className="py-3 px-4 text-center">Hit Threshold</th>
                </tr>
              </thead>
              <tbody>
                {hitRateData.games_data.map((game, index) => (
                  <tr key={index} className="border-b border-gray-600 hover:bg-gray-600">
                    <td className="py-3 px-4">{game.game_date}</td>
                    <td className="py-3 px-4">{game.opponent_team_abbreviation || 'N/A'}</td>
                    <td className="py-3 px-4">{game.stat_value !== undefined ? game.stat_value : 'N/A'}</td>
                    <td className="py-3 px-4 text-center">
                      {game.hit ? (
                        <span className="text-green-500 font-bold text-lg">✔</span>
                      ) : (
                        <span className="text-red-500 font-bold text-lg">✖</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

export default HitRate;
