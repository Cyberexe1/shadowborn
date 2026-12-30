import { Comms } from './comms.js'
import { train, paths, nodes, actions, bind, esdf } from './training.js'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/barlow-condensed/latin-500.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import './style.css'
import {
  Mission,
  passages,
  aimDelay,
  knifeDuration,
  knifeContact,
  dist,
  sites,
  touches,
  floors,
  rooms,
  clear,
  clamp,
} from './mission'
import { View } from './scene'
const $ = (id) => document.getElementById(id)
let m = new Mission(),
  view,
  home = true,
  paused = false,
  yaw = 0,
  pitch = 0.36,
  joy = [0, 0],
  mobileCrouch = false,
  last = 0,
  playTime = 0,
  autoplay = false
const keys = new Set(),
  panel = $('panel')
const marks = document.createElement('canvas')
marks.style = 'position:fixed;inset:0;pointer-events:none'
$('world').after(marks)
function size() {
  marks.width = innerWidth
  marks.height = innerHeight
}
size()
window.addEventListener('resize', size)
let lethal = read('shadowbornClassic') !== 1
const guide = `<b>SHADOW COST</b>   Possession, clones and blinking raise corruption. At 50% guards sense you. Hide in the outer part of a guard’s shadow. At 75% movement occasionally stalls. At 100% flee your double. Get to extraction or rescue someone to stabilize.

<b>NEW CONTROLS</b>   Z casts a decoy and N blinks forward as a shadow. Each costs one use. U steps in and stuns a nearby patrol. Radio teams split up and watch the last report. L takes a fallen guard’s pistol instead of controlling them. J or click fires. R reloads. Guard mode also accepts Space to fire. Visit Skills & settings to equip an upgrade.

<b>LAST LIGHT</b>   Follow cyan gates north with E. Return south with your team. Cut the red link west of the lab with E to stun the Warden, then use the knife or pistol. Rescue the doctor and return to Pine Ridge.

<b>GUNFIRE</b>   Guards shoot on sight. Each hit costs one of three lives. You return to extraction after three seconds. Losing your last life restarts the mission. Switch to Classic in the pause menu for the original exposure rules.

<b>GOAL</b>   Find three stranded civilians. Approach in person and press E to lead them to the green extraction square outside. You may escort several together. Save all three for the best ending. After a rescue, E at extraction lets you leave early.

<b>SOUND</b>   Sprinting draws guards within 4 m. Walk or crouch for silence. Press G while detached to cast an Echo within 10 m. It costs one shadow interaction. Move away as patrols investigate. Walls and floors block sound.

<b>ALERTS</b>   Amber patrols investigate a location. Red patrols can detect you. In Classic mode, a guard who sees you for 0.8 seconds radios your last position to others within 11 m. Guards can also report fallen teammates.

<b>KNIFE</b>   In human form, hold Ctrl to sneak behind a guard or hunter. When the prompt appears, press K or tap Knife. Press T during the strike to take control as the guard falls. Press T again to cancel.

<b>GUARD MEMORIES</b>   Take over a fallen guard with T. Press M or tap Intel to review the guard’s final memory. The code opens both pink hatches on that floor. Return to human form and press E at a hatch to cross with your escort. A gold ring tracks the commander. Local patrols are marked for 15 seconds.

<b>FALLEN GUARD</b>   Stand nearby and press T to control a fallen guard once for 60 seconds. Drag to aim. A red ring marks your target. Click, tap Fire or press Space to shoot. Shift sprints. Press F or Focus to face the most urgent visible threat. Shots can reveal your disguise. Break sight before the red timer runs out or the guard will be shot and you will return to your body. T or Q returns you to your exposed body. Civilians are never targets.

<b>DEAD AIR</b>   Detach with Q and step into a guard’s violet shadow. Press R to copy the rescue codes and reveal the survivors. If needed, E at the street relay in person recovers the codes for 45 seconds. Avoid the orange drone circle. Cut power to ground the local drone for 25 seconds.

<b>LANTERN ROW</b>   Search the near west house and middle east house, then climb a cyan ladder inside either southern house for the rooftop rescue. Use E at ladders in either direction. Your body is safe in the green square. Red hunters can sever your link. Other guards cannot see the shadow.

<b>LOCKDOWN</b>   You have four minutes. Use V as a shadow at each violet terminal to disable that floor’s tracker. E in person costs 20 seconds instead. Red beams expose your body. Jump over them or cut power.

<b>MOVE</b>   WASD or arrows. Drag to look. Space jumps, Shift sprints, Ctrl crouches. A low profile shortens guard vision. Break line of sight behind cover to lose suspicion. At 100% exposure your body is captured.

<b>TRAVEL</b>   Controlled guards can use lifts, roof ladders and gates. Cyan lifts are at the north end of the central aisle and the southeast corner. E goes up and C goes down. Tab or tap radar for the map. North is always up. V reads violet memories as a shadow.

<b>SCOUT</b>   Q detaches or recalls. Three charges, 30 seconds each. Only hunters can see the shadow. Your body can still be caught. F tags up to five patrols per trip for 60 seconds and reveals nearby civilians. Shadow passes through crates. Two uses shared by Echo, relays and intercoms per trip.

<b>POWERS</b>   Enter a violet cast shadow and press R to control its guard for up to ten seconds, once per mission. E orders nearby patrols to stand down for eight seconds once. R releases. X exchanges your body with your shadow and burns every charge. Escorting blocks exchange. B sends the abandoned body forward for two seconds. Esc pauses.

<b>MAP</b>   Green ring = exit. Gold = civilian. Red = guard. Cyan = lift. Violet = memory. Orange = distraction or lights. Your triangle shows your camera direction.`
function dialog(title, copy, choices, category = 'UMBRA   /   FIELD MANUAL') {
  paused = true
  keys.clear()
  joy = [0, 0]
  $('category').textContent = category
  const sameTitle = panel.querySelector('h2').textContent === title
  panel.querySelector('h2').textContent = title
  const scroll = sameTitle ? $('copy').scrollTop : 0
  $('copy').innerHTML = copy
  $('copy').scrollTop = scroll
  $('choices').replaceChildren()
  for (const [i, [text, action]] of choices.entries()) {
    const b = document.createElement('button')
    b.textContent = text
    if (!i) b.className = 'primary'
    b.onclick = () => {
      panel.close()
      paused = false
      action()
    }
    $('choices').append(b)
  }
  if (!panel.open) panel.showModal()
  window.speechSynthesis?.cancel()
  panel.scrollTop = 0
}
panel.oncancel = (e) => {
  e.preventDefault()
  if (!m.outcome) {
    captureKey = null
    panel.close()
    paused = false
  }
}
function journal(i = 0) {
  const entry = m.intel[i]
  const copy = entry
    ? '<div class="memoryStrip">' +
      rooms[entry.f] +
      ' &nbsp; / &nbsp; ' +
      entry.name +
      ' &nbsp; / &nbsp; ' +
      (i + 1) +
      ' of ' +
      m.intel.length +
      '</div>' +
      '<blockquote>“' +
      entry.fragment +
      '”</blockquote>' +
      '<b>PASS ' +
      entry.code +
      ' · ' +
      entry.route.toUpperCase() +
      '</b>\nClearance saved. In human form press E at either pink hatch to travel with your escort.\n\n' +
      '<b>RESCUE</b>   ' +
      entry.people +
      ' · marked on radar' +
      (m.airRaid
        ? ' · rescue codes copied'
        : m.lockdown
          ? ' · tracker offline'
          : '') +
      '\n<b>COMMANDER</b>   ' +
      entry.leader +
      ' · ' +
      (m.guards.some((g) => g.f === entry.f && g.commander && !g.dead)
        ? 'gold ring on radar'
        : 'down')
    : 'Get behind a patrol and press K. Press T to take control of the fallen guard. Their memory reveals a hidden passage, the local commander and rescue intel.'
  dialog(
    'Guard memories',
    copy,
    [
      ['Resume', () => {}],
      ...(i > 0 ? [['Newer', () => journal(i - 1)]] : []),
      ...(i + 1 < m.intel.length ? [['Older', () => journal(i + 1)]] : []),
    ],
    'SHADOWBORN   /   INTELLIGENCE',
  )
}
$('intel').onclick = () => action('KeyM')
function pause() {
  dialog(
    'Mission paused',
    'Your body and shadow are safe while paused.',
    [
      ['Resume', () => {}],
      ['Field guide', how],
      ['Skills & settings', settings],
      [
        'Sound ' + (autoplay ? 'off' : 'on'),
        () => {
          toggleSound()
          pause()
        },
      ],
      [
        lethal ? 'Restart in Classic' : 'Restart in Lethal',
        () => {
          lethal = !lethal
          try {
            localStorage.shadowbornClassic = lethal ? '0' : '1'
          } catch {}
          start()
        },
      ],
      ['Restart', start],
      ['Title', title],
    ],
    operation().name,
  )
}
function how() {
  dialog('Field guide', hints(guide), [
    [home ? 'Back' : 'Resume', () => {}],
    ...(home ? [['Deploy', start]] : []),
  ])
}
$('guide').onclick = how
$('pause').onclick = pause
const operations = [
  {
    id: false,
    name: 'Nightfall',
    place: 'Blacksite 09',
    level: 'Intro',
    tint: '#a7f1d9',
    key: 'shadowbornBest',
    brief:
      'Scout a three-storey research block unseen. Return to your body and lead three civilians past nine patrols.',
  },
  {
    id: true,
    name: 'Lockdown',
    place: 'Blacksite 09',
    level: 'Timed',
    tint: '#ff987d',
    key: 'shadowbornLockdownBest',
    brief:
      'Decode a violet terminal on every floor. Dodge moving security beams and bring everyone home in four minutes.',
  },
  {
    id: 'city',
    name: 'Lantern Row',
    place: 'District 03',
    level: 'Hunters',
    tint: '#ffcd83',
    key: 'shadowbornCityBest',
    brief:
      'Search the houses and cross the rooftop bridge. Stay clear of hunters who can sever your shadow link.',
  },
  {
    id: 'air',
    name: 'Dead Air',
    place: 'Lantern Row',
    level: 'Expert',
    tint: '#d4acf9',
    key: 'shadowbornAirBest',
    brief:
      'Possess a patrol to steal the rescue codes. Avoid the drone and evacuate all three survivors in three minutes.',
  },
  {
    id: 'end',
    name: 'Last Light',
    place: 'Sector 17',
    level: 'Finale',
    tint: '#efa1a5',
    key: 'shadowbornEndBest',
    brief:
      'Cross the forest and military outpost. Rescue the hospital survivors and break the Warden’s hold on Deep Lab.',
  },
]
let selected = false
const operation = () => operations.find((o) => o.id === selected)
const scoreKey = () => operation().key
function read(k) {
  try {
    return Number(localStorage.getItem(k)) || 0
  } catch {
    return 0
  }
}
function art(canvas, i, tint) {
  const c = canvas.getContext('2d')
  const sky = c.createLinearGradient(0, 0, 0, 160)
  sky.addColorStop(0, '#101723')
  sky.addColorStop(1, tint)
  c.fillStyle = sky
  c.fillRect(0, 0, 420, 160)
  c.fillStyle = tint
  c.beginPath()
  c.arc(326, 63, 32, 0, 7)
  c.fill()
  for (let j = 0; j < 24; j++) {
    const x = j * 19,
      y = 65 + Math.sin(j * 19 + i * 2) * 31
    c.fillStyle = '#111d28aa'
    c.fillRect(x, y, 18, 160)
    for (let k = y + 7; k < 150; k += 11) {
      c.fillStyle = tint + '66'
      c.fillRect(x + 4, k, 3, 4)
    }
  }
  c.fillStyle = '#0c1520'
  if (i < 2) {
    c.fillRect(130, 73, 210, 90)
    c.fillRect(170, 55, 78, 20)
    for (let x = 145; x < 335; x += 17)
      for (let y = 84; y < 145; y += 19) {
        c.fillStyle = tint
        c.fillRect(x, y, 9, 11)
      }
    if (i === 1) {
      c.strokeStyle = tint
      c.lineWidth = 3
      for (let x = 0; x < 500; x += 55) {
        c.beginPath()
        c.moveTo(x, 170)
        c.lineTo(x + 186, 10)
        c.stroke()
      }
    }
  } else {
    for (let x = 0; x < 420; x += 66) {
      const h = 100 + Math.sin(x) * 16
      c.fillStyle = '#0d1821'
      c.beginPath()
      c.moveTo(x, h)
      c.lineTo(x + 33, h - 21)
      c.lineTo(x + 66, h)
      c.lineTo(x + 66, 160)
      c.lineTo(x, 160)
      c.fill()
      c.fillStyle = tint
      c.fillRect(x + 12, h + 6, 10, 15)
      c.fillRect(x + 42, h + 6, 10, 15)
    }
    if (i === 4) {
      for (let j = 0; j < 18; j++) {
        const x = j * 26
        c.fillStyle = '#101c23'
        c.beginPath()
        c.moveTo(x - 30, 160)
        c.lineTo(x, 40 + Math.sin(j * 9) * 31)
        c.lineTo(x + 30, 160)
        c.fill()
      }
      c.fillStyle = tint
      c.fillRect(320, 65, 4, 65)
      c.fillRect(304, 82, 36, 4)
    }
    if (i === 3) {
      c.fillStyle = '#ffe8c58c'
      c.beginPath()
      c.moveTo(276, 45)
      c.lineTo(205, 160)
      c.lineTo(340, 160)
      c.fill()
      c.fillStyle = '#050d17'
      c.fillRect(250, 30, 52, 19)
      c.fillRect(215, 29, 122, 6)
      for (let x of [203, 303]) c.fillRect(x, 22, 46, 5)
    }
  }
}
operations.forEach((o, i) => {
  const b = document.createElement('button')
  b.id = ['first', 'second', 'third', 'fourth', 'fifth'][i]
  b.style.setProperty('--tone', o.tint)
  b.innerHTML =
    '<canvas width="420" height="160"></canvas><small>0' +
    (i + 1) +
    ' / ' +
    o.level +
    '</small><strong>' +
    o.name +
    '</strong><em></em>'
  art(b.querySelector('canvas'), i, o.tint)
  b.onclick = () => select(o.id)
  $('missions').append(b)
})
function select(id) {
  selected = id
  m = new Mission(id)
  const op = operation(),
    idx = operations.indexOf(op) + 1
  document.documentElement.style.setProperty('--tone', op.tint)
  let total = 0
  operations.forEach((o, i) => {
    const b = $('missions').children[i],
      saved = read(o.key + 'Saved')
    total += saved
    b.setAttribute('aria-pressed', String(id === o.id))
    b.querySelector('em').textContent = saved === 3 ? '✓ CLEAR' : saved + ' / 3'
  })
  $('op').textContent = m.airRaid ? 'Dead Air' : op.place
  $('resume').hidden = !read(op.key + 'HasSave')
  if (innerWidth <= 760)
    $('missions').scrollLeft =
      $('missions').children[idx - 1].offsetLeft - $('missions').offsetLeft
  $('progress').textContent = total + ' / 15 RESCUED'
  $('progressBar').style.width = (total / 15) * 100 + '%'
  $('name').textContent = op.name
  $('location').textContent = 'OPERATION 0' + idx + '   /   ' + op.place
  $('summary').textContent = op.brief
  const best = read(op.key),
    fast = read(op.key + 'Fast')
  $('record').textContent =
    (best ? 'Best ' + best : 'No score yet') +
    '   ·   ' +
    (fast ? 'Fastest ' + time(fast) : '3 civilians') +
    '   ·   ' +
    (m.lockdown || m.airRaid ? time(m.deadline) : 'Untimed')
  try {
    localStorage.shadowbornSelected = String(idx)
  } catch {}
  try {
    history.replaceState(null, '', '?mission=' + idx)
  } catch {}
}
$('records').onclick = () =>
  dialog(
    'Service record',
    operations
      .map((o, i) => {
        const fast = read(o.key + 'Fast')
        return (
          '<b>0' +
          (i + 1) +
          '   ' +
          o.name.toUpperCase() +
          '</b>\n' +
          read(o.key + 'Saved') +
          '/3 rescued  ·  ' +
          read(o.key) +
          ' pts  ·  ' +
          (fast ? time(fast) : 'No timed clear')
        )
      })
      .join('\n\n') + '\n\nRecords stay in this browser.',
    [['Back', () => {}]],
    'CAMPAIGN   /   PERSONAL BESTS',
  )
