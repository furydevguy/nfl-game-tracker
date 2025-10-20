"use client";
import React, { useEffect, useRef, useState } from "react";

/**
 * Space Rogues — a single-file canvas game for Next.js App Router.
 * Drop into app/space/page.tsx and visit /space.
 */

type V2 = { x: number; y: number };
type Circle = { x: number; y: number; r: number };
type Bullet = {
  pos: V2;
  vel: V2;
  life: number;
  friendly: boolean; // player or enemy
};
type Missile = {
  pos: V2;
  vel: V2;
  life: number;
  friendly: boolean;
  turnRate: number;
  targetId?: string;
};
type Particle = {
  pos: V2;
  vel: V2;
  life: number;
  color: string;
  size: number;
};
type Asteroid = {
  id: string;
  pos: V2;
  vel: V2;
  r: number;
  rot: number;
  rotVel: number;
  hp: number;
  verts: V2[];
};
type Powerup = {
  id: string;
  pos: V2;
  vel: V2;
  r: number;
  kind: "heal" | "missiles" | "energy";
  life: number;
};
type AIKind = "raider" | "sentry";
type Enemy = {
  id: string;
  kind: AIKind;
  pos: V2;
  vel: V2;
  dir: number; // radians
  hp: number;
  fireCd: number;
  brainCd: number;
  state: "patrol" | "attack" | "evade";
  cooldownMissile: number;
  color: string;
};
type Player = {
  pos: V2;
  vel: V2;
  dir: number;
  hp: number; // 0..100
  lives: number;
  invuln: number; // frames
  energy: number; // 0..100 (boost)
  bulletsCd: number;
  missiles: number;
  score: number;
};

