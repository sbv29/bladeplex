import assert from 'node:assert/strict';
import { before, beforeEach, describe, it } from 'node:test';

import { DiscoverSliderType } from '@server/constants/discover';
import { getRepository } from '@server/datasource';
import DiscoverSlider from '@server/entity/DiscoverSlider';
import { User } from '@server/entity/User';
import UserDiscoverSlider from '@server/entity/UserDiscoverSlider';
import { Permission } from '@server/lib/permissions';
import { getDiscoverLayout } from '@server/lib/userDiscoverSliders';
import { checkUser, isAuthenticated } from '@server/middleware/auth';
import authRoutes from '@server/routes/auth';
import discoverSettingRoutes from '@server/routes/settings/discover';
import { setupTestDb } from '@server/test/db';
import type { Express } from 'express';
import express from 'express';
import session from 'express-session';
import request from 'supertest';

let app: Express;

setupTestDb();

before(() => {
  app = express();
  app.use(express.json());
  app.use(
    session({
      secret: 'test-secret',
      resave: false,
      saveUninitialized: false,
    })
  );
  app.use(checkUser);
  app.use('/auth', authRoutes);
  app.get('/settings/discover', isAuthenticated(), async (req, res) =>
    res.json(await getDiscoverLayout(req.user!.id))
  );
  app.use(
    '/settings/discover',
    isAuthenticated(Permission.MANAGE_DISCOVER),
    discoverSettingRoutes
  );
});

beforeEach(async () => {
  await getRepository(UserDiscoverSlider).clear();
  await getRepository(DiscoverSlider).clear();
  await getRepository(DiscoverSlider).save([
    new DiscoverSlider({
      type: DiscoverSliderType.TRENDING,
      order: 0,
      isBuiltIn: true,
      enabled: true,
    }),
    new DiscoverSlider({
      type: DiscoverSliderType.POPULAR_MOVIES,
      order: 1,
      isBuiltIn: true,
      enabled: true,
    }),
  ]);
  await getRepository(User).update(
    { email: 'friend@seerr.dev' },
    { permissions: Permission.REQUEST | Permission.MANAGE_DISCOVER }
  );
});

const loginAs = async (email: string) => {
  const agent = request.agent(app);
  const response = await agent
    .post('/auth/local')
    .send({ email, password: 'test1234' });
  assert.equal(response.status, 200);
  return agent;
};

describe('per-user Discover settings routes', () => {
  it('applies edits and resets only to the acting user', async () => {
    const admin = await loginAs('admin@seerr.dev');
    const friend = await loginAs('friend@seerr.dev');
    const original = await admin.get('/settings/discover');
    const edited = [...original.body].reverse();
    edited[0].enabled = false;

    assert.equal(
      (await admin.post('/settings/discover').send(edited)).status,
      200
    );

    const adminLayout = await admin.get('/settings/discover');
    const friendLayout = await friend.get('/settings/discover');
    assert.equal(adminLayout.body[0].type, DiscoverSliderType.POPULAR_MOVIES);
    assert.equal(adminLayout.body[0].enabled, false);
    assert.equal(friendLayout.body[0].type, DiscoverSliderType.TRENDING);
    assert.equal(friendLayout.body[0].enabled, true);

    assert.equal((await admin.get('/settings/discover/reset')).status, 204);
    const resetAdminLayout = await admin.get('/settings/discover');
    assert.equal(resetAdminLayout.body[0].type, DiscoverSliderType.TRENDING);
    assert.equal(resetAdminLayout.body[0].enabled, true);
  });
});
