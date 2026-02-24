import type { RequestHandler } from './$types';
import db from '$lib/server/db';
import { generateRoute } from '$lib/server/routing';
import type { Entry } from '$lib/types';

// Fetches ALL pending entries — not just those with dest coords
const getAllPending = db.prepare<[], Entry>(`
  SELECT * FROM entries WHERE route_status = 'pending'
`);

const markGenerated = db.prepare<{ status: string; geometry: string | null; id: string }>(`
  UPDATE entries SET route_status = @status, route_geometry = @geometry WHERE id = @id
`);

export const POST: RequestHandler = async () => {
  const pending: Entry[] = getAllPending.all();
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj: object) =>
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));

      let nGenerated = 0;
      let nCleared = 0;
      let nErrors = 0;
      let processed = 0;

      for (const entry of pending) {
        // Point events and entries missing destination coords need no routing —
        // just mark them generated so they stop showing as pending.
        const needsRoute =
          entry.type === 'trip' &&
          entry.travel_mode !== 'none' &&
          entry.dest_lat != null &&
          entry.dest_lon != null &&
          entry.lat != null &&
          entry.lon != null;

        if (!needsRoute) {
          markGenerated.run({ status: 'generated', geometry: entry.route_geometry, id: entry.id });
          nCleared++;
          send({ id: entry.id, title: entry.title, status: 'cleared', reason: entry.type === 'point' ? 'point event' : 'missing coordinates' });
          processed++;
          continue;
        }

        try {
          const route = await generateRoute(entry);
          if (route) {
            markGenerated.run({ status: 'generated', geometry: JSON.stringify(route), id: entry.id });
            nGenerated++;
            send({ id: entry.id, title: entry.title, status: 'generated', travel_mode: entry.travel_mode });
          } else {
            // generateRoute returned null (shouldn't happen with fallback, but handle it)
            send({ id: entry.id, title: entry.title, status: 'error', error: 'no geometry returned' });
            nErrors++;
          }
        } catch (e: unknown) {
          nErrors++;
          send({
            id: entry.id,
            title: entry.title,
            status: 'error',
            error: e instanceof Error ? e.message : String(e),
          });
        }

        processed++;

        // 300ms throttle between OSRM calls
        if (processed < pending.length) {
          await new Promise(r => setTimeout(r, 300));
        }
      }

      send({ done: true, total: pending.length, generated: nGenerated, cleared: nCleared, errors: nErrors });
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
};
