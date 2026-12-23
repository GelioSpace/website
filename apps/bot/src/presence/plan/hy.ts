import type { Words } from './words.ts';

/**
 * Eastern Armenian puts the case on the number: 8-ին "at 8", 8-ից հետո "after 8" (հետո takes the
 * ablative), 10 րոպեից "in 10 minutes". These come from grammar references and want a native
 * speaker's check.
 */
export const armenian: Words = {
  before: ['ժամը', 'մոտավորապես', 'մոտ'],
  hourAfter: [],
  spelledHours: {
    մեկին: 1,
    երկուսին: 2,
    երեքին: 3,
    չորսին: 4,
    հինգին: 5,
    վեցին: 6,
    յոթին: 7,
    ութին: 8,
    իննին: 9,
    տասին: 10,
    տասնմեկին: 11,
    տասներկուսին: 12,
  },
  morning: ['առավոտյան'],
  afternoon: ['ցերեկը', 'կեսօրից հետո', 'երեկոյան'],
  night: ['գիշերը'],
  or: ['կամ'],
  durationBefore: [],
  durations: {},
  minuteUnits: [],
  hourUnits: [],
  minuteUnitsAlone: ['րոպեից', String.raw`րոպե\s+հետո`],
  hourUnitsAlone: ['ժամից', String.raw`ժամ\s+հետո`],
  durationsAlone: {
    [String.raw`կես\s+ժամից`]: 30,
    [String.raw`կես\s+ժամ\s+հետո`]: 30,
    [String.raw`մեկուկես\s+ժամից`]: 90,
    [String.raw`(?:մի|մեկ)\s+ժամից`]: 60,
    [String.raw`(?:մի|մեկ)\s+ժամ\s+հետո`]: 60,
  },
  hourEndings: [
    String.raw`-?\s*ից\s+հետո`,
    String.raw`-?\s*ի\s+կողմերը`,
    String.raw`-?\s*ի\s+մոտ`,
    String.raw`-?\s*ին`,
  ],
};
