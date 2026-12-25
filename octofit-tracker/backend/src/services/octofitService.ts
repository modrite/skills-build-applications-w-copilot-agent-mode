import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

function clientError(message: string, status = 400) {
  return Object.assign(new Error(message), { status });
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw clientError('Activity input is required');
  }

  const { userId, teamId, type, minutes } = input as {
    userId?: unknown;
    teamId?: unknown;
    type?: unknown;
    minutes?: unknown;
  };

  if (
    typeof userId !== 'string'
    || typeof teamId !== 'string'
    || typeof type !== 'string'
    || type.trim().length === 0
    || typeof minutes !== 'number'
    || !Number.isFinite(minutes)
    || minutes <= 0
  ) {
    throw clientError('userId, teamId, type, and positive minutes are required');
  }

  if (!mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(teamId)) {
    throw clientError('userId and teamId must be valid MongoDB identifiers');
  }

  const [user, team] = await Promise.all([
    User.findById(userId).lean(),
    Team.findById(teamId).lean(),
  ]);
  if (!user || !team) {
    throw clientError('User or team does not exist', 404);
  }
  if (!user.team || user.team.toString() !== team._id.toString()) {
    throw clientError('Activity team must match the user team');
  }

  const activity = await Activity.create({
    user: userId,
    team: teamId,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
  return activity.toObject();
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw clientError('Team input is required');
  }

  const { name, mascot, members } = input as {
    name?: unknown;
    mascot?: unknown;
    members?: unknown;
  };
  if (typeof name !== 'string' || name.trim().length === 0 || typeof mascot !== 'string' || mascot.trim().length === 0) {
    throw clientError('name and mascot are required');
  }

  const memberIds = members === undefined ? [] : members;
  if (!Array.isArray(memberIds) || memberIds.some((memberId) => typeof memberId !== 'string' || !mongoose.isValidObjectId(memberId))) {
    throw clientError('members must contain valid MongoDB identifiers');
  }

  const uniqueMemberIds = [...new Set(memberIds)];
  if (uniqueMemberIds.length > 0) {
    const memberCount = await User.countDocuments({ _id: { $in: uniqueMemberIds } });
    if (memberCount !== uniqueMemberIds.length) {
      throw clientError('One or more team members do not exist', 404);
    }
  }

  const team = await Team.create({
    name: name.trim(),
    mascot: mascot.trim(),
    members: uniqueMemberIds,
  });
  if (uniqueMemberIds.length > 0) {
    await Team.updateMany(
      { _id: { $ne: team._id }, members: { $in: uniqueMemberIds } },
      { $pull: { members: { $in: uniqueMemberIds } } },
    );
    await User.updateMany({ _id: { $in: uniqueMemberIds } }, { $set: { team: team._id } });
  }
  return team.toObject();
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate([
    {
      $group: {
        _id: '$team',
        totalPoints: { $sum: '$points' },
      },
    },
    { $sort: { totalPoints: -1 } },
  ]);
  if (totals.length === 0) return [];

  const teams = await Team.find(
    { _id: { $in: totals.map((entry: { _id: mongoose.Types.ObjectId }) => entry._id) } },
  ).lean();
  const teamsById = new Map(teams.map((team) => [team._id.toString(), team]));

  return totals
    .map((entry: { _id: mongoose.Types.ObjectId; totalPoints: number }) => {
      const team = teamsById.get(entry._id.toString());
      return team
        ? { teamName: team.name, totalPoints: entry.totalPoints }
        : null;
    })
    .filter((entry): entry is { teamName: string; totalPoints: number } => entry !== null)
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  if (typeof userEmail !== 'string' || userEmail.trim().length === 0) {
    throw clientError('A user email is required');
  }

  const user = await User.findOne({ email: userEmail.trim() }).lean();
  if (!user) {
    throw clientError('User does not exist', 404);
  }

  const activities = await Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(10).lean();
  const activityTypes = new Set(activities.map((activity) => activity.type.toLowerCase()));

  let focus: string;
  let reason: string;
  if (activityTypes.has('strength') || user.fitnessGoal === 'strength') {
    focus = 'strength';
    reason = 'Strength activity pattern matches this workout.';
  } else if (activityTypes.has('run') || activityTypes.has('cycle') || user.fitnessGoal === 'endurance') {
    focus = 'endurance';
    reason = 'Endurance activity or fitness goal matches this workout.';
  } else {
    focus = user.fitnessGoal || 'mobility';
    reason = 'Your fitness goal matches this workout.';
  }

  const workout = await Workout.findOne({ focus }).lean();
  if (!workout) {
    const fallback = await Workout.findOne().lean();
    if (!fallback) return [];
    return [{ ...fallback, reason }];
  }
  return [{ ...workout, reason }];
}

export { User };
