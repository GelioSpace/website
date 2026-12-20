import {
  Coffee,
  CookingPot,
  Cpu,
  CupSoda,
  Drill,
  Droplet,
  Factory,
  Fan,
  Faucet,
  Flame,
  FlameKindling,
  Gauge,
  Hammer,
  Microwave,
  MoveVertical,
  Pin,
  PlugZap,
  RulerDimensionLine,
  Scale,
  Scissors,
  Search,
  Shirt,
  Spool,
  Thermometer,
  Timer,
  Toilet,
  TreePine,
  UnfoldVertical,
  Wind,
  Zap,
} from 'lucide-react';
import { useTranslations } from 'next-intl';

import hangarExtractor from '@/images/inventory/hangar/extractor.webp';
import hangarRugs from '@/images/inventory/hangar/rugs.webp';
import toilet from '@/images/inventory/hangar/toilet.webp';
import hangarWide from '@/images/inventory/hangar/wide.webp';
import hoistHook from '@/images/inventory/hoist/hook.webp';
import hoistJeep from '@/images/inventory/hoist/jeep.webp';
import hoistPlate from '@/images/inventory/hoist/plate.webp';
import espresso from '@/images/inventory/kitchen/espresso.webp';
import kitchen from '@/images/inventory/kitchen/whole.webp';
import laser from '@/images/inventory/laser.webp';
import printer from '@/images/inventory/printer.webp';
import resin from '@/images/inventory/resin.webp';
import sewingNeedle from '@/images/inventory/sewing/needle.webp';
import overlocker from '@/images/inventory/sewing/overlocker.webp';
import pfaff from '@/images/inventory/sewing/pfaff.webp';
import soldering from '@/images/inventory/soldering.webp';
import tensilePump from '@/images/inventory/tensile/pump.webp';
import tensileWhole from '@/images/inventory/tensile/whole.webp';
import ultrasonicBasket from '@/images/inventory/ultrasonic/basket.webp';
import ultrasonicFront from '@/images/inventory/ultrasonic/front.webp';
import commonDoor from '@/images/inventory/upstairs/common.webp';
import rentedDoor from '@/images/inventory/upstairs/rented.webp';
import aluminium from '@/images/inventory/welding/aluminium.webp';
import weldingMachine from '@/images/inventory/welding/machine.webp';
import torch from '@/images/inventory/welding/torch.webp';
import workbench from '@/images/inventory/workshop/bench.webp';
import toolCorner from '@/images/inventory/workshop/corner.webp';
import scales from '@/images/inventory/workshop/scales.webp';
import vacuum from '@/images/inventory/workshop/vacuum.webp';
import yardBooth from '@/images/inventory/yard/booth.webp';
import yardGarden from '@/images/inventory/yard/garden.webp';
import yardRamp from '@/images/inventory/yard/ramp.webp';
import yardTrees from '@/images/inventory/yard/trees.webp';

import type { Item } from './item';
import { linkTags } from './links';

/** A room is described the same way as the things in it. */
interface Room extends Item {
  items: Item[];
}

