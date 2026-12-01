import {
  dateKeyInTimeZone,
  daysBetweenKeys,
  endOfWeekKey,
  startOfWeekKey,
  todayKey,
  weeksOfMonth,
} from './dates.js';

export function round1(value) {
  return Math.round(value * 10) / 10;
}

export function computeEffectiveTarget(habit, weekStartKey, timeZone = 'Asia/Jakarta') {
  const weekStart = startOfWeekKey(weekStartKey);
  const weekEnd = endOfWeekKey(weekStart);
  const creationKey = dateKeyInTimeZone(habit.createdAt, timeZone);

  if (creationKey > weekEnd) return 0;
  if (creationKey >= weekStart) {
    return Math.min(habit.weeklyTarget, daysBetweenKeys(creationKey, weekEnd) + 1);
  }
  return habit.weeklyTarget;
}

function countUniqueCheckIns(habitId, logs, startKey, endKey) {
  const dates = new Set();
  for (const log of logs) {
    if (log.habitId === habitId && log.logDate >= startKey && log.logDate <= endKey) {
      dates.add(log.logDate);
    }
  }
  return dates.size;
}

export function computeHabitWeekScore(habit, weekStartKey, logs = [], timeZone = 'Asia/Jakarta') {
  const weekStart = startOfWeekKey(weekStartKey);
  const weekEnd = endOfWeekKey(weekStart);
  const effectiveTarget = computeEffectiveTarget(habit, weekStart, timeZone);
  if (effectiveTarget === 0) return null;

  const checkIns = countUniqueCheckIns(habit.id, logs, weekStart, weekEnd);
  return round1(Math.min(100, (checkIns / effectiveTarget) * 100));
}

export function computeOverallWeekScore(
  habits = [],
  logs = [],
  weekStartKey,
  timeZone = 'Asia/Jakarta',
) {
  const weekStart = startOfWeekKey(weekStartKey);
  let total = 0;
  let eligible = 0;

  for (const habit of habits) {
    if (habit.isArchived) continue;
    const score = computeHabitWeekScore(habit, weekStart, logs, timeZone);
    if (score === null) continue;
    total += score;
    eligible += 1;
  }

  return eligible === 0 ? null : round1(total / eligible);
}

function average(scores) {
  if (scores.length === 0) return null;
  let total = 0;
  for (const score of scores) total += score;
  return round1(total / scores.length);
}

export function computeMonthlyScore(
  habits = [],
  logs = [],
  monthKey,
  timeZone = 'Asia/Jakarta',
  today = todayKey(timeZone),
) {
  const currentWeekStart = startOfWeekKey(today);
  const scores = [];

  for (const weekStart of weeksOfMonth(monthKey)) {
    if (weekStart > currentWeekStart) continue;
    const score = computeOverallWeekScore(habits, logs, weekStart, timeZone);
    if (score !== null) scores.push(score);
  }
  return average(scores);
}

export function computeHabitMonthScore(
  habit,
  monthKey,
  logs = [],
  timeZone = 'Asia/Jakarta',
  today = todayKey(timeZone),
) {
  const currentWeekStart = startOfWeekKey(today);
  const scores = [];

  for (const weekStart of weeksOfMonth(monthKey)) {
    if (weekStart > currentWeekStart) continue;
    const score = computeHabitWeekScore(habit, weekStart, logs, timeZone);
    if (score !== null) scores.push(score);
  }
  return average(scores);
}

export function computeDelta(currentScore, previousScore) {
  if (currentScore === null || previousScore === null) return null;
  return round1(currentScore - previousScore);
}
