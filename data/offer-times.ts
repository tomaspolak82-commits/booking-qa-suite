// Offered start times of the batches US-02-nabidka-a-obsazenost and US-04 (the grid of times), written from the rules and not read from the application:
// a grid of 30 minutes from 9:00 (opening), a 60 minute service must end by 17:00 (closing), so the last start is 16:00.
// Fifteen starts on a day with nothing occupied. The shorter lists of the test cases are written out in the tests. Label: kód.
import { gridRange } from './gap-times';

export const ALL_STARTS_60: readonly string[] = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
  '13:00',
  '13:30',
  '14:00',
  '14:30',
  '15:00',
  '15:30',
  '16:00',
];

// Batch US-04-mrizka-zacatku (interval 30), written from the rule "grid from the opening, the service must end by the closing".
// A day open 09:15-17:00 and a 60 minute service: 14 starts, the last one at 15:45 (16:15 would end after the closing). Label: kód.
export const STARTS_60_FROM_0915: readonly string[] = gridRange('09:15', '15:45');

// A 45 minute service on a day open 09:00-17:00 with nothing occupied: 15 starts, the last one at 16:00 (ends at 16:45).
export const STARTS_45_FROM_0900: readonly string[] = gridRange('09:00', '16:00');

// A day of the clock change open 00:00-24:00, a 60 minute service: the hour 02:00-03:00 of the wall clock is not offered
// (it does not exist in March, it repeats in October); 01:30 and 03:00 are. 4 + 41 = 45 starts. Label: kód (spec R-16/AK4).
export const STARTS_60_ROUND_THE_CLOCK_ON_CLOCK_CHANGE_DAY: readonly string[] = [...gridRange('00:00', '01:30'), ...gridRange('03:00', '23:00')];
