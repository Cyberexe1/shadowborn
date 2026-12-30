# SHADOWBORN · Last Light

A third-person stealth game built with Three.js and Vite. Find Mira, Dev and Noor across three floors of a research facility, evade nine guards and escort the survivors to the green square outside. Leave early after a rescue, save all three or get captured.

## Field guide

You have three detachments per mission. Each lasts 30 seconds and ends immediately on recall. Guards see your abandoned body while you scout. Use the body radar to watch for trouble. Each trip allows five distinct patrol tags and two interactions with light relays or intercoms. Scanning reveals nearby civilians through walls. You must approach in person to escort them.

| Input | Action |
| --- | --- |
| WASD or arrows, drag | Move and rotate camera |
| Shift, Ctrl, Space | Sprint, sneak, jump |
| T or Control | Take over a nearby fallen guard once for 60 seconds. T or Q releases control early. |
| Space, click or Fire while controlling a fallen guard | Drag to aim, then fire the pistol at the patrol marked by the red ring. |
| L, J, R | Take a pistol from an unused fallen guard, fire, reload |
| U | Stun a close unarmored enemy for 1.8 seconds. Four-second cooldown. |
| Z, N | Leave a decoy or blink up to six metres forward while detached |
| K or Knife | Perform a lethal takedown when the gold prompt appears behind a guard |
| Q, F, V | Detach or recall, scan, read a violet memory |
| G or Echo | Spend one shadow interaction to draw guards to a fixed location |
| E, C | Interact or take lift up, take lift down |
| R | Enter a violet cast shadow and possess its guard once for up to ten seconds |
| X | Exchange position and spend all remaining charges before starting an escort |
| B | Send the body forward for two seconds |
| Tab, Esc | Map, pause |

Try the west entrance first. The north lift serves every floor. Rest behind cover if the exposure bar rises. A blackout shortens sight lines for 25 seconds. The entire mission can be completed on foot.

## Run locally

Use Node.js 22.12+ and a WebGL 2 browser.

```sh
npm ci
npm test
npm run dev
```

Run `npm run build` for the static production build in `dist/`. Run `npm run preview` to serve that build locally.

The mission simulation and automated tests run independently of the renderer. The game generates the environment and character models in code. Audio effects are opt-in. The browser stores the last selected operation, best score, highest rescue count and completion per mission. Continue resumes the most recent partial rescue checkpoint in your browser.

## Campaign

Choose any mission on the title screen. Completing Nightfall with three rescues gives you a direct route to Lockdown.

**01 / Nightfall** — Explore Blacksite 09 at your own pace. Learn the patrols and bring everyone home.

**02 / Lockdown** — Return to the site under emergency lighting. Four minutes remain before the gates close. New patrol routes and three different survivors change the rescue order. On each floor, take your shadow to the violet terminal near the central entrance and press V to disable the survivor’s tracker. You can also press E there in person for a 20-second penalty. Each terminal marks that floor’s survivor on radar. A red beam sweeps the central passage and raises exposure even when your body is unattended. Cut the light relay before crossing to suspend it for 25 seconds.

