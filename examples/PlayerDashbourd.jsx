import React, { useState, useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ChevronDown, RefreshCcw, TrendingUp, TrendingDown, Divide } from 'lucide-react';

// --- MOCK DATA ---
const PLAYER_DATA = {
  id: 1,
  name: "Jaylen Brown",
  team: "BOS",
  position: "SG/SF",
  gameLog: [
    { game: 1, pts: 28, reb: 5, ast: 6 },
    { game: 2, pts: 24, reb: 3, ast: 7 },
    { game: 3, pts: 31, reb: 7, ast: 5 },
    { game: 4, pts: 19, reb: 4, ast: 4 },
    { game: 5, pts: 20, reb: 8, ast: 3 },
    { game: 6, pts: 14, reb: 5, ast: 9 },
    { game: 7, pts: 22, reb: 6, ast: 4 },
    { game: 8, pts: 26, reb: 3, ast: 6 },
    { game: 9, pts: 18, reb: 5, ast: 7 },
    { game: 10, pts: 29, reb: 7, ast: 5 },
  ],
};

// Define the common prop lines (thresholds) to analyze
const PROP_LINES = {
  PTS: [15, 20, 25],
  REB: [4, 6, 8],
  AST: [4, 6],
};

// Define the game spans to analyze
const GAME_SPANS = [5, 10];

// --- CORE CALCULATION LOGIC (The Hit Rate Formula) ---
/**
 * Calculates the hit rate for a specific stat, threshold, and game span.
 * @param {Array} gameLog - The player's recent game data (most recent first).
 * @param {string} stat - The stat to check ('pts', 'reb', or 'ast').
 * @param {number} threshold - The target value to exceed (e.g., 15 for points).
 * @param {number} span - The number of games to analyze (e.g., 5 or 10).
 * @returns {{hits: number, rate: number, misses: number, streakData: Array}}
 */
const calculateHitRate = (gameLog, stat, threshold, span) => {
  // NOTE: Assuming gameLog is ordered from newest (index 0) to oldest
  const gamesToAnalyze = gameLog.slice(0, span);
  let hits = 0;
  
  // Format data for the LineChart, mapping game numbers and hit status
  const streakData = gamesToAnalyze.map((game, index) => {
    const value = game[stat];
    const isHit = value >= threshold;
    if (isHit) {
      hits++;
    }
    return {
      // Name games in chronological order for the chart's X-Axis (G1 oldest, G5 newest in span)
      name: `G${span - index}`, 
      value: value,
      isHit: isHit ? 1 : 0, // 1 for hit, 0 for miss (used for bar/dot visual)
    };
  }).reverse(); // Reverse so G1 (oldest) is on the left of the chart

  const rate = hits / span;
  const misses = span - hits;
  
  return { hits, rate, misses, streakData };
};

// --- REUSABLE UI COMPONENTS ---

const HitRateBadge = ({ rate }) => {
  const percentage = Math.round(rate * 100);
  const color = rate >= 0.8 ? 'bg-emerald-500' : rate >= 0.6 ? 'bg-yellow-500' : 'bg-red-500';
  const icon = rate >= 0.6 ? <TrendingUp size={16} className="mr-1" /> : <TrendingDown size={16} className="mr-1" />;

  return (
    <div className={`flex items-center justify-center p-2 rounded-lg text-white font-bold text-sm ${color} transition duration-300 shadow-md`}>
      {icon}
      {percentage}% Hit Rate
    </div>
  );
};

