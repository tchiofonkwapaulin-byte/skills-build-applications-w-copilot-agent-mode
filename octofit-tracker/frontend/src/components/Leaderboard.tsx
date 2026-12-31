import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type LeaderboardEntry = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const [entries, setEntries] = useState<LeaderboardEntry[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    getJson<{ leaderboard: LeaderboardEntry[] }>('/api/leaderboard')
      .then((data) => setEntries(data.leaderboard))
      .catch((requestError: unknown) => setError(requestError instanceof Error ? requestError.message : 'Unable to load leaderboard'));
  }, []);

  return (
    <section>
      <h2>Leaderboard</h2>
      {error ? <div role="alert">Unable to load leaderboard: {error}</div>
        : entries === null ? <p role="status">Loading leaderboard...</p>
        : entries.length === 0 ? <p>No leaderboard rankings found.</p>
        : <ol>{entries.map((entry) => (
          <li key={entry.teamName}>{entry.teamName}: {entry.totalPoints} points</li>
        ))}</ol>}
    </section>
  );
}
