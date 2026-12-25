import { CapabilityCard } from './CapabilityCard.js';
export default function Workouts() {
  return (
    <CapabilityCard
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      endpoint="/api/workouts/suggestions/mona%40example.com"
      collection="suggestions"
      emptyMessage="No workout suggestions available."
      renderItem={(workout: { title: string; reason?: string; focus?: string }) => (
        <>{workout.title}{workout.focus ? ` - ${workout.focus}` : ''}{workout.reason ? `: ${workout.reason}` : ''}</>
      )}
    />
  );
}
