// Offered start times of the batch US-04-mezery-mezi-masazemi, written from the rules and not read from the application:
// the grid is 30 minutes from the opening, so a list of the test case is "from the first offered start to the last" in steps
// of the grid. The lists with a hole (a neighbour in the middle of the day) are put together from two such ranges in the
// tests. Label: kód (the grid is R-03; the pauses are R-02).
const minutesOf = (time: string): number => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const timeOf = (minutes: number): string => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

// Every start of the grid from `first` to `last` (both included), "HH:MM". A `last` that is before `first`, or that the grid
// does not reach, is an error: a wrong expected list must not be written silently.
export function gridRange(first: string, last: string, stepMinutes = 30): string[] {
  const span = minutesOf(last) - minutesOf(first);
  if (span < 0 || span % stepMinutes !== 0) throw new Error(`the grid of ${stepMinutes} minutes does not lead from ${first} to ${last}`);
  const times: string[] = [];
  for (let minutes = minutesOf(first); minutes <= minutesOf(last); minutes += stepMinutes) times.push(timeOf(minutes));
  return times;
}

// A service of 60 minutes on a day open from 00:00 to 24:00 (TC-04-15, TC-04-16): 47 starts, the last one at 23:00.
export const ALL_STARTS_60_ROUND_THE_CLOCK: readonly string[] = gridRange('00:00', '23:00');