$('share').onclick = async () => {
  const link =
    location.origin +
    location.pathname +
    '?mission=' +
    (operations.indexOf(operation()) + 1)
  try {
    await navigator.clipboard.writeText(link)
    $('share').textContent = 'Copied ✓'
    setTimeout(() => ($('share').textContent = 'Copy link'), 1600)
  } catch {
    dialog(
      'Mission link',
      '<input id="link" readonly>',
      [['Back', () => {}]],
      'SHARE',
    )
    $('link').value = link
    $('link').select()
  }
}
const stories = [
  [
    'Mira',
    'Remember the night you locked those gates, big brother?',
    'I was following orders. Tonight I’m getting you all out.',
    'Mira hands you a radio. Three more voices are calling from inside Blacksite.',
  ],
  [
    'Ira',
    'They sealed the lifts. Your old badge still work?',
    'No. But my shadow can reach the terminals.',
    'A street address flashes on the last terminal. Lantern Row, District 03.',
  ],
  [
    'Asha',
    'They moved us here after dark. The hunters followed.',
    'Keep away from the windows. I’ll take the rooftops.',
    'A rescue pilot breaks radio silence. Someone has scrambled the landing codes.',
  ],
  [
    'Nila',
    'The pilot needs a patrol code. We have three minutes.',
    'I’ll borrow a uniform. And the man inside it.',
    'The pilot plays a recording from across the ridge. Dr Sen is still alive.',
  ],
  [
    'Dr Sen',
    'I built the Warden from the shadow you left behind.',
    'Then it knows why I came back. Open the ward.',
    'The last stretcher crosses the forest line. For once, the radio is quiet.',
  ],
]
const archive = [
  [
    'SEAL ORDER 01',
    'Officer Arun, close the gate. Your sister is still inside.',
  ],
  [
    'INTAKE LOG 02',
    'Three wristbands still transmitting. Cancel the evacuation.',
  ],
  ['CIVIL BAND 03', 'If you can hear me, leave one window lit.'],
  [
    'FLIGHT LOG 04',
    'The pilot heard two versions of my voice. One told him to turn back.',
  ],
  ['LAB TAPE 05', 'Subject refused the order. His shadow moved before he did.'],
]
function caption(i, reply) {
  $('story').classList.remove('archive')
  const [sender, message, answer] = stories[i]
  $('speaker').textContent = reply
    ? 'ARUN'
    : sender.toUpperCase() + '  /  RADIO'
  $('line').textContent = reply ? answer : message
  $('heading').hidden = reply
  speak(reply ? 'Arun' : sender, reply ? answer : message)
}
const perks = ['', 'reach', 'quick', 'calm']
const xp = () =>
  operations.reduce((sum, o) => sum + 100 * read(o.key + 'Saved'), 0)
