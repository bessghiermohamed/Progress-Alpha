/**
 * Progress Alpha — Cloud Automation Worker
 * Free-tier Cloudflare Worker: stores PROGRES *session tokens only* (never passwords),
 * encrypted at rest, and runs meal auto-booking + grade monitoring on a cron trigger
 * even when the student's phone is switched off. Push goes through FCM v1.
 *
 * Platform-agnostic modules live in ./core and are unit-tested under Node (see test/).
 */
import { handleRequest, runScheduled } from './core/router.js';

export default {
  async fetch(request, env, ctx) {
    return handleRequest(request, env, ctx);
  },
  async scheduled(controller, env, ctx) {
    await runScheduled(env, ctx, controller);
  }
};
