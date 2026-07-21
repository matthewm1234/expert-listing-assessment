import { Router } from 'express';
import type { SuccessEnvelope } from '../../lib/http';
import { getSidebar } from './sidebar.service';
import type { SidebarDto, SidebarRepository } from './sidebar.types';

export function createSidebarRouter(repository: SidebarRepository): Router {
  const router = Router();

  router.get('/', async (_request, response) => {
    const sidebar = await getSidebar(repository);
    const payload: SuccessEnvelope<SidebarDto> = {
      data: sidebar,
      meta: { requestId: response.locals.requestId as string },
    };

    response.status(200).json(payload);
  });

  return router;
}
