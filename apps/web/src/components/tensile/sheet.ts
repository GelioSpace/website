// A part that changes its shape is drawn at several stages of the pull, all on one sheet.

export interface Sheet {
  columns: number;
  rows: number;
  /** One stage in the picture plane, in metres. */
  tile: { left: number; top: number; width: number; height: number };
  /** How far the machine has pulled at each stage. */
  poses: readonly number[];
}

/** Which part of the sheet to show, in stages. */
export interface Stage {
  column: number;
  row: number;
}

export const stageAt = ({ columns }: Pick<Sheet, 'columns'>, index: number): Stage => ({
  column: index % columns,
  row: Math.floor(index / columns),
});

export const steps = (from: number, to: number, count: number) =>
  Array.from({ length: count }, (_, step) => from + ((to - from) * step) / count);

/** The nearest stage, and how much longer to draw it so that the part reaches the moving frame. */
export function reaching(
  { columns, poses }: Pick<Sheet, 'columns' | 'poses'>,
  length: number,
  pulled: number,
): Stage & { longer: number } {
  const distance = (pose: number) => Math.abs(pose - pulled);
  const index = poses.reduce(
    (best, pose, at) => (distance(pose) < distance(poses[best] ?? Infinity) ? at : best),
    0,
  );
  return {
    ...stageAt({ columns }, index),
    longer: (length + pulled) / (length + (poses[index] ?? 0)),
  };
}
