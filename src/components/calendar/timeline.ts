import type { Task } from '../../types/task';

export function timeMinutes(time?: string): number | null {
  if (!time || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

// Tasks are points in time; use a compact 30-minute visual slot, not a duration.
export function layoutTimeline(tasks: Task[]) {
  const entries = tasks.flatMap(task => {
    const start = timeMinutes(task.dueTime);
    return start === null ? [] : [{ task, start, end: start + 30, lane: 0, lanes: 1 }];
  }).sort((a, b) => a.start - b.start || a.task.order - b.task.order);
  let group: typeof entries = [];
  let laneEnds: number[] = [];
  let groupEnd = -1;
  const finish = () => group.forEach(entry => { entry.lanes = laneEnds.length; });
  for (const entry of entries) {
    if (entry.start >= groupEnd) { finish(); group = []; laneEnds = []; }
    let lane = laneEnds.findIndex(end => end <= entry.start);
    if (lane === -1) lane = laneEnds.length;
    entry.lane = lane;
    laneEnds[lane] = entry.end;
    group.push(entry);
    groupEnd = Math.max(...laneEnds);
  }
  finish();
  return entries;
}