export function useRooms(): Room[] {
  const t = useTranslations();

  return [
    {
      id: 'downstairs',
      name: t('Inventory.downstairs.name'),
      specs: [
        { icon: RulerDimensionLine, text: t('Inventory.downstairs.size') },
        { icon: Thermometer, text: t('Inventory.downstairs.warmth') },
        { icon: Fan, text: t('Inventory.downstairs.extractor') },
        { icon: Toilet, text: t('Inventory.downstairs.toilet') },
      ],
      photos: [
        { src: hangarWide, alt: t('Inventory.downstairs.wideAlt'), large: true },
        { src: hangarRugs, alt: t('Inventory.downstairs.rugsAlt') },
        { src: hangarExtractor, alt: t('Inventory.downstairs.extractorAlt') },
        { src: toilet, alt: t('Inventory.downstairs.toiletAlt') },
      ],
      details: t.rich('Inventory.downstairs.details', linkTags),
      items: [
        {
          id: 'hoist',
          name: t('Inventory.hoist.name'),
          photos: [
            { src: hoistJeep, alt: t('Inventory.hoist.jeepAlt') },
            { src: hoistHook, alt: t('Inventory.hoist.hookAlt') },
            { src: hoistPlate, alt: t('Inventory.hoist.plateAlt') },
          ],
          specs: [
            { icon: Factory, text: t('Inventory.hoist.made') },
            { icon: MoveVertical, text: t('Inventory.hoist.lift') },
          ],
          note: t('Inventory.hoist.note'),
          details: t.rich('Inventory.hoist.details', linkTags),
        },
        {
          id: 'tensile',
          name: t('Inventory.tensile.name'),
          photos: [
            { src: tensileWhole, alt: t('Inventory.tensile.wholeAlt') },
            { src: tensilePump, alt: t('Inventory.tensile.pumpAlt') },
          ],
          specs: [
            { icon: UnfoldVertical, text: t('Inventory.tensile.force') },
            { icon: RulerDimensionLine, text: t('Inventory.tensile.size') },
          ],
          note: t('Inventory.tensile.note'),
          details: t.rich('Inventory.tensile.details', linkTags),
        },
        {
          id: 'welding',
          name: t('Inventory.welding.name'),
          photos: [
            { src: weldingMachine, alt: t('Inventory.welding.machineAlt') },
            { src: torch, alt: t('Inventory.welding.torchAlt') },
            { src: aluminium, alt: t('Inventory.welding.aluminiumAlt') },
          ],
          specs: [
            { icon: Zap, text: t('Inventory.welding.mma') },
            { icon: Flame, text: t('Inventory.welding.tig') },
          ],
          note: t('Inventory.welding.note'),
          invitation: [t('Inventory.welding.cannotWeld'), t('Inventory.welding.canWeld')],
          details: t.rich('Inventory.welding.details', linkTags),
        },
        {
          id: 'workshop',
          name: t('Inventory.workshop.name'),
          specs: [
            { icon: Drill, text: t('Inventory.workshop.power') },
            { icon: Hammer, text: t('Inventory.workshop.bench') },
            { icon: Wind, text: t('Inventory.workshop.air') },
            { icon: Droplet, text: t('Inventory.workshop.cleaning') },
            { icon: Scale, text: t('Inventory.workshop.scales') },
          ],
          photos: [
            { src: toolCorner, alt: t('Inventory.workshop.cornerAlt') },
            { src: workbench, alt: t('Inventory.workshop.benchAlt') },
            { src: vacuum, alt: t('Inventory.workshop.vacuumAlt') },
            { src: scales, alt: t('Inventory.workshop.scalesAlt') },
          ],
          note: t('Inventory.workshop.note'),
        },
        {
          id: 'ultrasonic',
          name: t('Inventory.ultrasonic.name'),
          specs: [
            { icon: Droplet, text: t('Inventory.ultrasonic.use') },
            { icon: Timer, text: t('Inventory.ultrasonic.timer') },
            { icon: Thermometer, text: t('Inventory.ultrasonic.heat') },
          ],
          photos: [
            { src: ultrasonicFront, alt: t('Inventory.ultrasonic.frontAlt') },
            { src: ultrasonicBasket, alt: t('Inventory.ultrasonic.basketAlt') },
          ],
          note: t('Inventory.ultrasonic.note'),
          details: t('Inventory.ultrasonic.details'),
        },
      ],
    },
    {
      id: 'upstairs',
      name: t('Inventory.upstairs.name'),
      note: t('Inventory.upstairs.note'),
      photos: [
        { src: commonDoor, alt: t('Inventory.upstairs.commonAlt') },
        { src: rentedDoor, alt: t('Inventory.upstairs.rentedAlt') },
      ],
      items: [
        {
          id: 'kitchen',
          name: t('Inventory.kitchen.name'),
          specs: [
            { icon: Coffee, text: t('Inventory.kitchen.espresso') },
            { icon: Coffee, text: t('Inventory.kitchen.coffee') },
            { icon: CupSoda, text: t('Inventory.kitchen.tea') },
            { icon: CookingPot, text: t('Inventory.kitchen.cooking') },
            { icon: Microwave, text: t('Inventory.kitchen.microwave') },
          ],
          photos: [
            { src: kitchen, alt: t('Inventory.kitchen.wholeAlt') },
            { src: espresso, alt: t('Inventory.kitchen.espressoAlt') },
          ],
          note: t('Inventory.kitchen.note'),
          details: t.rich('Inventory.kitchen.details', linkTags),
        },
        {
          id: 'printer',
          name: t('Inventory.printer.name'),
          specs: [
            { icon: RulerDimensionLine, text: t('Inventory.printer.bed') },
            { icon: Spool, text: t('Inventory.printer.plastics') },
          ],
          photos: [{ src: printer, alt: t('Inventory.printer.photoAlt') }],
          note: t('Inventory.printer.note'),
          details: t.rich('Inventory.printer.details', linkTags),
        },
        {
          id: 'resin',
          name: t('Inventory.resin.name'),
          specs: [
            { icon: RulerDimensionLine, text: t('Inventory.resin.size') },
            { icon: Droplet, text: t('Inventory.resin.detail') },
          ],
          photos: [{ src: resin, alt: t('Inventory.resin.photoAlt') }],
          note: t('Inventory.resin.note'),
          details: t.rich('Inventory.resin.details', linkTags),
        },
        {
          id: 'laser',
          name: t('Inventory.laser.name'),
          specs: [
            { icon: Zap, text: t('Inventory.laser.power') },
            { icon: TreePine, text: t('Inventory.laser.materials') },
          ],
          photos: [{ src: laser, alt: t('Inventory.laser.photoAlt') }],
          note: t('Inventory.laser.note'),
        },
        {
          id: 'soldering',
          name: t('Inventory.soldering.name'),
          specs: [
            { icon: Cpu, text: t('Inventory.soldering.irons') },
            { icon: Wind, text: t('Inventory.soldering.hotAir') },
            { icon: Gauge, text: t('Inventory.soldering.multimeter') },
            { icon: PlugZap, text: t('Inventory.soldering.supply') },
            { icon: Search, text: t('Inventory.soldering.lens') },
          ],
          photos: [{ src: soldering, alt: t('Inventory.soldering.photoAlt') }],
        },
        {
          id: 'sewing',
          name: t('Inventory.sewing.name'),
          specs: [
            { icon: Zap, text: t('Inventory.sewing.power') },
            { icon: Shirt, text: t('Inventory.sewing.fabrics') },
            { icon: Pin, text: t('Inventory.sewing.needles') },
          ],
          photos: [
            { src: pfaff, alt: t('Inventory.sewing.wholeAlt') },
            { src: sewingNeedle, alt: t('Inventory.sewing.needleAlt') },
          ],
          note: t('Inventory.sewing.note'),
          details: t.rich('Inventory.sewing.details', linkTags),
        },
        {
          id: 'overlocker',
          name: t('Inventory.overlocker.name'),
          specs: [
            { icon: Scissors, text: t('Inventory.overlocker.edge') },
            { icon: Spool, text: t('Inventory.overlocker.threads') },
            { icon: RulerDimensionLine, text: t('Inventory.overlocker.width') },
          ],
          photos: [{ src: overlocker, alt: t('Inventory.overlocker.photoAlt') }],
          note: t('Inventory.overlocker.note'),
          details: t.rich('Inventory.overlocker.details', linkTags),
        },
      ],
    },
    {
      id: 'yard',
      name: t('Inventory.yard.name'),
      specs: [
        { icon: Faucet, text: t('Inventory.yard.sink') },
        { icon: FlameKindling, text: t('Inventory.yard.barbecue') },
      ],
      photos: [{ src: yardTrees, alt: t('Inventory.yard.photoAlt') }],
      note: t('Inventory.yard.note'),
      items: [
        {
          id: 'ramp',
          name: t('Inventory.ramp.name'),
          photos: [{ src: yardRamp, alt: t('Inventory.ramp.photoAlt') }],
          note: t('Inventory.ramp.note'),
        },
        { id: 'cherry', name: t('Inventory.cherry.name'), note: t('Inventory.cherry.note') },
        { id: 'grapes', name: t('Inventory.grapes.name'), note: t('Inventory.grapes.note') },
        { id: 'capers', name: t('Inventory.capers.name'), note: t('Inventory.capers.note') },
        {
          id: 'garden',
          name: t('Inventory.garden.name'),
          photos: [{ src: yardGarden, alt: t('Inventory.garden.photoAlt') }],
          note: t('Inventory.garden.note'),
        },
        {
          id: 'booth',
          name: t('Inventory.booth.name'),
          photos: [{ src: yardBooth, alt: t('Inventory.booth.photoAlt') }],
          note: t('Inventory.booth.note'),
        },
      ],
    },
  ];
}
