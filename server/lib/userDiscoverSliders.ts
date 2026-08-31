import { getRepository } from '@server/datasource';
import DiscoverSlider from '@server/entity/DiscoverSlider';
import UserDiscoverSlider from '@server/entity/UserDiscoverSlider';
import type { EntityManager, Repository } from 'typeorm';

const repositories = (manager?: EntityManager) => ({
  global: manager
    ? manager.getRepository(DiscoverSlider)
    : getRepository(DiscoverSlider),
  user: manager
    ? manager.getRepository(UserDiscoverSlider)
    : getRepository(UserDiscoverSlider),
});

export const getDiscoverLayout = async (
  userId: number
): Promise<(DiscoverSlider | UserDiscoverSlider)[]> => {
  const { global, user } = repositories();
  const userSliders = await user.find({
    where: { userId },
    order: { order: 'ASC' },
  });

  return userSliders.length
    ? userSliders
    : global.find({ order: { order: 'ASC' } });
};

export const ensureUserDiscoverLayout = async (
  userId: number,
  manager?: EntityManager
): Promise<{
  repository: Repository<UserDiscoverSlider>;
  existed: boolean;
}> => {
  const { global, user } = repositories(manager);
  const existingCount = await user.countBy({ userId });
  if (existingCount) {
    return { repository: user, existed: true };
  }

  const globalSliders = await global.find({ order: { order: 'ASC' } });
  await user.save(
    globalSliders.map(
      (slider) =>
        new UserDiscoverSlider({
          userId,
          sourceSliderId: slider.id,
          type: slider.type,
          order: slider.order,
          isBuiltIn: slider.isBuiltIn,
          enabled: slider.enabled,
          title: slider.title,
          data: slider.data,
        })
    )
  );

  return { repository: user, existed: false };
};

export const findUserSlider = async (
  repository: Repository<UserDiscoverSlider>,
  userId: number,
  sliderId: number,
  layoutExisted: boolean
): Promise<UserDiscoverSlider | null> =>
  repository.findOne({
    where: layoutExisted
      ? { id: sliderId, userId }
      : { sourceSliderId: sliderId, userId },
  });