function rand(min: number, max: number) {
  return Math.random() * (max - min) + min;
}
function clamp(n: number, a: number, b: number) {
  return Math.max(a, Math.min(b, n));
}
function len(v: V2) {
  return Math.hypot(v.x, v.y);
}
function norm(v: V2, d = 1): V2 {
  const l = len(v) || 1;
  return { x: (v.x / l) * d, y: (v.y / l) * d };
}
function add(a: V2, b: V2): V2 {
  return { x: a.x + b.x, y: a.y + b.y };
}
function sub(a: V2, b: V2): V2 {
  return { x: a.x - b.x, y: a.y - b.y };
}
function mul(a: V2, s: number): V2 {
  return { x: a.x * s, y: a.y * s };
}
function wrap(pos: V2, w: number, h: number): V2 {
  let x = pos.x, y = pos.y;
  if (x < -20) x = w + 20;
  if (x > w + 20) x = -20;
  if (y < -20) y = h + 20;
  if (y > h + 20) y = -20;
  return { x, y };
}
function circlesCollide(a: Circle, b: Circle) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const r = a.r + b.r;
  return dx * dx + dy * dy <= r * r;
}
function id(prefix = "id") {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

const SHIP_COLORS = ["#7ef9ff", "#ffe700", "#ff7eb6", "#8fff85", "#c299ff"];

export default function Page() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hudRef = useRef<HTMLDivElement | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!mounted) return;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    let raf = 0;

    // Handle DPR & resize
    const state = {
      w: 1200,
      h: 800,
      running: true,
      wave: 1,
      inputs: {
        up: false,
        down: false,
        left: false,
        right: false,
        shoot: false,
        missile: false,
        boost: false,
      },
      player: {} as Player,
      bullets: [] as Bullet[],
      missiles: [] as Missile[],
      particles: [] as Particle[],
      asteroids: [] as Asteroid[],
      enemies: [] as Enemy[],
      powerups: [] as Powerup[],
      gameOver: false,
      flash: 0,
      time: 0,
    };

    function fit() {
      const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
      const rect = canvas.parentElement!.getBoundingClientRect();
      state.w = Math.floor(rect.width);
      state.h = Math.floor(rect.height);
      canvas.width = Math.floor(state.w * dpr);
      canvas.height = Math.floor(state.h * dpr);
      canvas.style.width = `${state.w}px`;
      canvas.style.height = `${state.h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const onResize = () => fit();
    window.addEventListener("resize", onResize);
    fit();

    // Init world
    function reset() {
      state.wave = 1;
      state.bullets = [];
      state.missiles = [];
      state.particles = [];
      state.asteroids = [];
      state.enemies = [];
      state.powerups = [];
      state.gameOver = false;
      state.flash = 0;
      state.time = 0;
      state.player = {
        pos: { x: state.w / 2, y: state.h / 2 },
        vel: { x: 0, y: 0 },
        dir: -Math.PI / 2,
        hp: 100,
        lives: 3,
        invuln: 120,
        energy: 100,
        bulletsCd: 0,
        missiles: 3,
        score: 0,
      };
      spawnWave();
    }

    function spawnAsteroid(centerBias = false, size: number = rand(36, 64)) {
      const edge = Math.floor(rand(0, 4));
      const margin = 30;
      const pos =
        edge === 0
          ? { x: rand(0, state.w), y: -margin }
          : edge === 1
          ? { x: state.w + margin, y: rand(0, state.h) }
          : edge === 2
          ? { x: rand(0, state.w), y: state.h + margin }
          : { x: -margin, y: rand(0, state.h) };
      const velocity = norm(
        centerBias
          ? sub({ x: state.w / 2, y: state.h / 2 }, pos)
          : { x: rand(-1, 1), y: rand(-1, 1) },
        rand(0.4, 1.2)
      );
      const verts: V2[] = [];
      const steps = Math.floor(rand(8, 13));
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const rr = size * rand(0.7, 1.1);
        verts.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr });
      }
      return {
        id: id("ast"),
        pos,
        vel: velocity,
        r: size,
        rot: rand(0, Math.PI * 2),
        rotVel: rand(-0.01, 0.01),
        hp: Math.max(1, Math.floor(size / 20)),
        verts,
      } as Asteroid;
    }

    function spawnEnemy(kind: AIKind = (Math.random() < 0.5 ? "raider" : "sentry")): Enemy {
      const pos = { x: rand(0, state.w), y: rand(0, state.h) };
      const color = kind === "raider" ? "#ff847c" : "#7bb4ff";
      return {
        id: id("foe"),
        kind,
        pos,
        vel: { x: rand(-0.5, 0.5), y: rand(-0.5, 0.5) },
        dir: rand(0, Math.PI * 2),
        hp: kind === "raider" ? 45 : 65,
        fireCd: 60,
        brainCd: 0,
        state: "patrol",
        cooldownMissile: 180,
        color,
      };
    }

    function spawnWave() {
      const nAst = 4 + state.wave;
      const nFoe = Math.min(1 + Math.floor(state.wave / 2), 5);
      for (let i = 0; i < nAst; i++) state.asteroids.push(spawnAsteroid(true, rand(40, 70)));
      for (let i = 0; i < nFoe; i++) state.enemies.push(spawnEnemy());
    }

    reset();

    // Input
    function onKey(e: KeyboardEvent, down: boolean) {
      const k = e.key.toLowerCase();
      if (k === "w" || e.key === "ArrowUp") state.inputs.up = down;
      if (k === "s" || e.key === "ArrowDown") state.inputs.down = down;
      if (k === "a" || e.key === "ArrowLeft") state.inputs.left = down;
      if (k === "d" || e.key === "ArrowRight") state.inputs.right = down;
      if (k === " ") {
        state.inputs.shoot = down;
        if (down) shoot(state.player);
      }
      if (k === "f") {
        state.inputs.missile = down;
        if (down) launchMissile(true);
      }
      if (k === "shift") state.inputs.boost = down;
      if (k === "p" && down) state.running = !state.running;
      if (k === "r" && down && state.gameOver) reset();
      // prevent page scroll on space/up/down
      if ([" ", "ArrowUp", "ArrowDown"].includes(e.key)) e.preventDefault();
    }
    window.addEventListener("keydown", (e) => onKey(e, true), { passive: false });
    window.addEventListener("keyup", (e) => onKey(e, false));

    // Shooting
    function shoot(who: Player | Enemy) {
      if ("lives" in who) {
        // player
        if (state.player.bulletsCd > 0) return;
        state.player.bulletsCd = 10;
      } else {
        const foe = who as Enemy;
        if (foe.fireCd > 0) return;
        foe.fireCd = foe.kind === "raider" ? 28 : 36;
      }
      const dir = "lives" in who ? state.player.dir : (who as Enemy).dir;
      const pos = "lives" in who ? state.player.pos : (who as Enemy).pos;
      const speed = 7;
      const muzzle = add(pos, { x: Math.cos(dir) * 16, y: Math.sin(dir) * 16 });
      state.bullets.push({
        pos: { ...muzzle },
        vel: add(mul({ x: Math.cos(dir), y: Math.sin(dir) }, speed), "lives" in who ? state.player.vel : (who as Enemy).vel),
        life: 75,
        friendly: "lives" in who,
      });
      // muzzle flash particles
      for (let i = 0; i < 6; i++) {
        state.particles.push({
          pos: { ...muzzle },
          vel: add(mul({ x: Math.cos(dir), y: Math.sin(dir) }, rand(1, 3)), mul({ x: rand(-1, 1), y: rand(-1, 1) }, 0.6)),
          life: rand(10, 20),
          color: "white",
          size: rand(1, 2),
        });
      }
    }

    function launchMissile(friendly: boolean) {
      if (friendly) {
        if (state.player.missiles <= 0) return;
        state.player.missiles--;
      }
      const origin = friendly ? state.player.pos : state.enemies[0]?.pos ?? { x: rand(0, state.w), y: rand(0, state.h) };
      const dir = friendly ? state.player.dir : rand(0, Math.PI * 2);
      const v = add(mul({ x: Math.cos(dir), y: Math.sin(dir) }, 4), friendly ? state.player.vel : { x: 0, y: 0 });
      state.missiles.push({
        pos: { ...origin },
        vel: v,
        life: 220,
        friendly,
        turnRate: friendly ? 0.09 : 0.06,
      });
    }

    // Game Loop
    function step() {
      state.time++;
      // regen
      if (state.player.energy < 100 && state.time % 2 === 0) state.player.energy += 0.5;
      if (state.player.bulletsCd > 0) state.player.bulletsCd--;
      if (state.player.invuln > 0) state.player.invuln--;

      if (state.running && !state.gameOver) {
        updatePlayer();
        maybeAIShoot();
        updateEnemies();
        updateAsteroids();
        updateBullets();
        updateMissiles();
        updatePowerups();
        updateParticles();
        checkWaveClear();
      }

      draw();
      raf = requestAnimationFrame(step);
    }

    function updatePlayer() {
      const p = state.player;
      // Controls
      if (state.inputs.left) p.dir -= 0.06;
      if (state.inputs.right) p.dir += 0.06;

      const thrust = state.inputs.up ? 0.15 : 0;
      const brake = state.inputs.down ? 0.98 : 1;
      let accel = { x: Math.cos(p.dir) * thrust, y: Math.sin(p.dir) * thrust };

      // Boost
      if (state.inputs.boost && p.energy > 0) {
        accel = mul(accel, 2.2);
        p.energy = Math.max(0, p.energy - 0.9);
      }

      p.vel = add(p.vel, accel);
      p.vel = mul(p.vel, 0.995);
      p.vel = mul(p.vel, brake);

      p.pos = wrap(add(p.pos, p.vel), state.w, state.h);

      // Continuous fire
      if (state.inputs.shoot) shoot(p);

      // Collisions with asteroids/enemies
      const pc: Circle = { x: p.pos.x, y: p.pos.y, r: 13 };
      for (const a of state.asteroids) {
        if (circlesCollide(pc, { x: a.pos.x, y: a.pos.y, r: a.r * 0.85 }) && p.invuln <= 0) {
          damagePlayer(25);
          bump(a.pos, p.pos, p.vel, 3.0);
          break;
        }
      }
      for (const e of state.enemies) {
        if (circlesCollide(pc, { x: e.pos.x, y: e.pos.y, r: 16 }) && p.invuln <= 0) {
          damagePlayer(35);
          e.hp -= 20;
          break;
        }
      }
    }

    function damagePlayer(dmg: number) {
      const p = state.player;
      if (p.invuln > 0) return;
      p.hp -= dmg;
      state.flash = 8;
      p.invuln = 90;
      for (let i = 0; i < 25; i++) {
        state.particles.push({
          pos: { ...p.pos },
          vel: mul(norm({ x: rand(-1, 1), y: rand(-1, 1) }, rand(1, 3)), 1),
          life: rand(18, 36),
          color: "#7ef9ff",
          size: rand(1, 2),
        });
      }
      if (p.hp <= 0) {
        p.lives--;
        if (p.lives < 0) {
          state.gameOver = true;
          state.running = false;
          return;
        }
        p.hp = 100;
        p.pos = { x: state.w / 2, y: state.h / 2 };
        p.vel = { x: 0, y: 0 };
        p.invuln = 180;
      }
    }

    function bump(src: V2, dst: V2, vel: V2, amt = 2) {
      const push = norm(sub(dst, src), amt);
      vel.x += push.x;
      vel.y += push.y;
    }

    function updateAsteroids() {
      for (const a of state.asteroids) {
        a.pos = wrap(add(a.pos, a.vel), state.w, state.h);
        a.rot += a.rotVel;
      }
      // Bullet hits
      for (const b of state.bullets) {
        if (!b.friendly) continue;
        for (const a of state.asteroids) {
          if (circlesCollide({ x: b.pos.x, y: b.pos.y, r: 2 }, { x: a.pos.x, y: a.pos.y, r: a.r })) {
            b.life = 0;
            hitAsteroid(a, 18);
            break;
          }
        }
      }
      // Missile hits
      for (const m of state.missiles) {
        for (const a of state.asteroids) {
          if (circlesCollide({ x: m.pos.x, y: m.pos.y, r: 4 }, { x: a.pos.x, y: a.pos.y, r: a.r })) {
            m.life = 0;
            hitAsteroid(a, 45);
            boom(m.pos, 28, "#ffd166");
            break;
          }
        }
      }
    }

    function hitAsteroid(a: Asteroid, dmg: number) {
      a.hp -= 1;
      a.r -= dmg * 0.25;
      asteroidSparks(a.pos);
      if (a.r < 18 || a.hp <= 0) {
        // split or destroy
        if (a.r > 26) {
          for (let i = 0; i < 2; i++) {
            const child = spawnAsteroid(false, a.r * rand(0.45, 0.6));
            child.pos = { ...a.pos };
            child.vel = add(a.vel, norm({ x: rand(-1, 1), y: rand(-1, 1) }, rand(0.5, 1.5)));
            state.asteroids.push(child);
          }
        } else {
          maybeDropPowerup(a.pos);
        }
        boom(a.pos, 36, "#f3e8c8");
        state.player.score += 10;
        // remove a
        state.asteroids = state.asteroids.filter((x) => x.id !== a.id);
      }
    }

    function asteroidSparks(pos: V2) {
      for (let i = 0; i < 14; i++) {
        state.particles.push({
          pos: { ...pos },
          vel: norm({ x: rand(-1, 1), y: rand(-1, 1) }, rand(0.5, 3)),
          life: rand(18, 36),
          color: "#cfcfcf",
          size: rand(1, 2),
        });
      }
    }

    function boom(pos: V2, count = 40, color = "#fff") {
      for (let i = 0; i < count; i++) {
        state.particles.push({
          pos: { ...pos },
          vel: norm({ x: rand(-1, 1), y: rand(-1, 1) }, rand(0.5, 4)),
          life: rand(18, 50),
          color,
          size: rand(1, 3),
        });
      }
    }

    function maybeDropPowerup(pos: V2) {
      if (Math.random() < 0.25) {
        const kinds: Powerup["kind"][] = ["heal", "missiles", "energy"];
        const kind = kinds[Math.floor(rand(0, kinds.length))];
        state.powerups.push({
          id: id("pwr"),
          pos: { ...pos },
          vel: { x: rand(-0.5, 0.5), y: rand(-0.5, 0.5) },
          r: 12,
          kind,
          life: 900,
        });
      }
    }

    function updatePowerups() {
      const p = state.player;
      for (const pw of state.powerups) {
        pw.pos = wrap(add(pw.pos, pw.vel), state.w, state.h);
        pw.life--;
      }
      state.powerups = state.powerups.filter((pw) => pw.life > 0);
      for (const pw of state.powerups) {
        if (circlesCollide({ x: pw.pos.x, y: pw.pos.y, r: pw.r }, { x: p.pos.x, y: p.pos.y, r: 16 })) {
          if (pw.kind === "heal") p.hp = clamp(p.hp + 30, 0, 100);
          if (pw.kind === "missiles") p.missiles = clamp(p.missiles + 2, 0, 6);
          if (pw.kind === "energy") p.energy = clamp(p.energy + 40, 0, 100);
          boom(pw.pos, 16, "#b0f5a7");
          state.powerups = state.powerups.filter((x) => x.id !== pw.id);
          state.player.score += 5;
          break;
        }
      }
    }

    function updateBullets() {
      for (const b of state.bullets) {
        b.pos = wrap(add(b.pos, b.vel), state.w, state.h);
        b.life--;
      }
      // bullet vs player/enemies
      for (const b of state.bullets) {
        if (b.life <= 0) continue;
        if (b.friendly) {
          for (const e of state.enemies) {
            if (circlesCollide({ x: b.pos.x, y: b.pos.y, r: 2 }, { x: e.pos.x, y: e.pos.y, r: 16 })) {
              b.life = 0;
              e.hp -= 20;
              if (e.hp <= 0) {
                state.player.score += 30;
                boom(e.pos, 42, e.color);
                maybeDropPowerup(e.pos);
                state.enemies = state.enemies.filter((x) => x.id !== e.id);
              } else {
                for (let i = 0; i < 12; i++)
                  state.particles.push({
                    pos: { ...e.pos },
                    vel: norm({ x: rand(-1, 1), y: rand(-1, 1) }, rand(0.5, 3)),
                    life: rand(10, 22),
                    color: e.color,
                    size: rand(1, 2),
                  });
              }
              break;
            }
          }
        } else {
          // enemy bullet hits player
          const pc: Circle = { x: state.player.pos.x, y: state.player.pos.y, r: 13 };
          if (circlesCollide({ x: b.pos.x, y: b.pos.y, r: 2 }, pc)) {
            b.life = 0;
            damagePlayer(18);
          }
        }
      }
      state.bullets = state.bullets.filter((b) => b.life > 0);
    }

    function updateMissiles() {
      // acquire targets lazily
      for (const m of state.missiles) {
        let target: V2 | undefined;
        if (m.friendly) {
          // prefer enemies, else largest asteroid near reticle path
          let best: Enemy | undefined;
          let bestDist = Infinity;
          for (const e of state.enemies) {
            const d = len(sub(e.pos, m.pos));
            if (d < bestDist) {
              best = e;
              bestDist = d;
            }
          }
          if (best) {
            target = best.pos;
            m.targetId = best.id;
          } else if (state.asteroids.length) {
            const biggest = state.asteroids.reduce((a, b) => (a.r > b.r ? a : b));
            target = biggest.pos;
            m.targetId = biggest.id;
          }
        } else {
          target = state.player.pos;
        }
        // steer towards target
        if (target) {
          const dir = Math.atan2(m.vel.y, m.vel.x);
          const desired = Math.atan2(target.y - m.pos.y, target.x - m.pos.x);
          let diff = desired - dir;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const newDir = dir + clamp(diff, -m.turnRate, m.turnRate);
          const speed = clamp(len(m.vel) + 0.08, 3, 6.2);
          m.vel = { x: Math.cos(newDir) * speed, y: Math.sin(newDir) * speed };
        }
        m.pos = wrap(add(m.pos, m.vel), state.w, state.h);
        m.life--;
      }
      // missile vs enemies/player handled in bullets/asteroids loop; add enemy/player checks here:
      for (const m of state.missiles) {
        if (m.life <= 0) continue;
        if (m.friendly) {
          for (const e of state.enemies) {
            if (circlesCollide({ x: m.pos.x, y: m.pos.y, r: 4 }, { x: e.pos.x, y: e.pos.y, r: 18 })) {
              m.life = 0;
              e.hp -= 60;
              boom(m.pos, 38, e.color);
              if (e.hp <= 0) {
                state.player.score += 35;
                boom(e.pos, 50, e.color);
                maybeDropPowerup(e.pos);
                state.enemies = state.enemies.filter((x) => x.id !== e.id);
              }
              break;
            }
          }
        } else {
          if (circlesCollide({ x: m.pos.x, y: m.pos.y, r: 4 }, { x: state.player.pos.x, y: state.player.pos.y, r: 16 })) {
            m.life = 0;
            boom(m.pos, 36, "#ffd166");
            damagePlayer(45);
          }
        }
      }
      state.missiles = state.missiles.filter((m) => m.life > 0);
    }

    function enemySteerToward(e: Enemy, target: V2, accel = 0.08, max = 2.5) {
      const desired = norm(sub(target, e.pos), accel);
      e.vel = add(e.vel, desired);
      const speed = len(e.vel);
      if (speed > max) e.vel = mul(norm(e.vel), max);
      e.dir = Math.atan2(e.vel.y, e.vel.x);
    }

    function updateEnemies() {
      const p = state.player;
      for (const e of state.enemies) {
        e.fireCd = Math.max(0, e.fireCd - 1);
        e.cooldownMissile = Math.max(0, e.cooldownMissile - 1);
        e.brainCd--;
        // Avoid asteroids softly
        let avoid = { x: 0, y: 0 };
        for (const a of state.asteroids) {
          const d = len(sub(a.pos, e.pos));
          if (d < a.r + 60) {
            const away = norm(sub(e.pos, a.pos), (a.r + 60 - d) * 0.002);
            avoid = add(avoid, away);
          }
        }

        if (e.brainCd <= 0) {
          const distToPlayer = len(sub(p.pos, e.pos));
          if (distToPlayer < 260) e.state = "attack";
          else if (distToPlayer > 420) e.state = "patrol";
          else if (distToPlayer < 160) e.state = "evade";
          e.brainCd = 12 + (e.kind === "sentry" ? 6 : 0);
        }

        if (e.state === "patrol") {
          const roam = add({ x: state.w / 2, y: state.h / 2 }, { x: Math.cos(state.time * 0.005 + e.pos.x) * 80, y: Math.sin(state.time * 0.004 + e.pos.y) * 80 });
          enemySteerToward(e, roam, 0.06, e.kind === "raider" ? 2.8 : 2.2);
        } else if (e.state === "attack") {
          const lead = add(p.pos, mul(p.vel, 12));
          const bias = e.kind === "raider" ? 0.12 : 0.07;
          const tgt = add(lead, mul(avoid, 120));
          enemySteerToward(e, tgt, 0.09, e.kind === "raider" ? 3.2 : 2.6);
          // fire when roughly facing player
          const toPlayer = Math.atan2(p.pos.y - e.pos.y, p.pos.x - e.pos.x);
          let diff = toPlayer - e.dir;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          if (Math.abs(diff) < (e.kind === "raider" ? 0.25 : 0.18) && len(sub(p.pos, e.pos)) < 380) shoot(e);
          if (e.cooldownMissile === 0 && Math.random() < 0.01) {
            // enemy missile
            launchMissile(false);
            e.cooldownMissile = 260;
          }
        } else if (e.state === "evade") {
          const away = add(e.pos, mul(sub(e.pos, p.pos), 1));
          enemySteerToward(e, away, 0.08, 3.2);
        }

        e.vel = add(e.vel, avoid);
        e.pos = wrap(add(e.pos, e.vel), state.w, state.h);
      }
    }

    function maybeAIShoot() {
      for (const e of state.enemies) {
        // already shooting handled in updateEnemies; this exists to give sentries opportunistic fire
        if (e.kind === "sentry" && e.fireCd === 0 && Math.random() < 0.02) {
          shoot(e);
        }
      }
    }

    function updateParticles() {
      for (const p of state.particles) {
        p.pos = wrap(add(p.pos, p.vel), state.w, state.h);
        p.life--;
      }
      state.particles = state.particles.filter((p) => p.life > 0);
    }

    function checkWaveClear() {
      if (state.asteroids.length === 0 && state.enemies.length === 0) {
        state.wave++;
        // reward
        state.player.missiles = clamp(state.player.missiles + 1, 0, 6);
        state.player.hp = clamp(state.player.hp + 10, 0, 100);
        for (let i = 0; i < 40; i++) {
          state.particles.push({
            pos: { x: state.w / 2, y: state.h / 2 },
            vel: norm({ x: rand(-1, 1), y: rand(-1, 1) }, rand(0.5, 3)),
            life: rand(18, 36),
            color: SHIP_COLORS[state.wave % SHIP_COLORS.length],
            size: rand(1, 3),
          });
        }
        spawnWave();
      }
    }

    // Draw helpers
    function drawShip(ctx: CanvasRenderingContext2D, pos: V2, dir: number, color: string, flair = 0) {
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(dir);
      ctx.lineWidth = 2;
      ctx.strokeStyle = color;
      ctx.fillStyle = color + "22";
      ctx.beginPath();
      // Creative silhouette: split hull with canards
      ctx.moveTo(16, 0);
      ctx.lineTo(-10, -9);
      ctx.lineTo(-6, -3);
      ctx.lineTo(-12, 0);
      ctx.lineTo(-6, 3);
      ctx.lineTo(-10, 9);
      ctx.closePath();
      ctx.stroke();
      ctx.fill();

      // Canards
      ctx.beginPath();
      ctx.moveTo(-4, -8);
      ctx.lineTo(6, -3);
      ctx.moveTo(-4, 8);
      ctx.lineTo(6, 3);
      ctx.stroke();

      // Thruster glow
      if (flair > 0) {
        ctx.strokeStyle = "#fff";
        ctx.beginPath();
        ctx.moveTo(-12, 0);
        ctx.lineTo(-12 - 8 * flair, 0);
        ctx.stroke();
      }

      ctx.restore();
    }

    function drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy) {
      ctx.save();
      ctx.translate(e.pos.x, e.pos.y);
      ctx.rotate(e.dir);
      ctx.lineWidth = 2;
      ctx.strokeStyle = e.color;
      ctx.fillStyle = e.color + "22";
      ctx.beginPath();
      if (e.kind === "raider") {
        // Needle-nose interceptor
        ctx.moveTo(18, 0);
        ctx.lineTo(-8, -10);
        ctx.lineTo(-2, 0);
        ctx.lineTo(-8, 10);
        ctx.closePath();
      } else {
        // Delta-wing sentry
        ctx.moveTo(14, 0);
        ctx.lineTo(-10, -12);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-10, 12);
        ctx.closePath();
      }
      ctx.stroke();
      ctx.fill();
      // small antenna details
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(14, 0);
      ctx.stroke();
      ctx.restore();
    }

    function drawAsteroid(ctx: CanvasRenderingContext2D, a: Asteroid) {
      ctx.save();
      ctx.translate(a.pos.x, a.pos.y);
      ctx.rotate(a.rot);
      ctx.strokeStyle = "#bdbdbd";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < a.verts.length; i++) {
        const v = a.verts[i];
        if (i === 0) ctx.moveTo(v.x, v.y);
        else ctx.lineTo(v.x, v.y);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    function drawPowerup(ctx: CanvasRenderingContext2D, p: Powerup) {
      ctx.save();
      ctx.translate(p.pos.x, p.pos.y);
      ctx.strokeStyle = p.kind === "heal" ? "#8fff85" : p.kind === "missiles" ? "#ffcc66" : "#7ef9ff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      const r = p.r;
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.moveTo(-r / 2, 0);
      ctx.lineTo(r / 2, 0);
      if (p.kind === "heal") {
        ctx.moveTo(0, -r / 2);
        ctx.lineTo(0, r / 2);
      } else if (p.kind === "missiles") {
        ctx.moveTo(-r / 3, -r / 3);
        ctx.lineTo(r / 3, r / 3);
        ctx.moveTo(-r / 3, r / 3);
        ctx.lineTo(r / 3, -r / 3);
      } else {
        ctx.moveTo(-r / 2, -r / 2);
        ctx.lineTo(r / 2, r / 2);
      }
      ctx.stroke();
      ctx.restore();
    }

    function draw() {
      // background
      ctx.clearRect(0, 0, state.w, state.h);
      // starfield
      ctx.fillStyle = "#05060a";
      ctx.fillRect(0, 0, state.w, state.h);
      ctx.fillStyle = "#10131a";
      for (let i = 0; i < 120; i++) {
        const sx = (i * 73 + (state.time * (i % 3 === 0 ? 0.2 : 0.1))) % state.w;
        const sy = ((i * 199) % state.h);
        ctx.fillRect(sx, sy, 2, 2);
      }

      // particles
      for (const p of state.particles) {
        ctx.globalAlpha = clamp(p.life / 30, 0, 1);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.pos.x, p.pos.y, p.size, p.size);
      }
      ctx.globalAlpha = 1;

      // asteroids
      for (const a of state.asteroids) drawAsteroid(ctx, a);

      // powerups
      for (const pw of state.powerups) drawPowerup(ctx, pw);

      // bullets
      ctx.fillStyle = "#fff";
      for (const b of state.bullets) {
        ctx.fillRect(b.pos.x - 1, b.pos.y - 1, 2, 2);
      }

      // missiles
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 2;
      for (const m of state.missiles) {
        ctx.beginPath();
        ctx.arc(m.pos.x, m.pos.y, 3, 0, Math.PI * 2);
        ctx.stroke();
      }

      // enemies
      for (const e of state.enemies) drawEnemy(ctx, e);

      // player
      const p = state.player;
      const flair = state.inputs.up ? (state.inputs.boost ? 1.8 : 1) : 0;
      drawShip(ctx, p.pos, p.dir, SHIP_COLORS[0], flair);

      // damage flash
      if (state.flash > 0) {
        ctx.fillStyle = "rgba(255,80,80,0.2)";
        ctx.fillRect(0, 0, state.w, state.h);
        state.flash--;
      }

      // HUD
      drawHUD();
      if (state.gameOver) drawGameOver();
      if (!state.running && !state.gameOver) drawPause();
    }

    function drawHUD() {
      const p = state.player;
      const g = canvas.getContext("2d")!;
      g.save();
      // HP bar
      g.fillStyle = "#ffffff22";
      g.fillRect(16, 16, 200, 10);
      g.fillStyle = "#8fff85";
      g.fillRect(16, 16, 200 * (p.hp / 100), 10);
      // Energy bar
      g.fillStyle = "#ffffff22";
      g.fillRect(16, 32, 200, 10);
      g.fillStyle = "#7ef9ff";
      g.fillRect(16, 32, 200 * (p.energy / 100), 10);
      // Missiles
      g.fillStyle = "#ffd166";
      for (let i = 0; i < p.missiles; i++) {
        g.fillRect(16 + i * 12, 48, 8, 8);
      }
      // Score/Wave/Lives
      g.fillStyle = "#cbd5e1";
      g.font = "14px ui-monospace, SFMono-Regular, Menlo, monospace";
      g.fillText(`Score ${p.score}`, 16, 76);
      g.fillText(`Wave ${state.wave}`, 16, 92);
      g.fillText(`Lives ${p.lives}`, 16, 108);

      // Controls hint
      g.fillStyle = "#9aa5b1";
      g.fillText("WASD/Arrows: Fly  |  Space: Shoot  |  F: Missile  |  Shift: Boost  |  P: Pause", 16, state.h - 16);
      g.restore();
    }

    function drawCenteredText(lines: string[], y: number, color = "#e2e8f0", size = 28) {
      const g = canvas.getContext("2d")!;
      g.save();
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillStyle = color;
      g.font = `${size}px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto`;
      lines.forEach((line, i) => g.fillText(line, state.w / 2, y + i * (size + 8)));
      g.restore();
    }

    function drawGameOver() {
      drawCenteredText(["GAME OVER", `Score: ${state.player.score}`, "Press R to Restart"], state.h / 2 - 40, "#fca5a5", 36);
    }
    function drawPause() {
      drawCenteredText(["PAUSED", "Press P to Resume"], state.h / 2 - 20, "#93c5fd", 32);
    }

    // Kick loop
    step();

    // Cleanup
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", (e) => onKey(e as any, true));
      window.removeEventListener("keyup", (e) => onKey(e as any, false));
    };
  }, [mounted]);

  return (
    <div className="min-h-[calc(100vh-0px)] w-full bg-black text-slate-200">
      <div className="mx-auto max-w-[1200px] p-3">
        <header className="mb-2 flex items-baseline justify-between">
          <h1 className="text-xl font-semibold tracking-tight">
            Space Rogues <span className="text-slate-400 text-sm font-normal">– dogfight the void</span>
          </h1>
          <div className="text-slate-400 text-sm">
            Waves, powerups, homing missiles, AI raiders & sentries
          </div>
        </header>
        <div className="relative w-full aspect-[3/2] rounded-xl overflow-hidden ring-1 ring-slate-800 shadow-lg">
          <canvas ref={canvasRef} className="block w-full h-full bg-black" />
          <div ref={hudRef} className="pointer-events-none absolute inset-0" />
        </div>
        <p className="mt-3 text-sm text-slate-400">
          Tip: Boost sparingly to dodge missiles. Missiles recharge with kills and powerups. Clear all foes to advance.
        </p>
      </div>
    </div>
  );
}
