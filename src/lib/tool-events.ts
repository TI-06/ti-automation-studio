import { step } from './visit';
import {isTool,type Tool} from './journey';
export {tools,isTool,type Tool} from './journey';
export const events = ['sample','result','contact'] as const;
type Action = typeof events[number];

// One result of each kind per page load. Never serialize user input or the page URL.
const sent = new Set<string>();
export function countTool(tool: Tool, action: Action) {
  if (navigator.webdriver || navigator.doNotTrack === '1' || 'globalPrivacyControl' in navigator && navigator.globalPrivacyControl) return;
  const key = tool + '/' + action;
  if (sent.has(key) || !isTool(tool) || !events.includes(action)) return;
  sent.add(key);
  // start() already records every contact link in the journey, including its source.
  if (action !== 'contact') step(action,tool);
  void fetch('/api/tool-event', {
    method:'POST', credentials:'omit', referrerPolicy:'no-referrer', keepalive:true,
    headers:{'X-Tool':tool,'X-Action':action},
  }).catch(()=>{ /* Counting must never block the tool. */ });
}
