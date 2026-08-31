import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';

import { DiscoverSliderType } from '@server/constants/discover';
import { getRepository } from '@server/datasource';
import DiscoverSlider from '@server/entity/DiscoverSlider';
import UserDiscoverSlider from '@server/entity/UserDiscoverSlider';
import {
  ensureUserDiscoverLayout,
  getDiscoverLayout,
} from '@server/lib/userDiscoverSliders';
import { setupTestDb } from '@server/test/db';

setupTestDb();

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
});

describe('user Discover layouts', () => {
  it("keeps one user's changes isolated from every other user", async () => {
    const { repository } = await ensureUserDiscoverLayout(1);
    const adminTrending = await repository.findOneByOrFail({
      userId: 1,
      type: DiscoverSliderType.TRENDING,
    });
    adminTrending.enabled = false;
    adminTrending.order = 1;
    await repository.save(adminTrending);

    const adminLayout = await getDiscoverLayout(1);
    const friendLayout = await getDiscoverLayout(2);

    assert.equal(
      adminLayout.find((slider) => slider.type === DiscoverSliderType.TRENDING)
        ?.enabled,
      false
    );
    assert.equal(
      friendLayout.find((slider) => slider.type === DiscoverSliderType.TRENDING)
        ?.enabled,
      true
    );
    assert.equal(await repository.countBy({ userId: 2 }), 0);
  });

  it('falls back to the global default after only that user resets', async () => {
    const { repository } = await ensureUserDiscoverLayout(1);
    const slider = await repository.findOneByOrFail({
      userId: 1,
      type: DiscoverSliderType.TRENDING,
    });
    slider.enabled = false;
    await repository.save(slider);

    await repository.delete({ userId: 1 });
    const resetLayout = await getDiscoverLayout(1);

    assert.equal(resetLayout[0].enabled, true);
    assert.equal(await repository.countBy({ userId: 1 }), 0);
  });
});