const set = (k, v) => {
  try {
    localStorage.setItem(k, String(v))
  } catch {}
}
let alternate = !!read('sbAlt')
let quality = read('sbQuality') % 4,
  sensitivity = read('sbSensitivity') % 3,
  perk = read('sbPerk') % 4
let adaptiveScale = 1,
  frameSum = 0,
  frameCount = 0
function adapt(dt) {
  if (quality !== 3 || paused || home || m.intro || dt <= 0 || dt > 0.3) return
  frameSum += dt
  frameCount++
  if (frameSum < 3) return
  const fps = frameCount / frameSum
  const next = clamp(
    adaptiveScale + (fps < 32 ? -0.12 : fps > 52 ? 0.06 : 0),
    0.64,
    Math.min(1.3, devicePixelRatio),
  )
  frameSum = frameCount = 0
  if (next !== adaptiveScale) {
    adaptiveScale = next
    applyGraphics()
  }
}
function applyGraphics() {
  view.renderer.setPixelRatio(
    Math.min(devicePixelRatio, [1.45, 0.8, 1, adaptiveScale][quality]),
  )
  view.resize()
}
const readJSON = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}
const fallback = perks[perk] ? [perks[perk]] : []
let learned = train(
  Array.isArray(readJSON('sbSkills', fallback))
    ? readJSON('sbSkills', fallback)
    : [],
  xp(),
)
let bindings = alternate ? { ...esdf } : {}
const savedKeys = readJSON('sbControls', {})
if (savedKeys && typeof savedKeys === 'object')
  for (const [a, k] of Object.entries(savedKeys)) bind(bindings, a, k)
let captureKey = null
const keyName = (a) =>
  (bindings[a] || a)
    .replace(/^Key|^Digit/, '')
    .replace('ShiftLeft', 'Shift')
    .replace('ControlLeft', 'Ctrl')
function configure() {
  m.skills = new Set(learned)
  m.perk = ''
  set('sbSkills', JSON.stringify([...learned]))
}
function skillTree() {
  const balance = Math.max(0, Math.floor(xp() / 100) - learned.size)
  const tree = paths
    .map(
      ([name, list]) =>
        '<section><h3>' +
        name +
        '</h3>' +
        list
          .map(([id, title, desc, ...parents]) => {
            const owned = learned.has(id),
              missing = parents.filter((p) => !learned.has(p))
            const status = owned
              ? '✓ Learned'
              : missing.length
                ? 'Needs ' +
                  missing
                    .map((k) => nodes.find((n) => n[0] === k)[1])
                    .join(' + ')
                : '100 XP'
            return (
              '<button data-skill="' +
              id +
              '" ' +
              (owned || missing.length || !balance ? 'disabled' : '') +
              ' class="' +
              (owned ? 'trained' : '') +
              '"><small>' +
              status +
              '</small><strong>' +
              title +
              '</strong>' +
              desc +
              '</button>'
            )
          })
          .join('') +
        '</section>',
    )
    .join('')
  dialog(
    'Skill tree',
    '<b>' +
      xp() +
      ' XP earned · ' +
      balance +
      ' points available</b>\nEvery new rescue in a mission record grants one point. Learn both middle skills to unlock the final rank.<div class="branches">' +
      tree +
      '</div>',
    [
      ['Back', settings],
      [
        'Refund all points',
        () => {
          learned.clear()
          configure()
          skillTree()
        },
      ],
    ],
    'AGENT   /   TRAINING',
  )
  for (const b of $('copy').querySelectorAll('[data-skill]'))
    b.onclick = () => {
      learned = train([...learned, b.dataset.skill], xp())
      configure()
      skillTree()
    }
}
function keyboard() {
  captureKey = null
  dialog(
    'Keyboard',
    '<span id="keyHelp">Select an action, then press a key. Conflicts swap automatically. Escape cancels.</span><div class="keygrid">' +
      Object.entries(actions)
        .map(
          ([a, name]) =>
            '<button data-bind="' +
            a +
            '">' +
            name +
            ' <b>' +
            keyName(a) +
            '</b></button>',
        )
        .join('') +
      '</div>',
    [
      ['Back', settings],
      ['WASD defaults', () => saveKeys({})],
      ['ESDF defaults', () => saveKeys({ ...esdf })],
    ],
    'AGENT   /   CONTROLS',
  )
  for (const b of $('copy').querySelectorAll('[data-bind]'))
    b.onclick = () => {
      captureKey = b.dataset.bind
      $('keyHelp').textContent =
        'Press a key for ' + actions[captureKey] + '. Escape cancels.'
      b.querySelector('b').textContent = '…'
    }
}
function saveKeys(map) {
  bindings = map
  set('sbControls', JSON.stringify(map))
  set('sbAlt', 0)
  keyboard()
}
window.addEventListener(
  'keydown',
  (e) => {
    if (!captureKey || !panel.open || !$('keyHelp')) return
    e.preventDefault()
    e.stopImmediatePropagation()
    if (e.code === 'Escape') return keyboard()
    if (bind(bindings, captureKey, e.code)) saveKeys(bindings)
    else
      $('keyHelp').textContent =
        'Choose a letter, digit, punctuation, Space, Tab, left Shift or left Ctrl.'
  },
  true,
)
function settings() {
  captureKey = null
  dialog(
    'Field kit',
    '<b>' +
      xp() +
      ' XP · ' +
      learned.size +
      ' skills active</b>\nProgress is saved in this browser.',
    [
      [
        'Back',
        () => {
          if (!home) pause()
        },
      ],
      ['Skill tree', skillTree],
      ['Keyboard', keyboard],
      [
        'Graphics · ' + ['High', 'Low', 'Balanced', 'Adaptive'][quality],
        () => {
          quality = (quality + 1) % 4
          set('sbQuality', quality)
          applyGraphics()
          settings()
        },
      ],
      [
        'Look · ' + ['Normal', 'Slow', 'Fast'][sensitivity],
        () => {
          sensitivity = (sensitivity + 1) % 3
          set('sbSensitivity', sensitivity)
          settings()
        },
      ],
    ],
    'AGENT   /   SETTINGS',
  )
}
$('kit').onclick = settings
function skip() {
  if (m.intro) window.speechSynthesis?.cancel()
  if (!home) $('hud').hidden = false
  m.intro = 0
  $('story').hidden = true
}
$('skip').onclick = skip
function deploy() {
  start()
  const i = operations.indexOf(operation())
  m.intro = 12
  $('hud').hidden = true
  $('story').hidden = false
  $('chapter').textContent =
    'CHAPTER 0' + (i + 1) + '   /   ' + operation().place
  $('heading').textContent = operation().name
  $('story').classList.add('archive')
  $('speaker').textContent = archive[i][0]
  $('line').textContent = archive[i][1]
  $('heading').hidden = true
  speak('Watch', archive[i][1])
}
function saveRun() {
  set(scoreKey() + 'Saved', Math.max(m.safe, read(scoreKey() + 'Saved')))
  if (m.safe === 3) {
    set(scoreKey() + 'HasSave', 0)
    return
  }
  try {
    localStorage.setItem(scoreKey() + 'Run', JSON.stringify(m.snapshot()))
    set(scoreKey() + 'HasSave', 1)
    m.say('Checkpoint saved • ' + m.safe + ' / 3 safe', 3)
  } catch {}
}
$('resume').onclick = () => {
  try {
    const run = JSON.parse(localStorage.getItem(scoreKey() + 'Run'))
    start()
    m.restore(run)
    m.say('Checkpoint restored')
  } catch {
    start()
    m.say('Checkpoint unavailable • New run')
  }
}
const preferred =
  Number(new URLSearchParams(location.search).get('mission')) ||
  read('shadowbornSelected')
