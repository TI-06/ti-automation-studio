import type { APIRoute } from 'astro';
import { isTool, events } from '../../lib/tool-events';
export const prerender = false;

export async function record(request: Request) {
  const url = new URL(request.url);
  if (request.headers.get('origin') !== url.origin) return new Response(null,{status:403});
  const tool = request.headers.get('X-Tool') ?? '';
  const action = request.headers.get('X-Action');
  if (url.search || !isTool(tool) || !events.some(key => key === action))
    return new Response(null,{status:400});
  // A zero-length POST may still have a stream in Workers.
  if (request.body) {
    const reader = request.body.getReader();
    const {done} = await reader.read();
    if (!done) {
      void reader.cancel();
      return new Response(null,{status:400});
    }
  }
  console.log({ message:'tool_event_v1', tool, action });
  return new Response(null,{status:204,headers:{'Cache-Control':'no-store'}});
}
export const POST: APIRoute = ({request}) => record(request);
