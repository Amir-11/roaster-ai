// Roaster.AI — strict JSON shapes returned from the /roast edge function
export type Phase = "context" | "q1" | "q2" | "q3" | "verdict";

export type MapNode = { label: string; magnitude?: string };

export type MapUpdate = {
  decision_label?: string | null;
  context_nodes?: string[] | null;
  win_active?: boolean | null;
  win_label?: string | null;
  win_sub_nodes?: string[] | null;
  real_active?: boolean | null;
  real_label?: string | null;
  hit_active?: boolean | null;
  hit_label?: string | null;
  gap_size?: "small" | "medium" | "large" | null;
  survivability?: "green" | "red" | null;
  weak_point_nodes?: Array<"win" | "real" | "hit" | "core"> | null;
  // legacy
  win?: MapNode;
  real?: MapNode;
  hit?: MapNode;
  active_node?: "win" | "real" | "hit" | null;
};

export type VerdictData = {
  verdict: "GO" | "NO-GO";
  reason: string;
  conditions?: string[];
  condition?: string;
  final_sharpness: number;
  fatal_flaw?: string;
  question?: string;
  all_weak_points?: string[];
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
  context_nodes: string[];
  win_active: boolean;
  win_label?: string;
  win_sub_nodes: string[];
  real_active: boolean;
  real_label?: string;
  hit_active: boolean;
  hit_label?: string;
  gap_size: "small" | "medium" | "large" | null;
  survivability: "green" | "red" | null;
  weak_point_targets: Array<"win" | "real" | "hit" | "core">;
  phase: Phase;
  weak_points: string[];
  sharpness: number;
  verdict?: VerdictData;
};

export const initialRoastState: RoastState = {
  context_nodes: [],
  win_active: false,
  win_sub_nodes: [],
  real_active: false,
  hit_active: false,
  gap_size: null,
  survivability: null,
  weak_point_targets: [],
  phase: "context",
  weak_points: [],
  sharpness: 50,
};

// Post-mortem
export type PMVerdict = "MASTERCLASS" | "DISCIPLINED LOSER" | "LUCKY IDIOT" | "COPING BAGHOLDER";
export type PostMortemResponse = {
  message: string;
  phase: "intake" | "analysis" | "diagnosis";
  diagnosis: PMVerdict | null;
  fatal_flaw: string | null;
  one_thing_to_change: string | null;
  sharpness_delta: number;
  verdict?: PMVerdict;
  sharpness?: number;
};
