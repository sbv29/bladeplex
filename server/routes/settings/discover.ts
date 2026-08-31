import dataSource from '@server/datasource';
import UserDiscoverSlider from '@server/entity/UserDiscoverSlider';
import {
  ensureUserDiscoverLayout,
  findUserSlider,
} from '@server/lib/userDiscoverSliders';
import logger from '@server/logger';
import { Router } from 'express';

const discoverSettingRoutes = Router();

discoverSettingRoutes.post('/', async (req, res) => {
  const sliders = req.body as UserDiscoverSlider[];

  if (!req.user || !Array.isArray(sliders)) {
    return res.status(400).json({ message: 'Invalid request body.' });
  }

  await dataSource.transaction(async (manager) => {
    const { repository, existed } = await ensureUserDiscoverLayout(
      req.user!.id,
      manager
    );

    for (let x = 0; x < sliders.length; x++) {
      const slider = sliders[x];
      const existingSlider = slider.id
        ? await findUserSlider(repository, req.user!.id, slider.id, existed)
        : null;

      if (existingSlider) {
        existingSlider.enabled = slider.enabled;
        existingSlider.order = x;

        if (!existingSlider.isBuiltIn) {
          existingSlider.title = slider.title;
          existingSlider.data = slider.data;
          existingSlider.type = slider.type;
        }

        await repository.save(existingSlider);
      }
    }
  });

  return res.json(sliders);
});

discoverSettingRoutes.post('/add', async (req, res) => {
  if (!req.user) {
    return res.status(400).json({ message: 'User missing from request.' });
  }

  const slider = req.body as UserDiscoverSlider;
  const { repository } = await ensureUserDiscoverLayout(req.user.id);
  const newSlider = new UserDiscoverSlider({
    userId: req.user.id,
    isBuiltIn: false,
    data: slider.data,
    title: slider.title,
    enabled: false,
    order: -1,
    type: slider.type,
  });
  await repository.save(newSlider);

  return res.json(newSlider);
});

discoverSettingRoutes.get('/reset', async (req, res) => {
  if (!req.user) {
    return res.status(400).json({ message: 'User missing from request.' });
  }

  await dataSource
    .getRepository(UserDiscoverSlider)
    .delete({ userId: req.user.id });

  return res.status(204).send();
});

discoverSettingRoutes.put('/:sliderId', async (req, res, next) => {
  if (!req.user) {
    return res.status(400).json({ message: 'User missing from request.' });
  }

  const slider = req.body as UserDiscoverSlider;

  try {
    const { repository, existed } = await ensureUserDiscoverLayout(req.user.id);
    const existingSlider = await findUserSlider(
      repository,
      req.user.id,
      Number(req.params.sliderId),
      existed
    );

    if (!existingSlider || existingSlider.isBuiltIn) {
      throw new Error('Slider not found or cannot be updated.');
    } else {
      existingSlider.title = slider.title;
      existingSlider.data = slider.data;
      existingSlider.type = slider.type;
    }

    await repository.save(existingSlider);

    return res.status(200).json(existingSlider);
  } catch (e) {
    logger.error('Something went wrong updating a slider.', {
      label: 'API',
      errorMessage: e.message,
    });
    next({ status: 404, message: 'Slider not found or cannot be updated.' });
  }
});

discoverSettingRoutes.delete('/:sliderId', async (req, res, next) => {
  if (!req.user) {
    return res.status(400).json({ message: 'User missing from request.' });
  }

  try {
    const { repository, existed } = await ensureUserDiscoverLayout(req.user.id);
    const slider = await findUserSlider(
      repository,
      req.user.id,
      Number(req.params.sliderId),
      existed
    );

    if (!slider || slider.isBuiltIn) {
      throw new Error('Slider not found or cannot be deleted.');
    }

    await repository.remove(slider);

    return res.status(204).send();
  } catch (e) {
    logger.error('Something went wrong deleting a slider.', {
      label: 'API',
      errorMessage: e.message,
    });
    next({ status: 404, message: 'Slider not found or cannot be deleted.' });
  }
});

export default discoverSettingRoutes;
