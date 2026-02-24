import db from './db';
import type { Entry } from '$lib/types';

export const getAllEntries = db.prepare<[], Entry>(`
  SELECT * FROM entries ORDER BY date_start ASC, display_order ASC
`);

export const getEntryById = db.prepare<[string], Entry>(`
  SELECT * FROM entries WHERE id = ?
`);

export const insertEntry = db.prepare(`
  INSERT INTO entries (
    id, type, title, description, category,
    date_start, date_end, date_precision,
    location_name, lat, lon,
    dest_name, dest_lat, dest_lon,
    travel_mode, route_geometry, route_status,
    companions, image_paths, display_order
  ) VALUES (
    @id, @type, @title, @description, @category,
    @date_start, @date_end, @date_precision,
    @location_name, @lat, @lon,
    @dest_name, @dest_lat, @dest_lon,
    @travel_mode, @route_geometry, @route_status,
    @companions, @image_paths, @display_order
  )
`);

export const updateEntry = db.prepare(`
  UPDATE entries SET
    type = @type,
    title = @title,
    description = @description,
    category = @category,
    date_start = @date_start,
    date_end = @date_end,
    date_precision = @date_precision,
    location_name = @location_name,
    lat = @lat,
    lon = @lon,
    dest_name = @dest_name,
    dest_lat = @dest_lat,
    dest_lon = @dest_lon,
    travel_mode = @travel_mode,
    route_geometry = @route_geometry,
    route_status = @route_status,
    companions = @companions,
    image_paths = @image_paths,
    display_order = @display_order
  WHERE id = @id
`);

export const deleteEntry = db.prepare<[string]>(`
  DELETE FROM entries WHERE id = ?
`);

export const getPendingRoutes = db.prepare<[], Entry>(`
  SELECT * FROM entries
  WHERE route_status = 'pending'
    AND travel_mode != 'none'
    AND dest_lat IS NOT NULL
    AND dest_lon IS NOT NULL
`);

export const updateRouteGeometry = db.prepare<{ route_geometry: string; route_status: string; id: string }>(`
  UPDATE entries SET route_geometry = @route_geometry, route_status = @route_status WHERE id = @id
`);

export const getRouteStats = db.prepare<[], { pending: number; generated: number; manual: number }>(`
  SELECT
    SUM(CASE WHEN route_status = 'pending' THEN 1 ELSE 0 END) as pending,
    SUM(CASE WHEN route_status = 'generated' THEN 1 ELSE 0 END) as generated,
    SUM(CASE WHEN route_status = 'manual' THEN 1 ELSE 0 END) as manual
  FROM entries
`);

export const getStats = db.prepare<[], { total: number; pending: number; generated: number; manual: number }>(`
  SELECT
    COUNT(*) as total,
    SUM(CASE WHEN route_status = 'pending' THEN 1 ELSE 0 END) as pending,
    SUM(CASE WHEN route_status = 'generated' THEN 1 ELSE 0 END) as generated,
    SUM(CASE WHEN route_status = 'manual' THEN 1 ELSE 0 END) as manual
  FROM entries
`);

export const getEntriesPaginated = db.prepare<[number, number], Entry>(`
  SELECT * FROM entries ORDER BY date_start ASC, display_order ASC LIMIT ? OFFSET ?
`);

export const countEntries = db.prepare<[], { count: number }>(`
  SELECT COUNT(*) as count FROM entries
`);
