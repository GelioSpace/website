import { describe, expect, it } from 'vitest';

import { formatTime } from '../time.ts';
import { notToday, readPlan, tooFar } from './read.ts';

// 14:00 in Yerevan
const now = Date.parse('2026-12-19T10:00:00Z');

function read(text: string, at = now) {
  const plan = readPlan(text, at);
  if (plan === tooFar) return 'too far';
  if (plan === notToday) return 'not today';
  return [plan.arrivesAt === undefined ? undefined : formatTime(plan.arrivesAt), plan.note];
}

// People rarely write 19:00. They write "к 8", "после 21", "через час-полтора".
describe('Russian', () => {
  it.each([
    ['19:00', ['19:00', undefined]],
    ['к 20:30...', ['20:30', undefined]],
    ['к ~16:10', ['16:10', undefined]],
    ['после 19.00', ['19:00', undefined]],
    ['к 21', ['21:00', undefined]],
    ['к 21 часу, наверное', ['21:00', 'наверное']],
    ['часам к 7 чинить стол.', ['19:00', 'чинить стол.']],
    ['часов в 7, но не обещаю', ['19:00', 'но не обещаю']],
    ['после 8-9', ['20:00', undefined]],
    ['к 20-21 занести коробку', ['20:00', 'занести коробку']],
    ['в 15:30-15:45', ['15:30', undefined]],
    ['в районе 17-18', ['17:00', undefined]],
    ['в 9 утра', 'too far'],
    ['в 7 утра', 'too far'],
    ['в 3 ночи', ['03:00', undefined]],
    ['к семи и с термосом', ['19:00', 'и с термосом']],
    ['может, после девяти', ['21:00', 'может']],
    ['к полуночи дописать прошивку', ['00:00', 'дописать прошивку']],
    ['играть в шахматы к 20:00', ['20:00', 'играть в шахматы']],
    ['8', ['20:00', undefined]],
  ])('%s', (text, expected) => {
    expect(read(text)).toEqual(expected);
  });

  it.each([
    ['через час', ['15:00', undefined]],
    ['через полчаса вернуть паяльник', ['14:30', 'вернуть паяльник']],
    ['через полтора часика, не раньше', ['15:30', 'не раньше']],
    ['через часик-полтора варить чай', ['15:00', 'варить чай']],
    ['через 25 минут', ['14:25', undefined]],
    ['через 10-15 мин', ['14:10', undefined]],
    ['минут через 30 забрать детали', ['14:30', 'забрать детали']],
    ['через минут 25-35', ['14:25', undefined]],
  ])('%s', (text, expected) => {
    expect(read(text)).toEqual(expected);
  });

  it.each([
    ['в полседьмого', ['18:30', undefined]],
    ['пол восьмого паять', ['19:30', 'паять']],
    ['в половине восьмого', ['19:30', undefined]],
    ['полвосьмого утра', 'too far'],
    ['в четверть девятого', ['20:15', undefined]],
    ['в двадцать минут девятого', ['20:20', undefined]],
    ['без четверти восемь', ['19:45', undefined]],
    ['без 15 восемь, с чаем', ['19:45', 'с чаем']],
    ['без двадцати пяти девять', ['20:35', undefined]],
    ['в семь', ['19:00', undefined]],
    ['к девятнадцати', ['19:00', undefined]],
    ['в час ночи', ['01:00', undefined]],
    ['где-то в 7', ['19:00', undefined]],
    ['в 19 часов 30 минут', ['19:30', undefined]],
    ['19 30', ['19:30', undefined]],
    ['к 1930', ['19:30', undefined]],
    ['19-30 паять', ['19:30', 'паять']],
    ['к 1500 показывать схему', ['15:00', 'показывать схему']],
    ['к ~1900', ['19:00', undefined]],
    ['к 1830-1900', ['18:30', undefined]],
    ['между 16 и 17', ['16:00', undefined]],
    ['к 20ти часикам', ['20:00', undefined]],
    ['на jam к 16:30', ['16:30', 'на jam']],
    ['через два часа', ['16:00', undefined]],
    ['через пару часов', ['16:00', undefined]],
    ['часа через два', ['16:00', undefined]],
    ['через 2 с половиной часа', ['16:30', undefined]],
    ['через час и 20 минут', ['15:20', undefined]],
    ['через двадцать пять минут', ['14:25', undefined]],
    ['минут через двадцать', ['14:20', undefined]],
    ['Сегодня к 8', ['20:00', undefined]],
  ])('%s', (text, expected) => {
    expect(read(text)).toEqual(expected);
  });

  // 2026-12-19 is a Saturday.
  it.each([
    ['завтра', 'not today'],
    ['завтра к 8', 'not today'],
    ['к 8 завтра', 'not today'],
    ['паять завтра в семь', 'not today'],
    ['послезавтра', 'not today'],
    ['в воскресенье к 16', 'not today'],
    ['в субботу к 16', ['16:00', 'в субботу']],
    ['к 8, завтра экзамен', ['20:00', 'завтра экзамен']],
    ['доделать к субботе', [undefined, 'доделать к субботе']],
  ])('%s', (text, expected) => {
    expect(read(text)).toEqual(expected);
  });

  it.each([
    'принести два паяльника',
    'принести проводов 5',
    'в 2026 году',
    'на 2 часа 30 минут',
    'буду два часа',
    'забрать 20 30-ваттных ламп',
    'собрать полку',
    'без пяти деталей',
  ])('leaves the note alone: %s', (text) => {
    expect(read(text)).toEqual([undefined, text]);
  });

  it('takes a bare hour as the nearer of its two times ahead', () => {
    expect(read('к 8', Date.parse('2026-12-19T03:00:00Z'))).toEqual(['08:00', undefined]); // at 7
    expect(read('к 8', Date.parse('2026-12-19T05:00:00Z'))).toEqual(['20:00', undefined]); // at 9
    expect(read('к 1', Date.parse('2026-12-19T16:00:00Z'))).toEqual(['01:00', undefined]); // at 20
  });

  it('keeps numbers that are not a time in the note', () => {
    expect(read('принести 3д модель')).toEqual([undefined, 'принести 3д модель']);
    expect(read('на 2 часа, паять')).toEqual([undefined, 'на 2 часа, паять']);
    expect(read('паять и печатать')).toEqual([undefined, 'паять и печатать']);
  });

  it('takes plans only until five in the morning', () => {
    const evening = Date.parse('2026-12-19T16:30:00Z'); // 20:30
    expect(read('к 8', evening)).toBe('too far');
    expect(read('14:00', evening)).toBe('too far');
    expect(read('через 10 часов', evening)).toBe('too far');
    expect(read('к 1', evening)).toEqual(['01:00', undefined]);
  });

  it('takes a plan made after midnight for the day that has begun', () => {
    const night = Date.parse('2026-12-18T20:10:00Z'); // 00:10
    expect(read('около 20:00', night)).toEqual(['20:00', undefined]);
    expect(read('в 7 утра', night)).toEqual(['07:00', undefined]);
    expect(read('полвосьмого утра', night)).toEqual(['07:30', undefined]);
    expect(read('00:05', night)).toBe('too far');
  });

  it('refuses a clock time that has just passed', () => {
    expect(read('13:00')).toBe('too far');
  });

  it('shortens a long note', () => {
    const plan = readPlan(`к 20 ${'паять '.repeat(30)}`, now);
    if (plan === tooFar || plan === notToday) throw new Error('Not read as a time today');
    expect(plan.note).toHaveLength(60);
    expect(plan.note?.endsWith('…')).toBe(true);
  });
});
