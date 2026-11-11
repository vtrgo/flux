import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const yamlPath = path.resolve(__dirname, '../src/content/training_script.yaml');
const jsonPath = path.resolve(__dirname, '../src/content/training_script.json');

try {
  if (!fs.existsSync(yamlPath)) {
    console.error(`[sync-training] Error: YAML file not found at ${yamlPath}`);
    process.exit(1);
  }

  const rawYaml = fs.readFileSync(yamlPath, 'utf8');
  const parsedData = parse(rawYaml);

  // Validate basic schema integrity
  if (!parsedData || !parsedData.tracks) {
    throw new Error('Invalid training script structure: missing "tracks" root key.');
  }

  const outputContent = JSON.stringify(parsedData, null, 2);
  fs.writeFileSync(jsonPath, outputContent, 'utf8');
  console.log(`[sync-training] Successfully compiled ${path.basename(yamlPath)} -> ${path.basename(jsonPath)}`);
} catch (error) {
  console.error('[sync-training] Failed to parse and sync training script:', error.message);
  process.exit(1);
}
