export interface TrainingStep {
  id: string;
  badge?: string;
  title: string;
  headline?: string;
  message: string;
  action_hint?: string;
  target_route?: string;
  target_selector?: string;
  showcase_port?: number;
  transition_label?: string;
}

export interface TrainingTrack {
  id: string;
  title: string;
  description?: string;
  steps: TrainingStep[];
}

export interface TrainingScript {
  version: string;
  tracks: Record<string, TrainingTrack>;
}