select(operations[preferred - 1]?.id ?? false)
function start() {
  footsteps = 0
  m = new Mission(selected, lethal)
  configure()
  comms = new Comms(operations.indexOf(operation()))
  $('comms').textContent = ''
  window.speechSynthesis?.cancel()
  skip()
  $('loss').hidden = true
  $('modeRule').textContent = lethal ? 'ONE SHOT' : 'CLASSIC'
  yaw = 0
  pitch = 0.36
  home = false
  paused = false
  playTime = 0
  mobileCrouch = false
  keys.clear()
  joy = [0, 0]
  $('hud').hidden = false
  $('home').hidden = true
  document.body.className = ''
  m.say(
    m.finale
      ? 'Find the north gate • E to cross'
      : m.airRaid
        ? 'Q then R in a guard shadow • Copy the codes'
        : m.city
          ? 'Search the left house • Cyan ladders lead to the roofs'
          : selected
            ? 'V at violet terminal • E in person costs 20s'
            : 'Q to detach • Scout first or move in on foot.',
    4,
  )
  sound(420, 680)
}
function title() {
  window.speechSynthesis?.cancel()
  skip()
  home = true
  paused = false
  select(selected)
  $('loss').hidden = true
  $('hud').hidden = true
  $('home').hidden = false
  document.body.className = ''
  marks.getContext('2d').clearRect(0, 0, marks.width, marks.height)
}
$('start').onclick = deploy
const scoreAudio = new Audio()
scoreAudio.loop = true
scoreAudio.volume = 0.21
let footsteps = 0
const pursuit = new Audio()
pursuit.loop = true
pursuit.volume = 0
let comms
function speak(name, line) {
  if (!autoplay || !window.speechSynthesis || !window.SpeechSynthesisUtterance)
    return
  const voice = new SpeechSynthesisUtterance(line)
  const voices = speechSynthesis
    .getVoices()
    .filter((v) => v.lang.startsWith('en'))
  const first = ['Watch', 'Arun'].includes(name)
  voice.voice = voices[first ? 0 : 1] || voices[0] || null
  voice.pitch = first ? 0.86 : 1.08
  voice.rate = first ? 1.02 : 1.1
  voice.volume = 0.72
  speechSynthesis.speak(voice)
}
async function soundtrack(track, file) {
  try {
    if (!track.src)
      track.src =
        'data:audio/mpeg;base64,' + (await (await fetch(file)).text()).trim()
    if (autoplay) await track.play()
  } catch {}
}
function scoreSound() {
  if (!autoplay) {
    scoreAudio.pause()
    pursuit.pause()
    return
  }
  soundtrack(scoreAudio, '/score.txt')
  soundtrack(pursuit, '/pursuit.txt')
}
function ambience(dt) {
  if (!home && !paused && !m.intro && !m.death && comms) {
    const msg = comms.update(m)
    if ($('comms').textContent !== comms.line)
      $('comms').textContent = comms.line
    if (msg) {
      sound(920, 360)
      speak(...msg)
    }
  }
  if (!autoplay || !audio) return
  const tension =
    !paused &&
    !home &&
    !m.intro &&
    !m.death &&
    (m.trap ||
      m.alarm > 0 ||
      m.heat > 0 ||
      m.corruption >= 50 ||
      m.guards.some((g) => g.aim))
  pursuit.volume +=
    ((tension ? 0.4 : 0) - pursuit.volume) *
    (1 - Math.exp(-Math.max(0, dt) * (tension ? 4 : 1.4)))
  scoreAudio.volume = paused ? 0.045 : home ? 0.18 : tension ? 0.105 : 0.16
  if (
    !home &&
    !paused &&
    m.walking &&
    (!m.detached || m.host || m.puppet) &&
    !m.air &&
    audio.currentTime > footsteps
  ) {
    footsteps = audio.currentTime + (m.running ? 0.27 : m.crouch ? 0.57 : 0.4)
    sound(m.crouch ? 60 : 110, 32)
  }
}

