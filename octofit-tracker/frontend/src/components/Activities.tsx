import { CapabilityCard } from './CapabilityCard.js';
export default function Activities() {
  return (
    <CapabilityCard
      title="Activities"
      description="Track student activity minutes and points."
      endpoint="/api/activities"
      collection="activities"
      emptyMessage="No activities yet."
      renderItem={(activity: { type: string; minutes: number; points: number }) => (
        <>{activity.type} - {activity.minutes} minutes, {activity.points} points</>
      )}
    />
  );
}
