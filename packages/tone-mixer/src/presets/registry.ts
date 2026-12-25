import {
  arpChimeDelay,
  arpDxGlass,
  arpJunoPluck,
  arpMgPulse,
  arpObStaccato,
  arpSh101AcidLite,
  arpSidechainPulse,
  arpTapeSoft,
} from './arps/index.js'
import {
  bassAcid,
  bassClick,
  bassDrone,
  bassDx,
  bassJuno,
  bassMoog,
  bassPluck,
  bassReese,
  bassSlap,
  bassSub,
  bassSync,
  bassWub,
} from './bass/index.js'
import {
  cymbalCrash,
  cymbalRide,
  cymbalShaker,
  hihatClosed,
  hihatOpen,
  hihatPedal,
  kickClick,
  kickFm,
  kickGate,
  kickLinn,
  kickMiami,
  kickSub,
  snareClap,
  snareDry,
  snareGate,
  snareLinn,
  snarePiccolo,
  snareRim,
  tomFloor,
  tomLaser,
  tomRack,
  tomRoto,
  tomSimmons,
  tomThunder,
} from './drums/index.js'
import {
  leadAxel,
  leadBells,
  leadChiptune,
  leadCrockett,
  leadFlute,
  leadPlucky,
  leadPulse,
  leadSawstack,
  leadStabs,
  leadSteel,
  leadSync,
  leadTheremin,
} from './leads/index.js'
import {
  padAlpha,
  padChoir,
  padDark,
  padDreamy,
  padDrone,
  padDx7ep,
  padGated,
  padGlass,
  padIce,
  padJpx8,
  padJuno,
  padLofi,
  padObxa,
  padOutrun,
  padPluck,
  padPoly800,
  padPulsefilter,
  padPumper,
  padRain,
  padSh101,
  padSpace,
  padStabs,
  padSwell,
  padTape,
  padTitan,
  padTremolo,
  padVangelis,
  padVocal,
} from './pads/index.js'
import type { InstrumentPreset, PresetCategory, PresetId } from './types.js'

export type PresetRegistry = Record<
  PresetCategory,
  ReadonlyMap<PresetId, InstrumentPreset>
>

/**
 * Aggregated preset catalog. Build-time type checking ensures all entries
 * conform to InstrumentPreset. If a preset is malformed, the build fails.
 */
export const PRESET_REGISTRY = Object.freeze({
  drums: new Map<PresetId, InstrumentPreset>([
    [kickMiami.id, kickMiami],
    [kickLinn.id, kickLinn],
    [kickSub.id, kickSub],
    [kickFm.id, kickFm],
    [kickClick.id, kickClick],
    [kickGate.id, kickGate],
    [snareDry.id, snareDry],
    [snareLinn.id, snareLinn],
    [snareGate.id, snareGate],
    [snareClap.id, snareClap],
    [snarePiccolo.id, snarePiccolo],
    [snareRim.id, snareRim],
    [hihatClosed.id, hihatClosed],
    [hihatOpen.id, hihatOpen],
    [hihatPedal.id, hihatPedal],
    [cymbalCrash.id, cymbalCrash],
    [cymbalRide.id, cymbalRide],
    [cymbalShaker.id, cymbalShaker],
    [tomRack.id, tomRack],
    [tomFloor.id, tomFloor],
    [tomSimmons.id, tomSimmons],
    [tomLaser.id, tomLaser],
    [tomRoto.id, tomRoto],
    [tomThunder.id, tomThunder],
  ]),
  bass: new Map<PresetId, InstrumentPreset>([
    [bassSub.id, bassSub],
    [bassAcid.id, bassAcid],
    [bassJuno.id, bassJuno],
    [bassMoog.id, bassMoog],
    [bassDrone.id, bassDrone],
    [bassReese.id, bassReese],
    [bassDx.id, bassDx],
    [bassWub.id, bassWub],
    [bassPluck.id, bassPluck],
    [bassSync.id, bassSync],
    [bassClick.id, bassClick],
    [bassSlap.id, bassSlap],
  ]),
  leads: new Map<PresetId, InstrumentPreset>([
    [leadCrockett.id, leadCrockett],
    [leadBells.id, leadBells],
    [leadSync.id, leadSync],
    [leadAxel.id, leadAxel],
    [leadSteel.id, leadSteel],
    [leadTheremin.id, leadTheremin],
    [leadFlute.id, leadFlute],
    [leadPulse.id, leadPulse],
    [leadSawstack.id, leadSawstack],
    [leadChiptune.id, leadChiptune],
    [leadStabs.id, leadStabs],
    [leadPlucky.id, leadPlucky],
  ]),
  pads: new Map<PresetId, InstrumentPreset>([
    [padJuno.id, padJuno],
    [padDreamy.id, padDreamy],
    [padSpace.id, padSpace],
    [padVangelis.id, padVangelis],
    [padRain.id, padRain],
    [padIce.id, padIce],
    [padGlass.id, padGlass],
    [padDark.id, padDark],
    [padVocal.id, padVocal],
    [padChoir.id, padChoir],
    [padDrone.id, padDrone],
    [padAlpha.id, padAlpha],
    [padOutrun.id, padOutrun],
    [padTremolo.id, padTremolo],
    [padGated.id, padGated],
    [padPumper.id, padPumper],
    [padSwell.id, padSwell],
    [padPulsefilter.id, padPulsefilter],
    [padJpx8.id, padJpx8],
    [padObxa.id, padObxa],
    [padSh101.id, padSh101],
    [padPoly800.id, padPoly800],
    [padDx7ep.id, padDx7ep],
    [padTape.id, padTape],
    [padLofi.id, padLofi],
    [padPluck.id, padPluck],
    [padStabs.id, padStabs],
    [padTitan.id, padTitan],
  ]),
  arps: new Map<PresetId, InstrumentPreset>([
    [arpJunoPluck.id, arpJunoPluck],
    [arpMgPulse.id, arpMgPulse],
    [arpDxGlass.id, arpDxGlass],
    [arpSh101AcidLite.id, arpSh101AcidLite],
    [arpObStaccato.id, arpObStaccato],
    [arpTapeSoft.id, arpTapeSoft],
    [arpChimeDelay.id, arpChimeDelay],
    [arpSidechainPulse.id, arpSidechainPulse],
  ]),
}) satisfies PresetRegistry

const ALL_CATEGORY_MAPS = [
  PRESET_REGISTRY.drums,
  PRESET_REGISTRY.bass,
  PRESET_REGISTRY.leads,
  PRESET_REGISTRY.pads,
  PRESET_REGISTRY.arps,
]

/** Look up a single preset by its dotted ID (e.g. `'drums.kick.miami'`). */
export function getPresetById(id: PresetId): InstrumentPreset | undefined {
  for (const map of ALL_CATEGORY_MAPS) {
    const preset = map.get(id)
    if (preset) return preset
  }
  return undefined
}

/** Return all presets belonging to a category. */
export function getPresetsByCategory(
  category: PresetCategory
): InstrumentPreset[] {
  return [...PRESET_REGISTRY[category].values()]
}

/** Return every preset ID across all categories. */
export function getAllPresetIds(): PresetId[] {
  const ids: PresetId[] = []
  for (const map of ALL_CATEGORY_MAPS) {
    for (const id of map.keys()) {
      ids.push(id)
    }
  }
  return ids
}
