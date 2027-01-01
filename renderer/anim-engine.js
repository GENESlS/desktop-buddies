// Faithful v3 vector skeletal animation renderer for Desktop Buddies (Sprout & Wisp)
// Supports cubic Bezier paths, rigid bone skinning, ease/linear/step keyframes,
// exposure switch groups (Eyes/Mouth), cross-fade blending, and bounding boxes.

(function (global) {
  'use strict';

  function smoothstep(t) {
    return t * t * (3 - 2 * t);
  }

  function evalScalarTrack(keys, frame, duration, fallback) {
    if (!keys || keys.length === 0) return fallback;
    if (keys.length === 1) return keys[0].value;

    const f = ((frame % duration) + duration) % duration;

    // Before first key
    if (f <= keys[0].frame) return keys[0].value;
    // After last key
    const last = keys[keys.length - 1];
    if (f >= last.frame) return last.value;

    for (let i = 0; i < keys.length - 1; i++) {
      const k0 = keys[i];
      const k1 = keys[i + 1];
      if (f >= k0.frame && f <= k1.frame) {
        if (k0.interp === 'step' || k1.frame === k0.frame) return k0.value;
        let t = (f - k0.frame) / (k1.frame - k0.frame);
        if (k0.interp === 'ease' || !k0.interp) {
          t = smoothstep(t);
        }
        return k0.value + (k1.value - k0.value) * t;
      }
    }
    return fallback;
  }

  function evalExposureTrack(keys, frame, duration, fallback) {
    if (!keys || keys.length === 0) return fallback;
    const f = ((frame % duration) + duration) % duration;
    let active = keys[0].value;
    for (let i = 0; i < keys.length; i++) {
      if (keys[i].frame <= f) {
        active = keys[i].value;
      } else {
        break;
      }
    }
    return active;
  }

  function makeTransform(x, y, angle) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return { a: c, b: s, c: -s, d: c, e: x, f: y, angle };
  }

  function mulTransform(m1, m2) {
    return {
      a: m1.a * m2.a + m1.c * m2.b,
      b: m1.b * m2.a + m1.d * m2.b,
      c: m1.a * m2.c + m1.c * m2.d,
      d: m1.b * m2.c + m1.d * m2.d,
      e: m1.a * m2.e + m1.c * m2.f + m1.e,
      f: m1.b * m2.e + m1.d * m2.f + m1.f,
    };
  }

  function invRigidTransform(m) {
    // Orthogonal inverse (rotation + translation)
    const a = m.a;
    const b = m.c;
    const c = m.b;
    const d = m.d;
    const e = -(a * m.e + c * m.f);
    const f = -(b * m.e + d * m.f);
    return { a, b, c, d, e, f };
  }

  function applyPoint(m, x, y) {
    return {
      x: m.a * x + m.c * y + m.e,
      y: m.b * x + m.d * y + m.f,
    };
  }

  class AnimCharacter {
    constructor(data, meta = {}) {
      this.data = data;
      this.meta = meta;
      this.charId = data.activeCharId;
      this.charData = data.characters[this.charId];
      this.fps = (data.scene && data.scene.fps) || 24;
      this.clips = this.charData.clips || [];
      this.clipMap = new Map();
      for (const cl of this.clips) {
        this.clipMap.set(cl.name, cl);
      }

      // Find character root group layer
      this.rootLayer =
        data.layers.find((l) => l.id === this.charId) ||
        data.layers.find((l) => l.type === 'group') ||
        data.layers[0];

      const gpos =
        (this.rootLayer.transform &&
          this.rootLayer.transform.position &&
          this.rootLayer.transform.position.base) || { x: 640, y: 360 };
      this.groupOffset = { x: gpos.x, y: gpos.y };

      // Index bones & compute rest world transforms
      this.bones = data.bones || [];
      this.boneMap = new Map();
      for (const b of this.bones) {
        this.boneMap.set(b.id, b);
      }
      this.restWorld = this.computeBoneWorlds(null, 0);
      this.restWorldInv = new Map();
      for (const [bid, m] of this.restWorld.entries()) {
        this.restWorldInv.set(bid, invRigidTransform(m));
      }

      // Compute rest bounding box in world space for consistent scaling
      this.bounds = this.computeRestBounds();
      this.centerX = (this.bounds.minX + this.bounds.maxX) * 0.5;
      this.centerY = (this.bounds.minY + this.bounds.maxY) * 0.5;
      this.width = this.bounds.maxX - this.bounds.minX;
      this.height = this.bounds.maxY - this.bounds.minY;

      // Locate Eyes & Mouth exposure groups if present
      this.eyesGroup = this.findLayerByName(this.rootLayer, 'Eyes');
      this.mouthGroup = this.findLayerByName(this.rootLayer, 'Mouth');

      // Playback & cross-fade state
      const defaultClip = this.clipMap.has('Idle') ? 'Idle' : this.clips[0].name;
      this.currentClipName = defaultClip;
      this.currentFrame = 0;
      this.prevClipRots = null;
      this.blendTime = 0;
      this.blendDuration = 0.18;
      this.speed = 1.0;

      // Last evaluated bone rotations for smooth transitions
      this.lastBoneRots = new Map();
      for (const b of this.bones) this.lastBoneRots.set(b.id, 0);

      // Blink / talk overlay state
      this.autoBlinkTimer = 2.5 + Math.random() * 2.5;
      this.blinkProgress = 0; // > 0 means blinking
      this.forceEyes = null; // e.g., 'Half' | 'Blink' | 'Open'
      this.talkOverlayTimer = 0;
    }

    getClipNames() {
      return this.clips.map((c) => c.name);
    }

    findLayerByName(layer, name) {
      if (layer.name === name) return layer;
      if (layer.children) {
        for (const ch of layer.children) {
          const found = this.findLayerByName(ch, name);
          if (found) return found;
        }
      }
      return null;
    }

    computeRestBounds() {
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      const gx = this.groupOffset.x;
      const gy = this.groupOffset.y;

      const walk = (layer) => {
        if (!layer.visible) return;
        if (layer.paths) {
          for (const p of layer.paths) {
            const pad = (p.strokeWidth || 0) * 0.5;
            for (const n of p.nodes || []) {
              const x = n.p.x + gx;
              const y = n.p.y + gy;
              if (x - pad < minX) minX = x - pad;
              if (x + pad > maxX) maxX = x + pad;
              if (y - pad < minY) minY = y - pad;
              if (y + pad > maxY) maxY = y + pad;
            }
          }
        }
        if (layer.children) {
          for (const ch of layer.children) walk(ch);
        }
      };
      walk(this.rootLayer);
      return { minX, minY, maxX, maxY };
    }

    setClip(name, opts = {}) {
      if (!this.clipMap.has(name)) return false;
      if (this.currentClipName === name && !opts.restart) return true;
      this.prevClipRots = new Map(this.lastBoneRots);
      this.currentClipName = name;
      this.currentFrame = opts.startFrame || 0;
      this.blendTime = 0;
      this.blendDuration = opts.blendDuration != null ? opts.blendDuration : 0.16;
      return true;
    }

    triggerTalk(durationSec) {
      this.talkOverlayTimer = Math.max(this.talkOverlayTimer, durationSec);
    }

    triggerBlink(durationSec = 0.16) {
      this.blinkProgress = Math.max(this.blinkProgress, durationSec);
    }

    update(dt) {
      const clip = this.clipMap.get(this.currentClipName);
      if (!clip) return;

      this.currentFrame += dt * this.fps * this.speed;
      if (clip.loop !== false) {
        this.currentFrame = ((this.currentFrame % clip.duration) + clip.duration) % clip.duration;
      } else if (this.currentFrame >= clip.duration) {
        this.currentFrame = clip.duration - 0.001;
      }

      if (this.prevClipRots) {
        this.blendTime += dt;
        if (this.blendTime >= this.blendDuration) {
          this.prevClipRots = null;
        }
      }

      // Natural random blink
      this.autoBlinkTimer -= dt;
      if (this.autoBlinkTimer <= 0) {
        this.blinkProgress = 0.15;
        this.autoBlinkTimer = 2.6 + Math.random() * 3.4;
      }
      if (this.blinkProgress > 0) {
        this.blinkProgress = Math.max(0, this.blinkProgress - dt);
      }

      if (this.talkOverlayTimer > 0) {
        this.talkOverlayTimer = Math.max(0, this.talkOverlayTimer - dt);
      }
    }

    sampleBoneRotations(clip, frame) {
      const rots = new Map();
      const tracks = clip ? clip.tracks || {} : {};
      const duration = clip ? clip.duration || 1 : 1;
      for (const b of this.bones) {
        const tk = `B:${b.id}`;
        const base = b.rotation && typeof b.rotation.base === 'number' ? b.rotation.base : 0;
        if (tracks[tk] && tracks[tk].length > 0) {
          rots.set(b.id, evalScalarTrack(tracks[tk], frame, duration, base));
        } else {
          rots.set(b.id, base);
        }
      }
      return rots;
    }

    computeBoneWorlds(rotMap) {
      const out = new Map();
      const solve = (bone) => {
        if (out.has(bone.id)) return out.get(bone.id);
        const animRot = rotMap ? rotMap.get(bone.id) || 0 : 0;
        const localAngle = bone.restAngle + animRot;
        const localM = makeTransform(bone.x, bone.y, localAngle);
        let worldM = localM;
        if (bone.parentId && this.boneMap.has(bone.parentId)) {
          const parentM = solve(this.boneMap.get(bone.parentId));
          worldM = mulTransform(parentM, localM);
        }
        out.set(bone.id, worldM);
        return worldM;
      };
      for (const b of this.bones) solve(b);
      return out;
    }

    getExposureChildId(groupLayer, clip, frame) {
      const trackKey = `L:${groupLayer.id}:exposure`;
      const tracks = clip ? clip.tracks || {} : {};
      const fallback =
        (groupLayer.exposure && groupLayer.exposure.base) ||
        (groupLayer.children && groupLayer.children[0] && groupLayer.children[0].id);

      let activeId = fallback;
      if (tracks[trackKey] && tracks[trackKey].length > 0) {
        activeId = evalExposureTrack(tracks[trackKey], frame, clip.duration || 1, fallback);
      }

      // Live eye blink overlay
      if (groupLayer === this.eyesGroup && groupLayer.children) {
        if (this.forceEyes) {
          const c = groupLayer.children.find((ch) => ch.name === this.forceEyes);
          if (c) return c.id;
        } else if (this.blinkProgress > 0) {
          const want = this.blinkProgress > 0.05 ? 'Blink' : 'Half';
          const c = groupLayer.children.find((ch) => ch.name === want);
          if (c) return c.id;
        }
      }

      // Live lip-sync overlay when speaking inside a chat bubble
      if (groupLayer === this.mouthGroup && this.talkOverlayTimer > 0 && groupLayer.children) {
        const phase = Math.floor(performance.now() / 95) % 4;
        const mouthCycle = ['Open', 'Small', 'Mid', 'Closed'];
        const want = mouthCycle[phase];
        const c = groupLayer.children.find((ch) => ch.name === want);
        if (c) return c.id;
      }

      return activeId;
    }

    draw(ctx, opts = {}) {
      const {
        x = 0,
        y = 0,
        scale = 0.36,
        scaleX = 1,
        scaleY = 1,
        flipX = false,
        rotation = 0,
        alpha = 1,
      } = opts;

      const clip = this.clipMap.get(this.currentClipName);
      const sampled = this.sampleBoneRotations(clip, this.currentFrame);

      // Cross-fade blend from previous pose
      const activeRots = new Map();
      if (this.prevClipRots && this.blendDuration > 0) {
        const bt = smoothstep(Math.min(1, this.blendTime / this.blendDuration));
        for (const b of this.bones) {
          const r0 = this.prevClipRots.get(b.id) || 0;
          const r1 = sampled.get(b.id) || 0;
          activeRots.set(b.id, r0 + (r1 - r0) * bt);
        }
      } else {
        for (const [k, v] of sampled.entries()) activeRots.set(k, v);
      }
      this.lastBoneRots = activeRots;

      const animatedWorlds = this.computeBoneWorlds(activeRots);

      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.scale((flipX ? -1 : 1) * scale * scaleX, scale * scaleY);
      // Anchor at bottom-center of character so feet/tail sit right at (x, y)
      ctx.translate(-this.centerX, -this.bounds.maxY);

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const drawLayer = (layer, inheritedBoneId) => {
        if (!layer || !layer.visible) return;
        const boneId = layer.boneId || inheritedBoneId;

        if (layer.type === 'group') {
          if (layer.exposure && layer.children) {
            const activeChildId = this.getExposureChildId(layer, clip, this.currentFrame);
            const activeChild = layer.children.find((ch) => ch.id === activeChildId);
            if (activeChild) drawLayer(activeChild, boneId);
            return;
          }
          if (layer.children) {
            for (const ch of layer.children) drawLayer(ch, boneId);
          }
          return;
        }

        if (layer.type === 'vector' && layer.paths && layer.paths.length > 0) {
          ctx.save();
          // Rigid bone skinning transform
          if (boneId && animatedWorlds.has(boneId) && this.restWorldInv.has(boneId)) {
            const dM = mulTransform(animatedWorlds.get(boneId), this.restWorldInv.get(boneId));
            ctx.transform(dM.a, dM.b, dM.c, dM.d, dM.e, dM.f);
          }
          ctx.translate(this.groupOffset.x, this.groupOffset.y);

          for (const path of layer.paths) {
            const nodes = path.nodes;
            if (!nodes || nodes.length === 0) continue;

            ctx.beginPath();
            ctx.moveTo(nodes[0].p.x, nodes[0].p.y);

            const count = path.closed ? nodes.length : nodes.length - 1;
            for (let i = 0; i < count; i++) {
              const curr = nodes[i];
              const next = nodes[(i + 1) % nodes.length];
              const cp1x = curr.outTan ? curr.p.x + curr.outTan.x : curr.p.x;
              const cp1y = curr.outTan ? curr.p.y + curr.outTan.y : curr.p.y;
              const cp2x = next.inTan ? next.p.x + next.inTan.x : next.p.x;
              const cp2y = next.inTan ? next.p.y + next.inTan.y : next.p.y;

              if (curr.outTan || next.inTan) {
                ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, next.p.x, next.p.y);
              } else {
                ctx.lineTo(next.p.x, next.p.y);
              }
            }
            if (path.closed) ctx.closePath();

            if (path.fill) {
              ctx.fillStyle = path.fill;
              ctx.fill();
            }
            if (path.stroke && path.strokeWidth > 0) {
              ctx.strokeStyle = path.stroke;
              ctx.lineWidth = path.strokeWidth;
              ctx.stroke();
            }
          }
          ctx.restore();
        }
      };

      drawLayer(this.rootLayer, null);
      ctx.restore();
    }
  }

  global.AnimCharacter = AnimCharacter;
})(window);
