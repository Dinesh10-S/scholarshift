import 'dotenv/config';
import { runConfiguredSourceChecks } from '../services/monitorService.js';

const intervalMinutes = Math.max(15, Number(process.env.MONITOR_INTERVAL_MINUTES || 60));
let running = false;

async function runOnce() {
  if (running) return;
  running = true;
  try {
    const result = await runConfiguredSourceChecks();
    console.log('[ScholarShift monitor]', JSON.stringify(result));
  } catch (error) {
    console.error('[ScholarShift monitor] check failed:', error.message);
  } finally { running = false; }
}

console.log(`ScholarShift monitoring worker started. Interval: ${intervalMinutes} minutes.`);
await runOnce();
setInterval(runOnce, intervalMinutes * 60 * 1000);
