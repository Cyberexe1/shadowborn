// Dimensions are the distances between the hip, knee and boot pivots in scene.js.
const thigh = 0.427,
  shin = 0.397
const unit = (x) => Math.max(-1, Math.min(1, x))

// A two-link leg in a vertical plane. The knee always bends forward.
export function bendLeg(drop, forward, lateral, result = {}) {
  const vertical = Math.hypot(drop, lateral)
  const span = Math.max(
    0.04,
    Math.min(thigh + shin - 0.00001, Math.hypot(vertical, forward)),
  )
  result.roll = Math.atan2(lateral, drop)
  result.hip =
    -Math.atan2(forward, vertical) -
    Math.acos(unit((thigh ** 2 + span ** 2 - shin ** 2) / (2 * thigh * span)))
  result.knee =
    Math.PI -
    Math.acos(unit((thigh ** 2 + shin ** 2 - span ** 2) / (2 * thigh * shin)))
  return result
}

// Stance travels backwards at ground speed. Return through a lifted arc.
export function footCycle(phase, side, stride, run, result = {}) {
  const u = (phase + (side < 0 ? 0.5 : 0)) % 1
  const support = 0.54 - 0.16 * run
  const half = stride * support * 0.5
  const swing = Math.max(0, (u - support) / (1 - support))
  result.z =
    u < support
      ? half - stride * u
      : half * (2 * swing * swing * (3 - 2 * swing) - 1)
  result.lift = Math.sin(Math.PI * swing) ** 2 * (0.115 + 0.17 * run)
  result.toe = Math.sin(Math.PI * swing) * (0.36 + 0.32 * run) * (1 - swing)
  return result
}
