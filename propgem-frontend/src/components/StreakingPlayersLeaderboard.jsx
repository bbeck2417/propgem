import React, { useState, useEffect } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

function StreakingPlayersLeaderboard() {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [statType, setStatType] = useState('points');
  const [threshold, setThreshold] = useState(20);
  const [gamesBack, setGamesBack] = useState(10);
  const [minHitRate, setMinHitRate] = useState(80); // percentage

  const fetchStreakingPlayers = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        stat_type: statType,
        threshold: threshold,
        games_back: gamesBack,
        min_hit_rate: minHitRate / 100, // Convert to decimal
      });
      const response = await fetch(`${API_BASE_URL}/streaking-players?${params}`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      setPlayers(data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };
  
  const handleSubmit = (e) => {
    e.preventDefault();
    fetchStreakingPlayers();
  };

  return (
    <section className="bg-gray-800 rounded-lg shadow-lg p-6">
      <h2 className="text-3xl font-bold text-blue-400 mb-6 border-b-2 border-blue-400 pb-2">
        Top Player Streaks
      </h2>
      
      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-4">
        {/* Stat Dropdown */}
        <div>
            <label htmlFor="leaderboard-stat-select" className="block text-gray-300 text-sm font-bold mb-2">
                Stat Type:
            </label>
            <select
                id="leaderboard-stat-select"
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

        {/* Threshold Input */}
        <div>
            <label htmlFor="leaderboard-threshold-input" className="block text-gray-300 text-sm font-bold mb-2">
                Threshold:
            </label>
            <input
                id="leaderboard-threshold-input"
                type="number"
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline bg-gray-700 border-gray-600 text-white"
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
            />
        </div>

        {/* Games Back Input */}
        <div>
            <label htmlFor="leaderboard-games-back-input" className="block text-gray-300 text-sm font-bold mb-2">
                Last X Games:
            </label>
            <input
                id="leaderboard-games-back-input"
                type="number"
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline bg-gray-700 border-gray-600 text-white"
                value={gamesBack}
                onChange={(e) => setGamesBack(Number(e.target.value))}
            />
        </div>

        {/* Minimum Hit Rate Input */}
        <div>
            <label htmlFor="leaderboard-min-hit-rate-input" className="block text-gray-300 text-sm font-bold mb-2">
                Min Hit Rate (%):
            </label>
            <input
                id="leaderboard-min-hit-rate-input"
                type="number"
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline bg-gray-700 border-gray-600 text-white"
                value={minHitRate}
                onChange={(e) => setMinHitRate(Number(e.target.value))}
            />
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
            disabled={loading}
          >
            {loading ? 'Searching...' : 'Find Top Players'}
          </button>
        </div>
      </form>

      {error && <p className="text-red-500">Error: {error.message}</p>}

      {loading && <p>Loading top players...</p>}

      {!loading && players.length > 0 && (
        <div className="overflow-x-auto">
          <table className="min-w-full bg-gray-700 rounded-md text-sm">
            <thead>
              <tr className="bg-gray-600 text-gray-200 uppercase text-left text-xs sm:text-sm">
                <th className="py-3 px-4">Player</th>
                <th className="py-3 px-4">Team</th>
                <th className="py-3 px-4">Prop</th>
                <th className="py-3 px-4">Hit Rate</th>
              </tr>
            </thead>
            <tbody>
              {players.map((player) => (
                <tr key={player.player_id} className="border-b border-gray-600 hover:bg-gray-600">
                  <td className="py-3 px-4 font-bold">{player.player_name}</td>
                  <td className="py-3 px-4">{player.team_abbreviation}</td>
                  <td className="py-3 px-4">{player.prop_string}</td>
                  <td className="py-3 px-4">{player.hit_rate_string}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!loading && players.length === 0 && !error && <p>No players found matching the criteria.</p>}
    </section>
  );
}

export default StreakingPlayersLeaderboard;
