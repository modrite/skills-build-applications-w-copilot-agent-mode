import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

type WorkoutSuggestion = { title: string; reason?: string; focus?: string };

async function loadWorkoutSuggestions() {
  const response = await getJson<{ suggestions: WorkoutSuggestion[] }>(
    '/api/workouts/suggestions/mona%40example.com',
  );
  return response.suggestions;
}

export default function Workouts() {
  return (
    <CapabilityCard
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      loadItems={loadWorkoutSuggestions}
      emptyMessage="No workout suggestions available."
      renderItem={(workout) => (
        <>{workout.title}{workout.focus ? ` - ${workout.focus}` : ''}{workout.reason ? `: ${workout.reason}` : ''}</>
      )}
    />
  );
}
