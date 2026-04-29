// Roaster.AI — strict JSON shapes returned from the /roast edge function
export type Phase = "context" | "q1" | "q2" | "q3" | "verdict";

export type MapNode = { label: string; magnitude?: string };

export type MapUpdate = {
  decision_label?: string;
  win?: MapNode;
  real?: MapNode;
  hit?: MapNode;
  survivability?: number;
  active_node?: "win" | "real" | "hit" | null;
};

export type VerdictData = {
  verdict: "GO" | "NO-GO";
  reason: string;
  conditions: string[];
  final_sharpness: number;
};

export type RoastResponse = {
  message: string;
  phase: Phase;
  map_update: MapUpdate;
  new_weak_points: string[];
  sharpness_delta: number;
  verdict_data: VerdictData | null;
};

export type ChatMsg = { role: "user" | "assistant"; content: string };

export type RoastState = {
  decision_label?: string;
  win?: MapNode;
  real?: MapNode;
  hit?: MapNode;
  survivability: number;
  active_node: "win" | "real" | "hit" | null;
  phase: Phase;
  weak_points: string[];
  sharpness: number;
  verdict?: VerdictData;
};

export const initialRoastState: RoastState = {
  survivability: 50,
  active_node: null,
  phase: "context",
  weak_points: [],
  sharpness: 50,
};
