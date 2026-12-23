export interface MethodInfo {
  /** Factory name on adhan's `CalculationMethod`. */
  readonly adhan:
    | 'Karachi'
    | 'MuslimWorldLeague'
    | 'UmmAlQura'
    | 'Egyptian'
    | 'NorthAmerica'
    | 'Dubai'
    | 'Qatar'
    | 'Kuwait'
    | 'Singapore'
    | 'Turkey'
    | 'Tehran'
    | 'MoonsightingCommittee';
  readonly name: string;
}

export const METHODS = {
  Karachi: { adhan: 'Karachi', name: 'University of Islamic Sciences, Karachi' },
  MWL: { adhan: 'MuslimWorldLeague', name: 'Muslim World League' },
  UmmAlQura: { adhan: 'UmmAlQura', name: 'Umm al-Qura University, Makkah' },
  Egyptian: { adhan: 'Egyptian', name: 'Egyptian General Authority of Survey' },
  ISNA: { adhan: 'NorthAmerica', name: 'Islamic Society of North America (ISNA)' },
  Dubai: { adhan: 'Dubai', name: 'Dubai (UAE)' },
  Qatar: { adhan: 'Qatar', name: 'Qatar' },
  Kuwait: { adhan: 'Kuwait', name: 'Kuwait' },
  Singapore: { adhan: 'Singapore', name: 'Singapore' },
  Turkey: { adhan: 'Turkey', name: 'Diyanet, Turkey (approximation)' },
  Tehran: { adhan: 'Tehran', name: 'Institute of Geophysics, University of Tehran' },
  Moonsighting: { adhan: 'MoonsightingCommittee', name: 'Moonsighting Committee Worldwide' },
} as const satisfies Record<string, MethodInfo>;

export type MethodId = keyof typeof METHODS;

export const METHOD_IDS = Object.keys(METHODS) as MethodId[];

export const DEFAULT_METHOD: MethodId = 'Karachi';
