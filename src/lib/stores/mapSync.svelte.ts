export const mapSync = $state({
  activeIndex: -1,
  source: 'none' as 'timeline' | 'map' | 'none',
  suppressIntersection: false,
});

export function setActiveFromMap(index: number) {
  mapSync.source = 'map';
  mapSync.suppressIntersection = true;
  mapSync.activeIndex = index;
  // Release suppression after scroll animation completes
  setTimeout(() => {
    mapSync.suppressIntersection = false;
  }, 800);
}

export function setActiveFromTimeline(index: number) {
  if (mapSync.suppressIntersection) return;
  mapSync.source = 'timeline';
  mapSync.activeIndex = index;
}
