import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

type LeaderboardEntry = { teamName: string; totalPoints: number; rank: number };

async function loadLeaderboard() {
  const response = await getJson<{ leaderboard: LeaderboardEntry[] }>('/api/leaderboard');
  return response.leaderboard;
}

export default function Leaderboard() {
  return (
    <CapabilityCard
      title="Leaderboard"
      description="Compare team point totals."
      loadItems={loadLeaderboard}
      emptyMessage="No leaderboard scores yet."
      renderItem={(entry) => (
        <>#{entry.rank} {entry.teamName} - {entry.totalPoints} points</>
      )}
    />
  );
}
