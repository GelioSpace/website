import door from '@/images/walk/door.webp';
import gate from '@/images/walk/gate.webp';
import shed from '@/images/walk/shed.webp';
import trailer from '@/images/walk/trailer.webp';
import wall from '@/images/walk/wall.webp';
import yard from '@/images/walk/yard.webp';

import { shots } from './shots';

const images = { gate, shed, wall, trailer, yard, door };

export const photos = shots.map((shot) => ({ ...shot, src: images[shot.id] }));
