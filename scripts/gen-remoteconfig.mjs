// Generates remoteconfig.template.json from the in-code defaults so the two never drift.
// Run: node --experimental-strip-types scripts/gen-remoteconfig.mjs
import { writeFileSync } from 'node:fs';
const { RC_DEFAULTS } = await import('../packages/shared/src/config/defaults.ts');
const desc = {
  cloud_model: 'Cloud Gemini model for T5–T9 (hybrid inCloudParams.model)',
  prompt_version: 'Prompt set version (packages/shared/src/ai/prompts)',
  pause_threshold: 'Risk (0–100) at or above which the full-page Pause card appears',
  badge_threshold: 'Risk at or above which a message gets a warning badge',
  popup_prefilter: 'Deterministic pop-up signal score that triggers on-device T2',
  scam_playbook_json: 'Scenarios, report portals, curated official help sources and the Verify allowlist',
  supported_ondevice_languages: 'Languages Gemini Nano handles on-device; others route to cloud (T7)',
  features_json: 'Feature flags (grounding, digest, telegram, ios)',
};
const parameters = {};
for (const [k, v] of Object.entries(RC_DEFAULTS)) {
  parameters[k] = {
    defaultValue: { value: String(v) },
    valueType: typeof v === 'number' ? 'NUMBER' : (String(v).trim().startsWith('{') || String(v).trim().startsWith('[')) ? 'JSON' : 'STRING',
    description: desc[k],
  };
}
writeFileSync('remoteconfig.template.json', JSON.stringify({ parameters }, null, 2) + '\n');
console.log('wrote remoteconfig.template.json with', Object.keys(parameters).length, 'parameters');
