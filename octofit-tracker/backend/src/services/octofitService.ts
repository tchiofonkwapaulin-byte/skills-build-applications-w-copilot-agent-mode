import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(_input: unknown) {
  if (!isRecord(_input)) throw httpError(400, 'Activity input is required');
  const { userId, teamId, type, minutes } = _input;
  if (
    typeof userId !== 'string' ||
    typeof teamId !== 'string' ||
    typeof type !== 'string' ||
    typeof minutes !== 'number' ||
    !Number.isFinite(minutes) ||
    minutes < 1 ||
    !mongoose.isValidObjectId(userId) ||
    !mongoose.isValidObjectId(teamId)
  ) {
    throw httpError(400, 'Invalid activity input');
  }
  const [user, team] = await Promise.all([
    User.findById(userId).lean(),
    Team.findById(teamId).lean(),
  ]);
  if (!user || !team) throw httpError(400, 'User or team does not exist');
  return Activity.create({
    user: userId,
    team: teamId,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(_input: unknown) {
  if (!isRecord(_input) || typeof _input.name !== 'string' || !_input.name.trim()) {
    throw httpError(400, 'Team name is required');
  }
  const mascot = typeof _input.mascot === 'string' ? _input.mascot.trim() : '';
  if (!mascot) throw httpError(400, 'Team mascot is required');
  const memberIds = Array.isArray(_input.members)
    ? _input.members.filter((id): id is string => typeof id === 'string' && mongoose.isValidObjectId(id))
    : [];
  const members = memberIds.length ? await User.find({ _id: { $in: memberIds } }).distinct('_id') : [];
  return Team.create({ name: _input.name.trim(), mascot, members });
}

export async function getLeaderboard() {
  const teams = await Team.find().lean();
  const activities = await Activity.find().lean();
  const totals = new Map<string, number>();
  for (const activity of activities) {
    const teamId = activity.team?.toString();
    if (teamId) totals.set(teamId, (totals.get(teamId) ?? 0) + activity.points);
  }
  return teams
    .map((team) => ({
      teamName: team.name,
      totalPoints: totals.get(team._id.toString()) ?? 0,
    }))
    .filter((entry) => entry.totalPoints > 0)
    .sort((a, b) => b.totalPoints - a.totalPoints || a.teamName.localeCompare(b.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(_userEmail: string) {
  const user = await User.findOne({ email: _userEmail.trim().toLowerCase() }).lean();
  if (!user) throw httpError(404, 'User not found');
  const recentActivities = await Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(5).lean();
  const activityTypes = recentActivities.map((activity) => activity.type);
  const activityFocuses = activityTypes.map((type) =>
    ['run', 'walk', 'cycle', 'cardio', 'endurance'].includes(type.toLowerCase()) ? 'endurance' : type.toLowerCase(),
  );
  const candidateFocuses = [user.fitnessGoal, ...activityFocuses].filter(Boolean);
  const workouts = await Workout.find().lean();
  const matched = candidateFocuses
    .map((focus) => workouts.find((workout) => workout.focus.toLowerCase() === focus.toLowerCase()))
    .find((workout) => workout !== undefined);
  if (!matched) return [];
  const recentType = activityTypes[0];
  const reason = recentType
    ? `Recommended after recent ${recentType} activity to support ${user.fitnessGoal} goals`
    : `Recommended to support ${user.fitnessGoal} goals`;
  return [{ ...matched, reason }];
}

export { User };