let audio, volume
function toggleSound() {
  if (!audio) {
    audio = new AudioContext()
    volume = audio.createGain()
    volume.gain.value = 0
    volume.connect(audio.destination)
    const noise = audio.createBuffer(1, audio.sampleRate * 3, audio.sampleRate),
      data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const src = audio.createBufferSource(),
      filter = audio.createBiquadFilter(),
      gain = audio.createGain()
    src.buffer = noise
    src.loop = true
    filter.frequency.value = 2100
    gain.gain.value = 0.065
    src.connect(filter).connect(gain).connect(volume)
    src.start()
  }
  audio.resume()
  autoplay = !autoplay
  scoreSound()
  if (!autoplay) window.speechSynthesis?.cancel()
  volume.gain.setTargetAtTime(autoplay ? 1 : 0, audio.currentTime, 0.08)
  $('audio').textContent = 'SOUND ' + (autoplay ? 'ON' : 'OFF')
  sound(260, 540)
}
$('audio').onclick = toggleSound
function gunshot() {
  if (!audio || !autoplay) return
  const now = audio.currentTime,
    n = Math.floor(audio.sampleRate * 0.33)
  const buf = audio.createBuffer(1, n, audio.sampleRate),
    data = buf.getChannelData(0)
  for (let i = 0; i < n; i++) {
    const t = i / audio.sampleRate
    data[i] =
      0.75 * (Math.random() * 2 - 1) * Math.exp(-t * 32) +
      0.37 * Math.sin(2 * Math.PI * 100 * t) * Math.exp(-t * 21)
  }
  const source = audio.createBufferSource()
  source.buffer = buf
  source.connect(volume)
  source.start()
}
function sound(a, b) {
  if (!audio || !autoplay) return
  const osc = audio.createOscillator(),
    gain = audio.createGain(),
    now = audio.currentTime
  osc.frequency.value = a
  osc.frequency.exponentialRampToValueAtTime(b, now + 0.25)
  gain.gain.value = 0.07
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3)
  osc.connect(gain).connect(volume)
  osc.start()
  osc.stop(now + 0.32)
}
function time(s) {
  return [Math.floor(s / 60), Math.floor(s % 60)]
    .map((x) => String(x).padStart(2, '0'))
    .join(':')
}
function epilogue() {
  const high = m.corruption >= 75
  const resolve = (publish) => {
    const text = publish
      ? high
        ? 'The recording names every prisoner. The final signature belongs to the thing wearing Arun’s face.'
        : 'Mira reads the names on air. By dawn, families are waiting outside the gates. Arun gives his statement last.'
      : high
        ? 'The duplicate walks out with a clean record. Deep inside the lab, Arun hears the last tape unwind.'
        : 'Arun erases the voiceprints. The survivors choose their own names. Mira keeps the key.'
    set('sbFinalChoice', publish ? 1 : 2)
    dialog(
      publish ? 'Open channel' : 'A quiet crossing',
      m.ending + '\n\n' + text,
      [
        ['Mission select', title],
        ['Replay chapter', start],
      ],
      'LAST LIGHT   /   EPILOGUE',
    )
    speak('Mira', text)
  }
  dialog(
    'The final tape',
    'Mira hands you the archive. It proves who sealed the gate. It also contains every survivor’s voiceprint.',
    [
      ['Broadcast the evidence', () => resolve(true)],
      ['Erase the archive', () => resolve(false)],
    ],
    'LAST LIGHT   /   YOUR DECISION',
  )
}
function result() {
  const score =
    m.safe * 1000 +
    m.charges * 150 +
    (m.outcome === 'All signals home' ? 500 : 0)
  let best = score
  try {
    best = Math.max(score, Number(localStorage[scoreKey()]) || 0)
    localStorage[scoreKey()] = best
    localStorage[scoreKey() + 'Saved'] = Math.max(
      m.safe,
      Number(localStorage[scoreKey() + 'Saved']) || 0,
    )
    if (m.safe === 3)
      localStorage[scoreKey() + 'Fast'] = Math.min(
        read(scoreKey() + 'Fast') || Infinity,
        Math.ceil(m.time),
      )
    if (m.safe === 3) localStorage[scoreKey() + 'Clear'] = '1'
  } catch {}
  const end =
    m.outcome === 'Transmission lost'
      ? 'The evacuation channel closed. Steal a patrol code early to keep the full three minutes.'
      : m.outcome === 'Lockdown'
        ? 'The gates sealed. Decode terminals in shadow form to preserve time.'
        : m.outcome === 'Signal lost'
          ? 'The patrol found your body. Next time, detach behind cover. Your rescued civilians made it out.'
          : m.safe === 3
            ? stories[operations.indexOf(operation())][3]
            : 'The transport leaves before the final sweep. You saved lives, but the rescue is incomplete.'
  dialog(
    m.outcome,
    end +
      (m.safe === 3 ? '\n\n' + m.ending : '') +
      '\nCorruption ' +
      m.corruption +
      '% · ' +
      xp() +
      ' XP' +
      '\n\n<b>RESCUED</b>   ' +
      m.safe +
      ' / 3    •    ' +
      time(m.time) +
      '\n<b>SHADOWS USED</b>   ' +
      (3 - m.charges) +
      ' / 3\n<b>TAKEDOWNS</b>   ' +
      m.guards.filter((g) => g.dead).length +
      '\n<b>MEMORIES</b>   ' +
      m.intel.length +
      '   •   ROUTES ' +
      m.access.size +
      '\n<b>BODIES FOUND</b>   ' +
      m.discoveries +
      '    •    RADIO CALLS ' +
      m.calls +
      '\n<b>SCORE</b>   ' +
      score +
      '    •    BEST ' +
      best,
    [
      ...(m.finale && m.safe === 3
        ? [['Decide the fate of the archive', epilogue]]
        : []),
      ...(m.airRaid && m.safe === 3
        ? [
            [
              'Next · Last Light',
              () => {
                select('end')
                deploy()
              },
            ],
          ]
        : []),
      ...(selected === 'city' && m.safe === 3
        ? [
            [
              'Next · Dead Air',
              () => {
                select('air')
                deploy()
              },
            ],
          ]
        : []),
      ...(m.lockdown && m.safe === 3
        ? [
            [
              'Next · Lantern Row',
              () => {
                select('city')
                deploy()
              },
            ],
          ]
        : []),
      ...(!selected && m.safe === 3
        ? [
            [
              'Next · Lockdown',
              () => {
                select(true)
                deploy()
              },
            ],
          ]
        : []),
      ['Redeploy', start],
      ['Title', title],
    ],
    m.finale
      ? '05 / LAST LIGHT'
      : m.airRaid
        ? '04 / DEAD AIR'
        : m.city
          ? '03   /   LANTERN ROW'
          : selected
            ? '02   /   LOCKDOWN'
            : '01   /   NIGHTFALL',
  )
}
function action(code) {
  if (home || paused || m.death) return
  if (m.intro) {
    skip()
    return
  }
  if (m.counter && !['Escape', 'KeyH'].includes(code)) return
  if (code === 'KeyM') return journal()
  if (code === 'KeyT' && m.queueControl()) return
  if (m.body.attack > 0 && !['Escape', 'KeyH', 'Tab'].includes(code)) return
  if (code === 'KeyU') {
    if (m.melee()) sound(125, 42)
    return
  }
  if (code === 'KeyZ') {
    if (m.decoy()) sound(600, 180)
    return
  }
  if (code === 'KeyN') {
    if (m.blink(yaw)) sound(230, 540)
    return
  }
  if (code === 'KeyL' && !m.detached) {
    m.loot()
    return
  }
  if (code === 'KeyJ' && m.gunner) {
    if (m.fire(yaw)) {
      gunshot()
      pitch = Math.min(0.95, pitch + 0.037)
    }
    return
  }
  if (code === 'KeyR' && m.gunner) {
    if (m.reload()) sound(220, 88)
    return
  }
  if (code === 'KeyT') {
    if (m.controlFallen()) sound(210, 550)
    return
  }
  if (m.host) {
    if (code === 'KeyF') {
      const target = m.focusTarget()
      if (!target) return m.say('No patrol in sight', 1)
      yaw = Math.atan2(target.x - m.host.x, m.host.z - target.z)
      pitch = 0.2
      m.host.yaw = Math.PI - yaw
      return
    }
    if (code === 'Space' && m.fire(yaw)) gunshot()
    if (!['Escape', 'KeyH', 'Tab', 'KeyQ', 'KeyE', 'KeyC'].includes(code))
      return
  }
  switch (code) {
    case 'Space':
      if (!m.detached && !m.air) m.air = 0.68
      break
    case 'KeyK':
      if (m.takedown()) sound(310, 65)
      break
    case 'KeyQ':
      m.toggle()
      sound(170, 600)
      break
    case 'KeyG':
      if (m.echo()) sound(870, 200)
      break
    case 'KeyF':
      m.scan()
      sound(620, 160)
      break
    case 'KeyV':
      m.memory()
      break
    case 'KeyR':
      m.possess()
      break
    case 'KeyX':
      if (m.detached && !m.swapped && !m.puppet)
        dialog(
          'Exchange positions?',
          'Your body will move here. This consumes every remaining shadow charge.',
          [
            ['Exchange', () => m.exchange()],
            ['Cancel', () => {}],
          ],
          'ONE-WAY TRANSFER',
        )
      else m.exchange()
      break
    case 'KeyB':
      if (m.detached) {
        m.command = {
          x: Math.sin(m.body.yaw),
          z: Math.cos(m.body.yaw),
          left: 2,
        }
        m.say('Body moving forward • 2 s')
      } else m.say('Detach to command your body.')
      break
    case 'KeyE':
    case 'KeyC':
      if (m.interact(code === 'KeyE' ? 1 : -1) === 'extract')
        dialog(
          'Leave the site?',
          m.safe + ' civilian(s) safe. The others will remain inside.',
          [
            ['Keep searching', () => {}],
            [
              'Leave',
              () => {
                m.outcome = 'Partial extraction'
                result()
              },
            ],
          ],
          'EXTRACTION',
        )
      break
    case 'Tab':
      document.body.classList.toggle('large')
      break
    case 'Escape':
    case 'KeyH':
      pause()
      break
    case 'Crouch':
      mobileCrouch = !mobileCrouch
      break
  }
}
// Swap action keys with the movement cluster in ESDF mode.
function mapped(code) {
  return (
    Object.keys(actions).find((a) => (bindings[a] || a) === code) ||
    (Object.hasOwn(actions, code) ? 'Unbound' : code)
  )
}
function hints(text) {
  return text.replace(/\b(WASD|[A-Z]|Space|Shift|Ctrl|Tab)\b/g, (key) =>
    key === 'WASD'
      ? ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map(keyName).join(' ')
      : keyName(
          { Ctrl: 'ControlLeft', Shift: 'ShiftLeft' }[key] ||
            (key.length === 1 ? 'Key' + key : key),
        ),
  )
}
window.addEventListener('keydown', (e) => {
  if (home || paused || m.death) return
  if (mapped(e.code) !== 'Unbound' && Object.hasOwn(actions, mapped(e.code)))
    e.preventDefault()
  if (
    e.code === 'Escape' ||
    e.code === 'Space' ||
    e.code === 'Tab' ||
    e.code.startsWith('Arrow')
  )
    e.preventDefault()
  if (!e.repeat) action(mapped(e.code))
  keys.add(mapped(e.code))
})
window.addEventListener('keyup', (e) => keys.delete(mapped(e.code)))
window.addEventListener('blur', () => {
  keys.clear()
  joy = [0, 0]
  if (!home && !paused && !m.death && !m.intro) pause()
})
document.querySelector('.radar').onclick = () => action('Tab')
const controls = [
  ['KeyU', 'Stun'],
  ['KeyL', 'Loot'],
  ['KeyJ', 'Fire'],
  ['KeyZ', 'Clone'],
  ['KeyN', 'Blink'],
  ['KeyQ', 'Shadow'],
  ['KeyE', 'Use / ↑'],
  ['KeyC', 'Lift ↓'],
  ['KeyF', 'Scan'],
  ['KeyG', 'Echo'],
  ['KeyV', 'Trace'],
  ['Crouch', 'Sneak'],
  ['KeyR', 'Possess'],
  ['KeyK', 'Knife'],
  ['KeyT', 'Control'],
  ['Space', 'Fire'],
  ['KeyX', 'Swap'],
  ['KeyB', 'Send'],
]
for (const [code, text] of controls) {
  const el = document.createElement('button')
  el.id = 'touch' + code
  el.textContent = text
  el.onclick = () => action(code)
  $('pad').append(el)
}
const normalKeys = $('keys').innerHTML
let guardMode = false
const stick = $('stick')
function joystick(e) {
  if (!stick.hasPointerCapture(e.pointerId)) return
  const r = stick.getBoundingClientRect(),
    x = (e.clientX - r.left - r.width / 2) / 36,
    y = (e.clientY - r.top - r.height / 2) / 36,
    k = Math.max(1, Math.hypot(x, y))
  joy = [x / k, y / k]
  stick.firstElementChild.style.transform =
    'translate(' + joy[0] * 30 + 'px,' + joy[1] * 30 + 'px)'
}
stick.onpointerdown = (e) => {
  stick.setPointerCapture(e.pointerId)
  joystick(e)
}
stick.onpointermove = joystick
stick.onlostpointercapture = () => {
  joy = [0, 0]
  stick.firstElementChild.style.transform = ''
}
let drag, press
$('world').onpointerdown = (e) => {
  if (!home && !paused) {
    press = drag = [e.clientX, e.clientY]
    $('world').setPointerCapture(e.pointerId)
  }
}
$('world').onpointermove = (e) => {
  if (!drag || !$('world').hasPointerCapture(e.pointerId)) return
  yaw += (e.clientX - drag[0]) * 0.006 * [1, 0.55, 1.6][sensitivity]
  pitch = clamp(pitch + (e.clientY - drag[1]) * 0.004, -0.12, 0.64)
  drag = [e.clientX, e.clientY]
}
$('world').onpointerup = (e) => {
  if (
    m.gunner &&
    drag &&
    press &&
    Math.hypot(press[0] - e.clientX, press[1] - e.clientY) < 6
  )
    action('KeyJ')
}
$('world').onlostpointercapture = () => (drag = null)
const radarUpdates = new WeakMap()
function radar(el, p, small) {
  const last = radarUpdates.get(el)
  if (
    last &&
    last.m === m &&
    last.f === p.f &&
    last.actor === m.actor &&
    m.time - last.time < 0.066
  )
    return
  radarUpdates.set(el, { m, f: p.f, actor: m.actor, time: m.time })
  const c = el.getContext('2d'),
    w = el.width,
    h = el.height,
    k = small ? 11 : 8.3
  c.fillStyle = '#061117'
  c.fillRect(0, 0, w, h)
  c.save()
  c.translate(w / 2 - (small ? p.x : 0) * k, h / 2 - (small ? p.z : 5) * k)
  c.scale(k, k)
  const dot = (a, color, r) => {
    c.fillStyle = color
    c.beginPath()
    c.arc(a.x, a.z, r, 0, 7)
    c.fill()
  }
  for (let i = -20; i < 26; i += 4) {
    c.fillStyle = '#10242a'
    c.fillRect(i, -20, 0.08, 50)
    c.fillRect(-25, i, 50, 0.08)
  }
  for (const b of floors[p.f]) {
    c.fillStyle = b.type === 'wall' ? '#789199' : '#344f5e'
    c.fillRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d)
  }
  const pulse = m.pulse
  if (pulse && pulse.f === p.f && m.time - pulse.at < 1) {
    const age = m.time - pulse.at
    c.save()
    c.strokeStyle = pulse.cause === 'Echo' ? '#d9a2ff' : '#ffcd83'
    c.globalAlpha = 1 - age
    c.lineWidth = 0.22
    c.beginPath()
    c.arc(pulse.x, pulse.z, pulse.radius * Math.sqrt(age), 0, Math.PI * 2)
    c.stroke()
    c.restore()
  }
  const drone = m.drone(p.f)
  if (drone) {
    dot(drone, '#ff984777', 2.4)
    dot(drone, '#ffbe61', 0.48)
  }
  if (m.lockdown && !m.dark[p.f]) {
    c.fillStyle = '#ff5432'
    c.fillRect(-4.8, m.sweep - 0.14, 9.6, 0.28)
  }
  if (p.f === m.exit.f) {
    dot(m.exit, '#164732', 2.6)
    dot(m.exit, '#91ffc0', 1)
  }
  for (const a of sites.filter((a) => a.f === p.f))
    dot(
      a,
      {
        gate: '#75eaff',
        core: '#ff382f',
        lift: '#75eaff',
        memory: '#cb8aff',
        lights: '#ffa45c',
        lure: '#ffa45c',
      }[a.type],
      0.58,
    )
  if (m.access.has(p.f))
    for (const hatch of passages[p.f]) {
      dot(hatch, '#ff85cc', 0.91)
      dot(hatch, '#38263b', 0.46)
    }
  for (const a of m.guards) {
    const leader = a.commander && m.access.has(a.f)
    if (
      a.dead ||
      a.f !== p.f ||
      (!small && !leader && !a.aim && a.tag < m.time && dist(p, a) > 8)
    )
      continue
    if (leader) dot(a, '#ffda72', 0.95)
    if (a.freeze > 0 || m.puppet === a) {
      dot(a, '#97dcff', 0.52)
      continue
    }
    if (a.aim > 0) {
      c.save()
      c.strokeStyle = '#ff524b'
      c.lineWidth = 0.24
      c.beginPath()
      c.moveTo(a.x, a.z)
      c.lineTo(m.host.x, m.host.z)
      c.stroke()
      c.restore()
    } else if (a.clue) {
      c.save()
      c.strokeStyle = '#ffca7e'
      c.lineWidth = 0.16
      c.setLineDash([0.4, 0.35])
      c.beginPath()
      c.moveTo(a.x, a.z)
      c.lineTo(a.clue.x, a.clue.z)
      c.stroke()
      c.restore()
      dot(a.clue, '#ffca7e', 0.32)
    }
    c.fillStyle = a.clue ? '#ffbd503d' : '#ff534033'
    c.beginPath()
    c.moveTo(a.x, a.z)
    c.arc(
      a.x,
      a.z,
      (m.dark[p.f] ? (m.lockdown || m.city ? 2.4 : 4) : 8.5) *
        (m.crouch ? 0.62 : 1),
      Math.PI / 2 - a.yaw - 0.85,
      Math.PI / 2 - a.yaw + 0.85,
    )
    c.fill()
    dot(a, a.sees ? '#fff' : a.clue ? '#ffca7e' : '#ff5c59', 0.55)
  }
  for (const a of m.civs)
    if (
      a.f === p.f &&
      a.state !== 'safe' &&
      (a.known || a.state === 'following' || dist(a, p) < 7)
    )
      dot(a, a.state === 'waiting' ? '#ffde67' : '#82ffac', 0.67)
  if (m.detached && m.body.f === p.f) dot(m.body, '#eee', 0.55)
  c.translate(p.x, p.z)
  c.rotate(small ? Math.PI - p.yaw : yaw)
  c.fillStyle = small ? '#fff' : m.detached ? '#d393ff' : '#a5ffdb'
  c.beginPath()
  c.moveTo(0, -1.35)
  c.lineTo(0.85, 1)
  c.lineTo(0, 0.55)
  c.lineTo(-0.85, 1)
  c.fill()
  c.restore()
}
function label(c, p, text, color, y) {
  const q = view.project(p, y)
  if (!q) return
  const [x, yy] = q
  c.textAlign = 'center'
  c.font = 'bold 12px "IBM Plex Mono", monospace'
  const w = c.measureText(text).width
  c.fillStyle = '#071217dd'
  c.fillRect(x - w / 2 - 5, yy - 14, w + 10, 20)
  c.fillStyle = color
  c.fillText(text, x, yy)
}
function hud() {
  const p = m.actor,
    f = p.f,
    d = m.detached,
    c = marks.getContext('2d')
  c.clearRect(0, 0, innerWidth, innerHeight)
  $('intel').textContent = keyName('KeyM') + ' · Intel ' + m.intel.length
  if (m.access.has(f))
    for (const a of passages[f])
      if (dist(p, a) < 10 && clear(a, p))
        label(c, a, a.name.toUpperCase(), '#ff9fd6', 0.55)
  const danger = m.guards.reduce((high, g) => Math.max(high, g.aim || 0), 0)
  const threat = danger > 0
  if (
    guardMode !== !!m.host ||
    (!Object.keys(bindings).length && !$('keys').querySelector('b'))
  ) {
    guardMode = !!m.host
    $('keys').innerHTML = guardMode
      ? '<b>WASD</b> Move · <b>E / C</b> Travel · <b>Drag</b> Aim · <b>F</b> Focus · <b>Space</b> Fire · <b>T</b> Release'
      : normalKeys
  }
  if (m.trap)
    label(
      c,
      m.trap,
      m.trap.lane ? 'SWEEP · MOVE SIDEWAYS' : 'RIFT · MOVE OUT',
      '#ff917b',
      0.65,
    )
  if (m.gunner) {
    // Show the bearing of each attacker even outside the camera view.
    for (const g of m.guards) {
      if (!g.aim) continue
      const bearing = Math.atan2(g.x - p.x, p.z - g.z) - yaw
      const radius = Math.min(innerWidth, innerHeight) * 0.16
      c.save()
      c.translate(innerWidth / 2, innerHeight / 2)
      c.rotate(bearing)
      c.strokeStyle = '#ff634c'
      c.lineWidth = 3 + (4 * g.aim) / aimDelay
      c.beginPath()
      c.arc(0, 0, radius, -Math.PI / 2 - 0.18, -Math.PI / 2 + 0.18)
      c.stroke()
      c.restore()
    }
    const lock = m.aimTarget(yaw)
    const [x, y] = (lock && view.project(lock, 1.22)) || [
      innerWidth / 2,
      innerHeight / 2,
    ]
    c.save()
    c.translate(x, y)
    c.strokeStyle = lock ? '#ff6249' : '#fff'
    c.shadowColor = '#090912'
    c.shadowBlur = 3
    c.lineWidth = 2
    c.beginPath()
    c.arc(0, 0, lock ? 12 : 4, 0, Math.PI * 2)
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2)
      c.moveTo(8, 0)
      c.lineTo(16, 0)
    }
    c.stroke()
    c.restore()
  }
  for (const a of m.guards)
    if (
      !a.dead &&
      a.f === f &&
      (a.boss ||
        a.aim > 0 ||
        a.tag > m.time ||
        (a.commander && m.access.has(f)) ||
        a.sees ||
        ((d || a.clue) && clear(p, a) && dist(p, a) < 10))
    )
      label(
        c,
        a,
        a.boss
          ? 'WARDEN · ' + a.armor + ' PLATES'
          : a.aim > 0
            ? '! AIMING'
            : a.clue
              ? a.clue.watch
                ? 'COVERING'
                : '? ' + a.clue.cause.toUpperCase()
              : a.elite
                ? a.elite.toUpperCase()
                : a.commander && m.access.has(f)
                  ? '★ COMMANDER'
                  : a.hunter && a !== m.puppet
                    ? 'HUNTER'
                    : a === m.puppet
                      ? 'CONTROL'
                      : a.sees
                        ? '! DETECTED'
                        : '◇  ' + Math.round(dist(a, p)) + ' m',
        a.aim > 0 ? '#ff6559' : a.clue ? '#ffca7e' : '#ff7970',
        2.3,
      )
  if (m.rogue) label(c, m.rogue, 'SEVERED', '#ff5656', 2.5)
  if (m.clone?.f === f) label(c, m.clone, 'DECOY', '#dcabff', 2)
  for (const a of m.civs)
    if (
      a.f === f &&
      a.state === 'waiting' &&
      (a.known || (clear(a, p) && dist(a, p) < 11))
    )
      label(c, a, '◆ ' + a.name.toUpperCase(), '#ffdf74', 2.1)
  for (const a of sites)
    if (a.f === f && clear(a, p) && dist(a, p) < 8)
      label(
        c,
        a,
        a.name.toUpperCase(),
        a.type === 'lift' ? '#91eeff' : '#e3c6ff',
        a.type === 'lift' ? 3.25 : 1.98,
      )
  if (f === m.exit.f && dist(p, m.exit) < 18)
    label(c, m.exit, 'EXTRACT', '#83ffc0', 0.48)
  document.body.classList.toggle('shadow', d)
  $('floor').textContent =
    (m.city || m.finale ? '' : '0' + (f + 1) + ' ') + rooms[f].toUpperCase()
  $('lives').textContent = '♥ '.repeat(m.lives) + '♡ '.repeat(3 - m.lives)
  $('lives').setAttribute('aria-label', m.lives + ' lives remaining')
  $('taint').textContent =
    (m.trap
      ? (m.trap.lane ? 'Sweep ' : 'Rift ') +
        Math.ceil(m.trap.until - m.time) +
        's · '
      : '') +
    (m.pulseAt ? 'Pulse ' + Math.ceil(m.pulseAt - m.time) + 's · ' : '') +
    (m.concealed ? 'Concealed · ' : '') +
    'Corruption ' +
    m.corruption +
    '%'
  $('taint').classList.toggle('high', m.corruption >= 50)
  $('mode').textContent = m.host
    ? 'Guard · ' + Math.ceil(m.left) + 's'
    : m.puppet
      ? 'Possession ' + Math.ceil(m.timer) + 's'
      : d
        ? 'Shadow  ' + Math.ceil(m.left) + 's'
        : m.crouch
          ? 'Crouching'
          : 'Physical'
  const charges = $('charges')
  if (charges.dataset.value !== String(m.charges)) {
    charges.dataset.value = m.charges
    for (let i = 0; i < 3; i++)
      charges.children[i].classList.toggle('lit', i < m.charges)
  }
  $('power').textContent = m.gunner
    ? m.gunner.loading
      ? 'Reloading…'
      : 'Pistol ' + m.gunner.mag + ' / ' + m.gunner.reserve + ' · R reload'
    : d
      ? m.scans +
        (m.scans === 1 ? ' tag · ' : ' tags · ') +
        m.uses +
        (m.uses === 1 ? ' use' : ' uses')
      : m.charges + ' / 3 shadows'
  $('objective').textContent = m.finale
    ? f === 8 && !m.guards[8].dead
      ? m.guards[8].armor
        ? 'Cut west link'
        : 'Defeat Warden'
      : m.civs.find((a) => a.f === f && a.state === 'waiting')?.name
        ? 'Rescue ' +
          m.civs.find((a) => a.f === f && a.state === 'waiting').name
        : m.team.length
          ? f === 5
            ? 'Extract'
            : 'South gate'
          : 'North gate'
    : !m.unlocked[f]
      ? m.airRaid
        ? 'Steal guard codes'
        : 'Decode violet terminal'
      : m.team.length
        ? 'Escort to extraction'
        : m.civs.some((a) => a.f === f && a.state === 'waiting')
          ? 'Locate ' +
            m.civs.find((a) => a.f === f && a.state === 'waiting').name
          : m.city
            ? f === 3
              ? 'Find a roof ladder'
              : 'Return to street'
            : 'Search other floors'
  $('rescue').textContent = m.safe + '/3 safe • ' + m.team.length + ' following'
  $('notice').classList.toggle('incoming', threat || !!m.counter)
  $('notice').textContent = m.counter
    ? 'Guard down'
    : threat
      ? 'TAKE COVER · ' + (aimDelay - danger).toFixed(1) + 's'
      : m.noteTime > 0
        ? hints(m.hint)
        : ''
  $('watch').hidden = !d
  if (d) {
    radar($('bodyFeed'), m.body, true)
    $('danger').textContent =
      (m.city || m.finale ? rooms[m.body.f] : 'F' + (m.body.f + 1)) +
      ' • ' +
      (m.heat > 0
        ? 'DANGER • Q RECALL'
        : Math.round(dist(m.body, p)) + ' m away')
  }
  const reporting = m.report?.until > m.time
  const clue = m.guards.find((g) => g.clue && g.f === f && dist(p, g) < 8)
  $('signal').textContent = m.host
    ? reporting && m.report.text.startsWith('Commander')
      ? m.report.text
      : threat
        ? 'F · Face attacker'
        : 'F · Focus / Space · Fire'
    : reporting
      ? m.report.text
      : clue
        ? 'Investigating · ' + clue.clue.cause
        : m.puppet
          ? 'Guard control'
          : d
            ? 'G · Echo 10 m'
            : m.running
              ? 'Loud · 4 m'
              : 'Quiet'
  $('signal').classList.toggle('warn', !!(reporting || clue || m.running))
  $('heat').textContent = m.host
    ? threat
      ? 'Targeted'
      : m.guards.some((g) => g.engaged)
        ? 'In cover'
        : 'Disguised'
    : m.invulnerable > 0
      ? 'Protected ' + Math.ceil(m.invulnerable) + 's'
      : m.heat > 0
        ? 'Exposure ' + Math.ceil(m.heat) + '%'
        : m.alarm > 0
          ? 'Searching'
          : m.dark[f] > 0
            ? 'Dark ' + Math.ceil(m.dark[f]) + 's'
            : 'Hidden'
  $('heat').style.color = threat || m.heat > 0 ? '#ff886b' : '#a7f1d9'
  $('meter').firstElementChild.style.width =
    (threat ? (100 * danger) / aimDelay : m.heat) + '%'
  $('clock').textContent = m.airRaid
    ? 'AIR ' + time(Math.ceil(m.remaining))
    : m.lockdown
      ? 'LOCK ' + time(Math.ceil(m.remaining))
      : time(m.time)
  $('clock').classList.toggle(
    'urgent',
    (m.airRaid || m.lockdown) && m.remaining < 60,
  )
  const target = m.target()
  const ready = m.knifeTarget()
  const fallen = m.fallenTarget()
  for (const [code] of controls) $('touch' + code).hidden = !!m.host
  $('touchKeyF').hidden = false
  $('touchKeyF').textContent = m.host ? 'Focus' : 'Scan'
  $('touchSpace').hidden = d && !m.host
  $('touchSpace').textContent = m.host ? 'Fire' : 'Jump'
  $('touchKeyT').hidden = !m.host && !fallen && !m.body.attack
  $('touchKeyT').textContent = m.host
    ? 'Release'
    : m.body.queued
      ? 'Cancel'
      : 'Control'
  $('touchKeyG').hidden = !!m.host || !d || !!m.puppet
  const controlled = m.host || m.puppet
  const lift = target?.type === 'lift'
  const down = lift && !m.city && f > 0
  $('touchKeyC').hidden = d && !down
  $('touchKeyE').hidden =
    !!controlled &&
    (!target ? !!m.host || m.radioUsed : lift && !m.city && f === 2)
  $('touchKeyE').textContent = lift
    ? m.city
      ? f === 3
        ? 'Climb'
        : 'Descend'
      : 'Lift ↑'
    : target?.type === 'gate'
      ? 'Cross'
      : target?.type === 'passage'
        ? 'Passage'
        : m.puppet
          ? 'Radio'
          : 'Use / ↑'
  $('touchKeyK').hidden = d
  $('touchKeyR').hidden = !d && !m.armed
  $('touchKeyR').textContent = m.gunner ? 'Reload' : 'Possess'
  $('touchKeyU').hidden = d || !m.guards.some((g) => !g.dead && dist(p, g) < 2)
  $('touchKeyL').hidden = !fallen
  $('touchKeyJ').hidden = !m.armed || d
  $('touchKeyZ').hidden = $('touchKeyN').hidden = !d || !!m.host || !!m.puppet
  $('touchCrouch').hidden = d
  $('touchKeyV').hidden = m.finale || m.city
  $('touchKeyB').hidden = $('touchKeyX').hidden = !d || !!m.host || !!m.puppet
  $('touchKeyK').classList.toggle('ready', !!ready)
  $('prompt').classList.toggle('ready', !!ready)
  $('prompt').textContent =
    m.host || m.counter
      ? ''
      : m.body.attack
        ? m.body.queued
          ? 'Control queued · T to cancel'
          : 'T · Take control after strike'
        : fallen
          ? 'T · Control 60s / L · Take pistol'
          : ready
            ? 'K · Knife takedown'
            : m.puppet
              ? m.radioUsed
                ? 'WASD · Control guard / R · Release'
                : 'E · Stand down / R · Release'
              : d && !m.possessed && m.guards.some((a) => touches(a, p))
                ? 'R · Possess guard'
                : target
                  ? {
                      gate: 'E · Enter ' + target.name,
                      core: 'E · Sever Warden link',
                      passage: 'E · Cross ' + target.name,
                      lift: m.city
                        ? f === 3
                          ? 'E · Climb to roof'
                          : 'E · Descend to street'
                        : (f < 2 ? 'E ↑ Up  ' : '') +
                          (f > 0 ? 'C ↓ Down' : '') +
                          ' · Lift',
                      memory: selected
                        ? m.unlocked[f]
                          ? 'Tracker offline'
                          : d
                            ? 'V · Decode tracker'
                            : 'E · Override −20s or Q then V'
                        : 'V · Read shadow memory',
                      civilian: d
                        ? 'E · Mark civilian'
                        : 'E · Escort ' + target.name,
                      lure: 'E · Distract patrols',
                      lights:
                        m.airRaid && !m.unlocked[3] && f === 3 && !d
                          ? 'E · Override codes −45s'
                          : 'E · Cut lights',
                      exit: m.safe
                        ? 'E · Extract early'
                        : m.city
                          ? 'Safe zone · Bring civilians here'
                          : 'Green zone · Bring civilians here',
                    }[target.type]
                  : d && m.left < 6
                    ? 'Recall imminent · Q'
                    : ''
  if (controlled && target) {
    $('prompt').textContent = lift
      ? m.city
        ? f === 3
          ? 'E · Climb to roof'
          : 'E · Descend to street'
        : (f < 2 ? 'E ↑ Up  ' : '') + (down ? 'C ↓ Down' : '') + ' · Lift'
      : 'E · Cross ' + target.name
  }
  if (Object.keys(bindings).length) {
    $('prompt').textContent = hints($('prompt').textContent)
    $('keys').textContent = hints(
      guardMode
        ? 'WASD Move · E / C Travel · F Focus · Space Fire · T Release'
        : 'WASD Move · E Use · F Scan · K Knife · T Control · H Guide',
    )
  }
  $('mtitle').textContent = document.body.classList.contains('large')
    ? 'TAP TO CLOSE'
    : 'RADAR'
  radar($('map'), p, false)
}
function loop(ms) {
  const dt = Math.min(1, (ms - last) / 1000)
  adapt(dt)
  last = ms
  ambience(dt)
  if (!paused) {
    if (m.intro > 0) {
      const before = m.intro
      m.intro = Math.max(0, m.intro - dt)
      if (before > 8 && m.intro <= 8)
        caption(operations.indexOf(operation()), false)
      if (before > 4 && m.intro <= 4)
        caption(operations.indexOf(operation()), true)
      if (!m.intro) skip()
      view.draw(m, ms / 1000, yaw, pitch, false)
      requestAnimationFrame(loop)
      return
    }
    if (!home) {
      playTime += dt
      const key = (a, b) => Number(keys.has(a) || keys.has(b))
      const right =
          key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft') + joy[0],
        forward = key('KeyW', 'ArrowUp') - key('KeyS', 'ArrowDown') - joy[1]
      const dx = Math.cos(yaw) * right + Math.sin(yaw) * forward,
        dz = Math.sin(yaw) * right - Math.cos(yaw) * forward
      const steps = Math.ceil(dt * 60)
      const wasDown = !!m.death,
        checkpoint = m.checkpoint
      const counter = m.counter
      const attack = m.body.attack
      for (let i = 0; i < steps; i++) {
        m.update(
          dt / steps,
          dx,
          dz,
          keys.has('ShiftLeft') || keys.has('ShiftRight'),
          mobileCrouch || keys.has('ControlLeft'),
          drag || keys.has('ControlLeft') ? yaw : null,
        )
        if ((!wasDown && m.death) || m.counter !== counter) break
      }
      if (m.checkpoint !== checkpoint) saveRun()
      if (!counter && m.counter) {
        gunshot()
        keys.clear()
        joy = [0, 0]
        stick.firstElementChild.style.transform = ''
      }
      if (
        !m.death &&
        attack > knifeDuration - knifeContact &&
        m.body.attack <= knifeDuration - knifeContact
      )
        sound(105, 34)
      if (m.death) {
        if ($('loss').hidden) {
          if (m.death.shooter) gunshot()
          keys.clear()
          joy = [0, 0]
          $('hud').hidden = true
          $('loss').hidden = false
          document.body.className = ''
          marks.getContext('2d').clearRect(0, 0, marks.width, marks.height)
        }
        $('loss').querySelector('strong').textContent = m.lives
          ? 'Agent down'
          : 'Mission failed'
        $('retry').textContent =
          (m.lives
            ? m.lives +
              (m.lives === 1 ? ' life' : ' lives') +
              ' left · Respawning in '
            : 'Restarting in ') +
          Math.ceil(3 - m.death.age) +
          's'
        if (m.restartDue) {
          if (m.respawn()) {
            yaw = 0
            pitch = 0.36
            mobileCrouch = false
            $('loss').hidden = true
            $('hud').hidden = false
          } else start()
        }
      } else if (m.outcome) result()
    }
    view.draw(m, ms / 1000, yaw, pitch, home)
    if (!home && !m.death) hud()
  }
  requestAnimationFrame(loop)
}
try {
  view = new View()
  applyGraphics()
  $('loading').hidden = true
  requestAnimationFrame(loop)
} catch (error) {
  $('loading').textContent =
    '3D rendering unavailable. Enable WebGL 2 and reload.'
  console.error(error)
}
