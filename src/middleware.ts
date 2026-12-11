import { defineMiddleware } from 'astro:middleware';
import { CONSTRUCTION_PATH, UNDER_CONSTRUCTION } from './lib/site';

export const onRequest = defineMiddleware((context, next) => {
  if (!UNDER_CONSTRUCTION || context.url.pathname === CONSTRUCTION_PATH) return next();
  return next(CONSTRUCTION_PATH);
});
