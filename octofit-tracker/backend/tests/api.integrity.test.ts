import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { Activity, Team, User, Workout } from '../src/models/index.js';

let mongo: MongoMemoryServer;
const app = createApp();

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
}, 60_000);
afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});
beforeEach(async () => {
  await Promise.all([Activity.deleteMany({}), Team.deleteMany({}), User.deleteMany({}), Workout.deleteMany({})]);
});

describe('API relationship integrity', () => {
  it('rejects activities whose team does not match the user team', async () => {
    const userTeam = await Team.create({ name: 'User team', mascot: 'Mona' });
    const otherTeam = await Team.create({ name: 'Other team', mascot: 'Hubot' });
    const user = await User.create({
      name: 'Mona',
      email: 'mona@example.com',
      team: userTeam._id,
      fitnessGoal: 'endurance',
    });

    const response = await request(app).post('/api/activities').send({
      userId: user._id.toString(),
      teamId: otherTeam._id.toString(),
      type: 'run',
      minutes: 30,
    });

    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(response.status).toBeLessThan(500);
    expect(await Activity.countDocuments()).toBe(0);
  });

  it('removes moved members from their previous teams', async () => {
    const previousTeam = await Team.create({ name: 'Previous team', mascot: 'Mona', members: [] });
    const user = await User.create({
      name: 'Mona',
      email: 'mona@example.com',
      team: previousTeam._id,
      fitnessGoal: 'endurance',
    });
    await Team.updateOne({ _id: previousTeam._id }, { $addToSet: { members: user._id } });

    const response = await request(app).post('/api/teams').send({
      name: 'New team',
      mascot: 'Octocat',
      members: [user._id.toString()],
    });

    expect(response.status).toBe(201);
    const currentUser = await User.findById(user._id);
    const oldTeam = await Team.findById(previousTeam._id);
    const newTeam = await Team.findById(response.body.team._id);
    expect(currentUser?.team?.toString()).toBe(response.body.team._id);
    expect(oldTeam?.members.map((member) => member.toString())).not.toContain(user._id.toString());
    expect(newTeam?.members.map((member) => member.toString())).toContain(user._id.toString());
  });
});
