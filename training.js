// A rescue worth 100 XP buys one permanent rank. A reset returns all points.
export const paths = [
  [
    'Recon',
    [
      ['reach', 'Reach', 'Shadow lasts 40 seconds'],
      ['mark', 'Long watch', 'Tags last 90 seconds', 'reach'],
      ['echo', 'Afterimage', 'Clones last 14 seconds', 'reach'],
      ['focus', 'Deep focus', 'One extra shadow action', 'mark', 'echo'],
    ],
  ],
  [
    'Combat',
    [
      ['quick', 'Quick hands', 'Reload in 0.72 seconds'],
      ['supply', 'Scavenger', 'Recover 12 reserve rounds', 'quick'],
      ['stun', 'Counter', 'Stun cooldown drops to 2.5 seconds', 'quick'],
      [
        'silence',
        'Soft steps',
        'Sprint noise radius drops to 2 metres',
        'stun',
        'supply',
      ],
    ],
  ],
  [
    'Resolve',
    [
      ['calm', 'Calm', 'Six less corruption per use'],
      ['rescue', 'Lifeline', 'Clear 30 corruption per rescue', 'calm'],
      ['blink', 'Long stride', 'Blink up to 8 metres', 'calm'],
      [
        'anchor',
        'Anchor',
        'Ignore resistance below 90% corruption',
        'blink',
        'rescue',
      ],
    ],
  ],
]
export const nodes = paths.flatMap((p) => p[1])
export function train(list, xp) {
  const result = new Set()
  if (!Array.isArray(list)) return result
  for (const id of list) {
    const node = nodes.find((n) => n[0] === id)
    if (
      node &&
      node.slice(3).every((k) => result.has(k)) &&
      (result.size + 1) * 100 <= xp
    )
      result.add(id)
  }
  return result
}
export const actions = {
  KeyW: 'Forward',
  KeyA: 'Left',
  KeyS: 'Back',
  KeyD: 'Right',
  ShiftLeft: 'Sprint',
  ControlLeft: 'Sneak / aim',
  Space: 'Jump / host fire',
  KeyE: 'Use / up',
  KeyC: 'Down',
  KeyQ: 'Detach / recall',
  KeyF: 'Scan / focus',
  KeyK: 'Knife',
  KeyT: 'Control',
  KeyU: 'Stun',
  KeyL: 'Take pistol',
  KeyJ: 'Fire',
  KeyR: 'Reload / possess',
  KeyZ: 'Clone',
  KeyN: 'Blink',
  KeyG: 'Echo',
  KeyV: 'Trace',
  KeyX: 'Exchange',
  KeyB: 'Send body',
  KeyM: 'Intel',
  Tab: 'Radar',
  KeyH: 'Pause',
}
export const esdf = {
  KeyW: 'KeyE',
  KeyE: 'KeyW',
  KeyA: 'KeyS',
  KeyF: 'KeyA',
  KeyS: 'KeyD',
  KeyD: 'KeyF',
}
export function bind(map, action, key) {
  if (
    !Object.hasOwn(actions, action) ||
    !/^(Key[A-Z]|Digit[0-9]|Space|Tab|ShiftLeft|ControlLeft|BracketLeft|BracketRight|Comma|Period|Slash|Minus|Equal)$/.test(
      key,
    )
  )
    return false
  const old = map[action] || action
  const swap = Object.keys(actions).find((a) => (map[a] || a) === key)
  if (swap) map[swap] = old
  map[action] = key
  return true
}
