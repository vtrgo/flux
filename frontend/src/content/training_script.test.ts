import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';

describe('training_script.yaml Schema Validation', () => {
  const yamlPath = path.resolve(__dirname, 'training_script.yaml');

  it('exists and is valid YAML syntax', () => {
    expect(fs.existsSync(yamlPath)).toBe(true);
    const rawContent = fs.readFileSync(yamlPath, 'utf8');
    const parsed = parse(rawContent);

    expect(parsed).toBeDefined();
    expect(typeof parsed).toBe('object');
    expect(parsed.version).toBeDefined();
    expect(parsed.tracks).toBeDefined();
  });

  it('contains the first_run_tour track with required step fields', () => {
    const rawContent = fs.readFileSync(yamlPath, 'utf8');
    const parsed = parse(rawContent);

    const firstRunTour = parsed.tracks?.first_run_tour;
    expect(firstRunTour).toBeDefined();
    expect(firstRunTour.id).toBe('first_run_tour');
    expect(firstRunTour.steps).toBeInstanceOf(Array);
    expect(firstRunTour.steps.length).toBeGreaterThan(0);

    for (const step of firstRunTour.steps) {
      expect(step.id).toBeDefined();
      expect(typeof step.id).toBe('string');
      expect(step.title).toBeDefined();
      expect(typeof step.title).toBe('string');
      expect(step.message).toBeDefined();
      expect(typeof step.message).toBe('string');
    }
  });

  it('contains the tom_first_run_tour track with 3 orientation steps and 3 showcase ports', () => {
    const rawContent = fs.readFileSync(yamlPath, 'utf8');
    const parsed = parse(rawContent);

    const tomTour = parsed.tracks?.tom_first_run_tour;
    expect(tomTour).toBeDefined();
    expect(tomTour.id).toBe('tom_first_run_tour');
    expect(tomTour.steps).toBeInstanceOf(Array);
    expect(tomTour.steps).toHaveLength(6);
    expect(tomTour.steps[0].title).toContain('{USER_NAME}');
    expect(tomTour.steps[2].transition_label).toBe('Start Working');
    expect(tomTour.steps[3].showcase_port).toBe(8081);
    expect(tomTour.steps[4].showcase_port).toBe(8082);
    expect(tomTour.steps[5].showcase_port).toBe(8083);
  });
});