const StreakDetailCard = ({ stat, threshold, span, gameLog }) => {
  const result = useMemo(() => calculateHitRate(gameLog, stat.toLowerCase(), threshold, span), [gameLog, stat, threshold, span]);
  const { hits, rate, streakData } = result;
  
  // Custom tooltip content for the chart
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const gameInfo = streakData.find(d => d.name === label);
      if (!gameInfo) return null;

      return (
        <div className="bg-white p-3 border border-gray-300 rounded-lg shadow-xl text-xs">
          {/* Label correction: The original chart data is reversed so G1 is the oldest game in the span */}
          <p className="font-bold text-gray-700">{label} (Game {streakData.length - parseInt(label.substring(1)) + 1} from today)</p>
          <p className="text-gray-900">Value: <span className="font-semibold">{gameInfo.value}</span> {stat}</p>
          <p className={gameInfo.isHit ? "text-emerald-600" : "text-red-600"}>
            {gameInfo.isHit ? '✓ HIT' : '✗ MISS'} (Target: ≥{threshold})
          </p>
        </div>
      );
    }
    return null;
  };
  
  return (
    <div className="bg-white p-4 rounded-xl shadow-lg border border-gray-100 flex flex-col md:flex-row space-y-4 md:space-y-0 md:space-x-4">
      
      {/* 1. Summary Block */}
      <div className="flex-1 flex flex-col justify-between">
        <div className="mb-4">
          <h3 className="text-lg font-bold text-gray-700 mb-1 flex items-center">
            {stat} Prop: <span className="text-indigo-600 ml-2 text-xl">≥ {threshold}</span>
          </h3>
          <p className="text-sm text-gray-500">
            Analysis over the **Last {span} Games**
          </p>
        </div>

        <div className="flex justify-between items-end">
          <div className="flex flex-col">
            <p className="text-4xl font-extrabold text-gray-800">{hits} / {span}</p>
            <p className="text-sm text-gray-500 mt-1">Total Hits / Games</p>
          </div>
          <HitRateBadge rate={rate} />
        </div>
      </div>

      {/* 2. Visual Streak Chart */}
      <div className="flex-1 min-h-[120px] h-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={streakData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
            <XAxis dataKey="name" stroke="#6b7280" style={{ fontSize: '10px' }} />
            <YAxis type="number" domain={['auto', 'auto']} stroke="#6b7280" style={{ fontSize: '10px' }} />
            <Tooltip content={<CustomTooltip />} />
            
            <Line 
              type="monotone" 
              dataKey="value" 
              stroke="#4f46e5" 
              strokeWidth={3} 
              dot={({ cx, cy, payload, index }) => (
                // FIX: Added 'key' prop to the SVG element inside the custom dot function
                <svg key={index} x={cx - 5} y={cy - 5} width={10} height={10} fill={payload.isHit ? '#10b981' : '#ef4444'}>
                    <circle cx="5" cy="5" r="5" />
                </svg>
              )}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

const PlayerCard = ({ player, propLines }) => {
  const [activeSpan, setActiveSpan] = useState(GAME_SPANS[0]);
  const statCategories = ['PTS', 'REB', 'AST'];

  return (
    <div className="bg-gray-50 p-6 rounded-2xl shadow-2xl max-w-6xl mx-auto my-8 border-t-4 border-indigo-600">
      
      {/* Player Header */}
      <div className="flex justify-between items-center mb-6 border-b pb-4">
        <div className="flex items-center">
          <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mr-4 text-indigo-600 font-extrabold text-xl">
            {player.team}
          </div>
          <div>
            <h1 className="text-3xl font-extrabold text-gray-900">{player.name}</h1>
            <p className="text-md text-gray-500">{player.position} | {player.team}</p>
          </div>
        </div>

        {/* Game Span Selector */}
        <div className="flex items-center space-x-2 bg-white p-2 rounded-lg shadow-sm border">
          <span className="text-sm text-gray-600 font-medium">Games Span:</span>
          {GAME_SPANS.map(span => (
            <button
              key={span}
              onClick={() => setActiveSpan(span)}
              className={`px-3 py-1 rounded-md text-sm font-semibold transition duration-200 ${
                activeSpan === span
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'bg-white text-gray-700 hover:bg-indigo-50 hover:text-indigo-600'
              }`}
            >
              Last {span}
            </button>
          ))}
        </div>
      </div>
      
      {/* Stat Categories Section */}
      <div className="space-y-8">
        {statCategories.map(stat => (
          <div key={stat} className="border-b pb-4 last:border-b-0 last:pb-0">
            <h2 className="text-2xl font-bold text-indigo-700 mb-4">{stat} Streak Analysis</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {propLines[stat].map(threshold => (
                <StreakDetailCard 
                  key={`${stat}-${threshold}`}
                  stat={stat}
                  threshold={threshold}
                  span={activeSpan}
                  gameLog={player.gameLog}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

    </div>
  );
};

export default function App() {
  // Simple App component wraps the main dashboard
  return (
    <div className="min-h-screen bg-gray-100 p-4 font-sans antialiased">
      <h1 className="text-center text-4xl font-black text-gray-800 pt-8 pb-4">
        NBA Player Consistency Dashboard
      </h1>
      <p className="text-center text-gray-500 mb-8">Visualizing "Hit Rates" against Prop Betting Thresholds</p>
      
      <PlayerCard player={PLAYER_DATA} propLines={PROP_LINES} />

      <div className="max-w-6xl mx-auto mt-12 p-4 text-sm text-gray-500 bg-white rounded-lg shadow">
          <h3 className="font-bold text-gray-700 mb-2">Formula Logic:</h3>
          <p>
              The **Hit Rate** is calculated as: $H / N$, where $H$ is the count of games in the $N$-game span where the player's stat value was **greater than or equal to ($\ge$)** the **Prop Value** (Threshold). The visualization shows each game in the span, with green dots indicating a hit and red dots indicating a miss.
          </p>
      </div>
    </div>
  );
}