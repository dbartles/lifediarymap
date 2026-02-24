export type EntryType = 'point' | 'trip';

export type CategoryKey =
  | 'vacation'
  | 'dwelling'
  | 'graduation'
  | 'citizenship'
  | 'new_job'
  | 'work_trip'
  | 'camping'
  | 'hiking'
  | 'road_trip'
  | 'boat'
  | 'life_event'
  | 'medical'
  | 'family'
  | 'other';

export type TravelMode =
  | 'none'
  | 'flight'
  | 'drive'
  | 'walk'
  | 'hike'
  | 'camping'
  | 'boat'
  | 'work_trip'
  | 'road_trip';

export type DatePrecision = 'day' | 'month' | 'year';

export type RouteStatus = 'pending' | 'generated' | 'manual';

export interface Entry {
  id: string;
  type: EntryType;
  title: string;
  description: string | null;
  category: CategoryKey;

  date_start: string;
  date_end: string | null;
  date_precision: DatePrecision;

  location_name: string | null;
  lat: number | null;
  lon: number | null;

  dest_name: string | null;
  dest_lat: number | null;
  dest_lon: number | null;

  travel_mode: TravelMode;
  route_geometry: string | null;
  route_status: RouteStatus;

  companions: string;
  image_paths: string;
  display_order: number;

  created_at: string;
  updated_at: string;
}

export interface ImportRow {
  type?: string;
  title?: string;
  description?: string;
  category?: string;
  travel_mode?: string;
  date_start?: string;
  date_end?: string;
  location_name?: string;
  dest_name?: string;
  companions?: string;
}

export interface AIParseEntry {
  date: string;
  date_precision: DatePrecision;
  title: string;
  location_name: string;
  dest_name?: string;
  category: CategoryKey;
  travel_mode: TravelMode;
  description: string;
  companions: string;
  confidence: 'high' | 'medium' | 'low';
  parse_note: string;
}

export interface GeoJSONLineString {
  type: 'LineString';
  coordinates: [number, number][];
}

export interface GeoJSONPoint {
  type: 'Point';
  coordinates: [number, number];
}
