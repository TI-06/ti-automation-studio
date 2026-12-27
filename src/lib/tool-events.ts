export const tools = ['excel-diff','data-cleaner','dashboard-builder','automation-diagnosis','monthly-stock','excel-health','csv-check','excel-links','schedule-demo','crew-plan','delivery-audit','order-converter','bakery-plan','stay-cleaning'] as const;
export type Tool = typeof tools[number];
export const events = ['sample','result','contact'] as const;
type Action = typeof events[number];
export function isTool(value: string): value is Tool {
  return tools.some(tool => tool === value);
}

// One result of each kind per page load. Never serialize user input or the page URL.
const sent = new Set<string>();
export function countTool(tool: Tool, action: Action) {
  if (navigator.doNotTrack === '1' || 'globalPrivacyControl' in navigator && navigator.globalPrivacyControl) return;
  const key = tool + '/' + action;
  if (sent.has(key) || !isTool(tool) || !events.includes(action)) return;
  sent.add(key);
  void fetch('/api/tool-event', {
    method:'POST', credentials:'omit', referrerPolicy:'no-referrer', keepalive:true,
    headers:{'X-Tool':tool,'X-Action':action},
  }).catch(()=>{ /* Counting must never block the tool. */ });
}
