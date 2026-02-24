import type { CategoryKey, TravelMode } from './types';

export interface CategoryDef {
  label: string;
  icon: string;
  color: string;
  travelHint: TravelMode;
}

export const CATEGORIES: Record<CategoryKey, CategoryDef> = {
  vacation:    { label: 'Vacation',        icon: 'Plane',         color: '#00ff9f', travelHint: 'flight'    },
  dwelling:    { label: 'Dwelling Place',  icon: 'House',         color: '#00cc7a', travelHint: 'none'      },
  graduation:  { label: 'Graduation',      icon: 'GraduationCap', color: '#00ff9f', travelHint: 'none'      },
  citizenship: { label: 'Citizenship',     icon: 'Flag',          color: '#00ff9f', travelHint: 'none'      },
  new_job:     { label: 'New Job',         icon: 'Briefcase',     color: '#00cc7a', travelHint: 'none'      },
  work_trip:   { label: 'Work Trip',       icon: 'Building2',     color: '#009955', travelHint: 'flight'    },
  camping:     { label: 'Camping Trip',    icon: 'Tent',          color: '#00aa66', travelHint: 'drive'     },
  hiking:      { label: 'Hiking Trip',     icon: 'Footprints',    color: '#00bb77', travelHint: 'walk'      },
  road_trip:   { label: 'Road Trip',       icon: 'Car',           color: '#00dd88', travelHint: 'drive'     },
  boat:        { label: 'Boat / Cruise',   icon: 'Ship',          color: '#00eeff', travelHint: 'boat'      },
  life_event:  { label: 'Life Event',      icon: 'Star',          color: '#ffff00', travelHint: 'none'      },
  medical:     { label: 'Medical',         icon: 'HeartPulse',    color: '#ff6666', travelHint: 'none'      },
  family:      { label: 'Family Event',    icon: 'Users',         color: '#cc99ff', travelHint: 'none'      },
  other:       { label: 'Other',           icon: 'CircleDot',     color: '#00cc00', travelHint: 'none'      },
} as const;

export const TRAVEL_MODE_LABELS: Record<string, string> = {
  none:      'None',
  flight:    'Flight',
  drive:     'Drive',
  walk:      'Walk',
  hike:      'Hike',
  camping:   'Camping',
  boat:      'Boat',
  work_trip: 'Work Trip',
  road_trip: 'Road Trip',
};