**03 / [Lantern Row](https://shadowborn-seven.vercel.app/?mission=3)** — Start in the green square, where patrols cannot spot your body. Search the near west and middle east houses for Asha and Ravi. Cyan ladders in both southern houses lead to two terraces connected by a skybridge. Press E to climb or descend. Leela is on the northeast roof. Avoid red hunters while scouting. They can force a recall if they catch your shadow. Orange power relays interrupt their tracking for 25 seconds.

### Shadow possession

Living and fallen guards both use A or Left Arrow to move left, E to ride up and C to ride down. Use E in either direction on rooftop ladders, gates and unlocked passages. On touchscreens use the travel buttons that appear nearby. Only the guard changes floors. The original body stays where you left it and the possession timer keeps running.

In all five missions, detach with Q and walk into the silhouette cast by a patrol. It turns mint when you are in range. Press R to take control and steer with WASD. Away from travel points, E sends a single stand-down order to other guards within 12 metres on the same level. They pause for eight seconds. R releases the guard and returns control to your shadow. Possession is available once per mission for up to ten seconds, limited by the remaining detachment time.

## Dead Air and campaign hub

[04 / Dead Air](https://shadowborn-seven.vercel.app/?mission=4) revisits Lantern Row with a three-minute evacuation window. Enter a patrol shadow and press R to copy the rescue codes. If you miss your chance, use the street relay in person for a 45-second penalty. The orange circle marks the surveillance drone. It detects an unattended body too. Cut power to disable surveillance on your current level for 25 seconds.

The campaign hub lets you choose any of five missions. Copy link shares the selected operation. Service record tracks best scores, highest rescue counts and fastest full clears in this browser. The total sums the best rescue count for each mission. Times are recorded from this update onward.

### Knife takedowns

Your character carries a knife in human form. Sneak behind a guard or hunter and use K or the Knife button when the gold prompt appears. The game checks the guard’s facing direction, distance, level and intervening cover. Press T during a takedown to control that guard automatically after the animation. Press T again during the strike to cancel. For a later takeover, stand within 2.6 metres of a fallen guard and press T. This works even with zero shadow charges. The body you leave behind remains vulnerable. The pistol targets living guards within 24 metres on your floor with clear sight. Nearby patrols investigate shots. You can take over each defeated guard once, including those shot with the pistol. The mission report counts takedowns. Civilians cannot be targeted.

### Patrol awareness and Echo

Sprinting sends out a four-metre sound pulse. Walking and crouching are quiet. Guards who hear footsteps investigate where they heard them. An unobstructed sighting lasting 0.8 seconds lets a patrol report your last location to teammates within 11 metres on the same level. Discovering a fallen guard can also trigger a call. The report screen counts discoveries and successful calls for backup.

While detached, press G or tap Echo to create a ten-metre distraction at your shadow’s location. Move away or recall to leave guards searching that spot for up to seven seconds. Walls and floors block sound. Echo shares your two interactions per detachment with relays and intercoms. Amber dots and dashed lines show investigating patrols and their destinations on radar.

### Gunfire and automatic restart

Lethal mode is the default. A guard who sees your physical body fires immediately. Each mission starts with three lives. Each hit or full exposure costs one life. After three seconds you respawn at extraction with three seconds of protection. Completed rescues, spent resources and patrol states persist. Civilians you were escorting wait where you left them. Losing the third life starts the mission over with a fresh clock, patrols and charges. Records from previous runs are kept. A detached shadow is invisible to ordinary patrols, but the body it leaves behind remains vulnerable. Hunters can still interrupt a shadow link.

Use Esc or the pause button and select **Restart in Classic** for the slower exposure rules. You can switch back with **Restart in Lethal**. This choice is saved locally. Gunshots follow the sound toggle. Both modes include animated impacts for knife takedowns.

### Moving and surviving as a fallen guard

Move with WASD or the joystick. A light stick input walks slowly. Shift sprints. Drag to aim or hold Ctrl while moving to strafe. F or Focus faces the guard closest to firing, or the nearest visible patrol if nobody is aiming. Use Space, click, or tap Fire to shoot.

Your disguise holds until you fire. Patrols that identify the shooter take 1.35 seconds to aim. The countdown and red arcs show when and where they will fire. Block their view to reset their aim, shoot back, or release with T. Witnesses who only see a teammate fall investigate that location. Losing the controlled guard returns you to your body with no life deducted. Your original body remains vulnerable.

### Guard memories and hidden passages

Use T on a fallen guard to recover their recollection. Press M or tap **Intel** to pause and read it. Earlier records are accessible from the journal. The pass is applied automatically. It reveals local survivors, shows nearby patrols on that level for 15 seconds, and tracks the commander with a gold ring. In Lockdown it disables that floor's tracker. In Dead Air it copies the rescue codes without a time penalty.

Return to your body and press E at either pink hatch. Followers come with you. A guard within 1.3 metres of the far end blocks travel. These routes are instant transfers. Memory records and access survive respawns and reset on a new run.

| Area | Passage |
| --- | --- |
| Intake | Records chute |
| Laboratory | Freight line |
| Archive | Archive tunnel |
| Lantern Row | Storm drain |
| Skybridge | Cable car |

Commanders wear gold chevrons and can radio farther than other patrols. When they identify a possessed shooter, they can send up to two nearby reserves to flank the last reported position. Investigators plan routes around solid cover. They must regain sight to fire.


### 05 / [Last Light](https://shadowborn-seven.vercel.app/?mission=5)

Follow cyan gates north from Pine Ridge. Escort Jai from Fort Nine and Anya from Mercy Ward. In Deep Lab the Warden has two armor plates and pulses every nine seconds to recall exposed shadows. Use the west link in person to strip the armor and stun the Warden for seven seconds, or break the plates with gunfire. Defeat the Warden before escorting Dr Sen. Go south through the gates to bring everyone to the green square.

### Costs and consequences

A living possession adds 25 corruption, a fallen guard 32, a nine-second clone 14 and a blink 12. Each clone or blink spends one shadow interaction. At 50% nearby guards sense a detached shadow. Shelter in the outer portion of a guard's cast shadow. At 75% the link briefly resists motion every five seconds. At 100% your shadow separates and pursues your body after a two-second head start. Return to extraction to stabilize. Evacuating a civilian removes 18 points. Full rescues can end with Daybreak, Afterimage or The Other Side.

### Equipment and progression

Choose between using a fallen guard as a host and taking the pistol. Each gun starts with a six-round magazine and one spare. J or click fires and R reloads. In guard mode Space also fires. Reloading takes 1.4 seconds. Weapon pickup consumes that guard's control opportunity.

Partial rescues create local checkpoints at extraction. Continue restores saved rescues, patrol positions, ammunition, lives, elapsed time, corruption and route access. Temporary effects reset. Refreshing loses progress since the checkpoint. Each additional civilian in a mission's best record earns 100 XP. Open Skills & settings → Skill tree. Spend 100 XP per rank across Recon, Combat and Resolve. Each track branches in two and requires both paths for its final rank. Learned effects stack. Refund all points to change builds without losing XP. Reach extends detachments to 40 seconds. Quick Hands reloads in 0.72 seconds. Calm cuts each corruption increase by six. Keyboard lets you rebind individual actions, swap conflicts and restore WASD or ESDF. Escape remains available for pausing. Graphics includes three fixed presets and Adaptive, which adjusts resolution using three-second frame samples.

Sound is optional. An original percussion loop fades in during alarms, high corruption and boss attacks. It fades out during exploration. Patrol exchanges and survivor dialogue also appear in subtitles. Radio speech depends on the browser's speech synthesis support. The game uses procedural, articulated Three.js characters and real-time camera introductions. Press Space to skip.

### Campaign presentation and character motion

Each operation opens with a twelve-second sequence with an archived recording and a radio exchange. Skip with Space or the on-screen button. The mission clock starts after the exchange. The reduced-motion preference holds the three camera shots still. Each complete evacuation leads into the next chapter, while corruption influences the ending. After a full Last Light rescue, broadcast the evidence or erase the archive to resolve the story.

The original stylized characters use a skinned mesh with animated bones. Walking, sprinting, strafing and crouching use a distance-driven stride and a two-link leg solver in `motion.js`. Levels are built on first entry and reused. Run `npm test` for the mission and gait tests.

### Patrol coordination and close combat

Press U or Stun within 1.7 metres of an unarmored patrol. Arun steps in for a left jab and recovers before movement resumes. The stun lasts 1.8 seconds and the cooldown lasts four seconds. A reported sighting, fallen guard or human pistol shot can now send nearby patrols to separate observation posts. A COVERING label marks a responder. They watch the reported position until the clue expires. The separate commander flank and controlled-guard aim mechanics remain active.

### Character and movement credits

- The head in `portrait.js` is cropped and rescaled from the [MakeHuman hm08 base mesh](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj), explicitly released under CC0 by Data Collection AB, Joel Palmius and Jonas Hauquier. Skin shading, hair, equipment and costumes use game-generated materials and geometry.
- The stun in `strike.js` uses chest yaw and arm directions sampled every second frame from frames 3891 through 3939 of [CMU boxing 14_01](https://github.com/una-dinosauria/cmu-mocap/blob/master/data/014/14_01.bvh), retargeted to the game skeleton. BVH conversion by Bruce Hahne. [Usage and attribution](https://github.com/una-dinosauria/cmu-mocap/blob/master/READMEFIRST.txt). The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

### Full-body rig and knife animation

The player, guards and civilians wear a continuous skinned garment derived from the CC0 [MakeHuman hm08 clothing helper](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj). The garment in `uniform.js` has 2,674 vertices. Each blends between two of ten joint slots. A procedural woven texture, camouflage for guards and rounded equipment sit on the existing stylized rig.

For a rear takedown, press K when prompted. T queues a takeover after recovery. The camera moves closer on desktop, leaves additional space in portrait and stays in the normal gameplay view with reduced motion enabled.

The paired action blends two separate CMU recordings with the game's authored footwork, weapon orientation and fall. [Swordplay 02_08](https://github.com/una-dinosauria/cmu-mocap/blob/master/data/002/02_08.bvh) supplies frames 795–927 and [RugPullFall 90_18](https://github.com/una-dinosauria/cmu-mocap/blob/master/data/090/90_18.bvh) supplies frames 76–160, sampled every third frame. Frame 843 aligns with contact at 0.4 seconds. The CMU attribution and conversion credits above apply to both recordings.


### Last Light patrols and boss warnings

Trackers hear sounds at 1.6 times the usual distance and investigate faster. Marksmen see farther inside a narrower cone. In Deep Lab, the Warden marks a stationary circle or a lane when he has a clear view. Leave the circle or step sideways before the countdown ends. The second phase shortens the delay after one armor plate breaks. The west link disables both attacks. The original nine-second pulse still threatens a detached shadow.
