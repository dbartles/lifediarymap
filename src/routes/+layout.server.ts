import type { LayoutServerLoad } from './$types';
import { getAllEntries } from '$lib/server/queries';
import type { Entry } from '$lib/types';

export const load: LayoutServerLoad = async () => {
  const entries: Entry[] = getAllEntries.all();
  return { entries };
};
