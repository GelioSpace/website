import { describe, expect, it } from 'vitest';

import { formatTime } from '../time.ts';
import { readPlan, tooFar } from './read.ts';

// 14:00 in Yerevan
const now = Date.parse('2026-12-19T10:00:00Z');

function read(text: string, at = now) {
  const plan = readPlan(text, at);
  if (plan === tooFar) return 'too far';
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
    ['в 7 утра', ['07:00', undefined]],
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

  it('refuses a clock time that has just passed', () => {
    expect(read('13:00')).toBe('too far');
  });

  it('shortens a long note', () => {
    const plan = readPlan(`к 20 ${'паять '.repeat(30)}`, now);
    if (plan === tooFar) throw new Error('Read as too far');
    expect(plan.note).toHaveLength(60);
    expect(plan.note?.endsWith('…')).toBe(true);
  });
});
