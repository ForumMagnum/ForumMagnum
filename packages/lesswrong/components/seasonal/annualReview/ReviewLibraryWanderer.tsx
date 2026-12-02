"use client";

import React, { createContext, useContext, useEffect, useMemo, useRef } from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { leftEdgeFade } from './offsetTowerPaintings';

interface ReviewLibraryWandererControls {
  land: () => void
  stand: () => void
}

const WandererContext = createContext<ReviewLibraryWandererControls>({land: () => {}, stand: () => {}});

export function useReviewLibraryWanderer() {
  return useContext(WandererContext);
}

const entranceSelector = '[data-review-library-entrance]';
const exhibitSelector = '[data-review-library-exhibit]';
const outline = '#372c27';
const halo = '#faf3dc';

const styles = defineStyles('ReviewLibraryWanderer', () => ({
  layer: {
    position: 'absolute', inset: 0, zIndex: 2, pointerEvents: 'none', overflow: 'hidden',
    maskImage: leftEdgeFade,
    // Hidden, not merely transparent, while idle: the layer is as tall as the
    // painting, and a masked layer that size is costly to keep composited.
    opacity: 0, visibility: 'hidden', transition: 'opacity 220ms ease-out, visibility 0s 220ms',
  },
  visible: {
    opacity: 1, visibility: 'visible', transition: 'opacity 220ms ease-out',
    '& $light': { animation: '$glimmer 1.8s ease-in-out infinite alternate' },
    '@media (prefers-reduced-motion: reduce)': { '& $light': { animation: 'none' } },
  },
  light: {
    position: 'absolute', left: -14, top: -14, width: 28, height: 28, borderRadius: '50%',
    background: 'radial-gradient(circle, #fffdf2 0 2.5px, #ffeeb4e6 4px, #ffcf6e73 8px, #ffc8501f 11px, transparent 14px)',
  },
  man: { position: 'absolute', left: 0, top: 0, width: 1, height: 1, overflow: 'visible' },
  '@keyframes glimmer': {
    from: { scale: .86, opacity: .85 },
    to: { scale: 1.08, opacity: 1 },
  },
}), { allowNonThemeColors: true });

/** idle: hidden. following: trailing the cursor over a floor's entrance.
 * exhibit: walking along the foot of a sculpture, watching the cursor.
 * landing/landed: hopping down and crouching while the game opens. */
type Mode = 'idle' | 'following' | 'exhibit' | 'landing' | 'landed';

interface Point { x: number, y: number }

interface Body {
  x: number, y: number, vx: number, vy: number
  lean: number, leanV: number
  legSwing: number, legV: number
  arm: number, armV: number
  crouch: number, crouchV: number
  stride: number
}

interface Gait {
  walking: number
  look: Point | null
}

interface Figure {
  root: SVGGElement
  upper: SVGGElement
  torso: SVGPathElement
  head: SVGCircleElement
  hat: SVGPathElement
  limbs: Array<{line: SVGPolylineElement, halo: SVGPolylineElement}>
}

const limbIndices = [0, 1, 2, 3];
const manScale = .9;
const legSegment = 6;
const armSegment = 4.5;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function springStep(value: number, velocity: number, target: number, stiffness: number, damping: number, dt: number) {
  const nextVelocity = velocity + ((((stiffness * (target - value)) - (damping * velocity))) * dt);
  return [value + (nextVelocity * dt), nextVelocity] as const;
}

function kneeBetween(hip: Point, foot: Point, side: number, forward: number): Point {
  const dx = foot.x - hip.x;
  const dy = foot.y - hip.y;
  const reach = Math.min(Math.hypot(dx, dy), 2 * legSegment);
  const bend = Math.sqrt(Math.max(0, (legSegment ** 2) - ((reach / 2) ** 2)));
  const length = Math.hypot(dx, dy) || 1;
  const outward = -side * (.6 + (.4 * forward));
  return {x: hip.x + (dx / 2) + ((-dy / length) * bend * outward), y: hip.y + (dy / 2) + ((dx / length) * bend * outward)};
}

function pointsAttribute(points: Point[]) {
  return points.map(({x, y}) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
}

function drawFigure(figure: Figure, body: Body, grounded: number, armRaise: number, {walking, look}: Gait) {
  const crouch = body.crouch;
  const hipY = -12 + (5 * crouch);
  const neckY = hipY - 10 + (1.5 * crouch);
  figure.root.setAttribute('transform', `translate(${body.x.toFixed(1)} ${body.y.toFixed(1)}) scale(${manScale})`);
  figure.upper.setAttribute('transform', `rotate(${(body.lean * 57.3).toFixed(1)} 0 ${hipY.toFixed(2)})`);
  figure.torso.setAttribute('d', `M-3 ${hipY + .6}L3 ${hipY + .6}L2.2 ${neckY}L-2.2 ${neckY}Z`);
  const headY = neckY - 3.4;
  const gaze = look ? {x: look.x - body.x, y: look.y - (body.y + (headY * manScale))} : {x: 0, y: 0};
  const gazeLength = Math.hypot(gaze.x, gaze.y) || 1;
  const turn = {x: 1.2 * gaze.x / gazeLength, y: .9 * gaze.y / gazeLength};
  figure.head.setAttribute('cx', turn.x.toFixed(2));
  figure.head.setAttribute('cy', (headY + turn.y).toFixed(2));
  figure.hat.setAttribute('transform', `translate(${turn.x.toFixed(2)} ${(headY + turn.y).toFixed(2)}) rotate(${(turn.x * 15).toFixed(1)})`);
  const sides = [-1, 1];
  const legs = sides.map(side => {
    const hip = {x: side * 1.6, y: hipY};
    const swing = body.legSwing + (side * clamp(Math.abs(body.vx) * .0012, 0, .45));
    const dangling = {x: hip.x + (Math.sin(swing) * 2 * legSegment), y: hip.y + (Math.cos(swing) * 2 * legSegment)};
    const step = body.stride + (side > 0 ? Math.PI : 0);
    const standing = side * (2.6 + (2.4 * crouch));
    const planted = {
      x: standing + (((side * 1.4) + (Math.sin(step) * 2.6) - standing) * walking),
      y: -Math.max(0, Math.cos(step)) * 1.6 * walking,
    };
    const foot = {x: dangling.x + ((planted.x - dangling.x) * grounded), y: dangling.y + ((planted.y - dangling.y) * grounded)};
    return [hip, kneeBetween(hip, foot, side, crouch), foot];
  });
  const arms = sides.map(side => {
    const shoulder = {x: side * 2.4, y: neckY + 1};
    const swing = Math.sin(body.stride + (side > 0 ? 0 : Math.PI)) * .55 * walking;
    const angle = body.arm + (side * (.22 + (.75 * armRaise))) + swing;
    const elbow = {x: shoulder.x + (Math.sin(angle * .8) * armSegment), y: shoulder.y + (Math.cos(angle * .8) * armSegment)};
    const hand = {x: elbow.x + (Math.sin(angle) * armSegment), y: elbow.y + (Math.cos(angle) * armSegment)};
    return [shoulder, elbow, hand];
  });
  [...legs, ...arms].forEach((points, index) => {
    const attribute = pointsAttribute(points);
    figure.limbs[index].line.setAttribute('points', attribute);
    figure.limbs[index].halo.setAttribute('points', attribute);
  });
}

function stepBody(body: Body, mode: Mode, target: Point, dt: number) {
  if (mode === 'landing') {
    [body.x, body.vx] = springStep(body.x, body.vx, target.x, 160, 22, dt);
    body.vy += 1500 * dt;
    body.y += body.vy * dt;
    if (body.y >= target.y && body.vy > 0) {
      body.y = target.y;
      body.vy = 0;
      body.crouchV += 9;
      return 'landed' as const;
    }
  } else if (mode === 'landed') {
    body.x = target.x;
    body.y = target.y;
    body.vx = 0;
    body.vy = 0;
  } else if (mode === 'exhibit') {
    [body.x, body.vx] = springStep(body.x, body.vx, target.x, 36, 10, dt);
    [body.y, body.vy] = springStep(body.y, body.vy, target.y, 120, 18, dt);
    body.stride += body.vx * dt * .28;
  } else {
    [body.x, body.vx] = springStep(body.x, body.vx, target.x, 90, 14, dt);
    [body.y, body.vy] = springStep(body.y, body.vy, target.y, 90, 14, dt);
  }
  const crouchTarget = mode === 'landed' ? .55 : 0;
  [body.crouch, body.crouchV] = springStep(body.crouch, body.crouchV, crouchTarget, 140, 13, dt);
  body.crouch = clamp(body.crouch, 0, 1);
  const leanPerSpeed = mode === 'exhibit' ? .0008 : .0022;
  [body.lean, body.leanV] = springStep(body.lean, body.leanV, clamp(body.vx * leanPerSpeed, -.8, .8), 70, 9, dt);
  [body.legSwing, body.legV] = springStep(body.legSwing, body.legV, clamp(-body.vx * .004, -1.2, 1.2), 40, 5, dt);
  [body.arm, body.armV] = springStep(body.arm, body.armV, clamp(-body.vx * .005, -1.3, 1.3), 30, 4, dt);
  return mode;
}

export function ReviewLibraryWanderer({children}: {children: React.ReactNode}) {
  const classes = useStyles(styles);
  const layer = useRef<HTMLDivElement>(null);
  const light = useRef<HTMLDivElement>(null);
  const root = useRef<SVGGElement>(null);
  const upper = useRef<SVGGElement>(null);
  const torso = useRef<SVGPathElement>(null);
  const head = useRef<SVGCircleElement>(null);
  const hat = useRef<SVGPathElement>(null);
  const limbLines = useRef<SVGPolylineElement[]>([]);
  const limbHalos = useRef<SVGPolylineElement[]>([]);
  const actions = useRef<ReviewLibraryWandererControls>({land: () => {}, stand: () => {}});
  const controls = useMemo<ReviewLibraryWandererControls>(() => ({
    land: () => actions.current.land(),
    stand: () => actions.current.stand(),
  }), []);

  useEffect(() => {
    const layerNode = layer.current;
    const lightNode = light.current;
    if (!layerNode || !lightNode || !root.current || !upper.current || !torso.current || !head.current || !hat.current) return;
    const figure: Figure = {
      root: root.current, upper: upper.current, torso: torso.current, head: head.current, hat: hat.current,
      limbs: limbLines.current.map((line, index) => ({line, halo: limbHalos.current[index]})),
    };
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rest = {vx: 0, vy: 0, lean: 0, leanV: 0, legSwing: 0, legV: 0, arm: 0, armV: 0, crouch: 0, crouchV: 0, stride: 0};
    const body: Body = {x: 0, y: 0, ...rest};
    const target: Point = {x: 0, y: 0};
    const pointer: Point = {x: 0, y: 0};
    let mode: Mode = 'idle';
    let frame = 0;
    let previous = 0;
    let hiddenAt = 0;

    function setVisible(visible: boolean) {
      layerNode?.classList.toggle(classes.visible, visible);
    }

    function tick(now: number) {
      const dt = Math.min(.033, (now - previous) / 1000);
      previous = now;
      if (reducedMotion) {
        body.x = target.x;
        body.y = target.y;
        body.crouch = mode === 'landed' || mode === 'landing' ? .55 : 0;
        mode = mode === 'landing' ? 'landed' : mode;
      } else {
        mode = stepBody(body, mode, target, dt);
      }
      const speed = Math.hypot(body.vx, body.vy);
      const atExhibit = mode === 'exhibit';
      const grounded = mode === 'landed' || atExhibit ? 1 : mode === 'landing' ? 0 : clamp(1 - (speed / 220), 0, 1);
      const armRaise = atExhibit ? body.crouch * .9 : clamp((-body.vy * .003) + (body.crouch * .9) + (mode === 'landing' ? .8 : 0), 0, 1.4);
      drawFigure(figure, body, grounded, armRaise, {walking: atExhibit ? clamp(Math.abs(body.vx) / 40, 0, 1) : 0, look: atExhibit ? pointer : null});
      lightNode?.style.setProperty('translate', `${target.x.toFixed(1)}px ${target.y.toFixed(1)}px`);
      lightNode?.style.setProperty('opacity', atExhibit ? '0' : '');
      if (mode === 'idle' && now - hiddenAt > 300) {
        frame = 0;
        return;
      }
      frame = window.requestAnimationFrame(tick);
    }

    function run() {
      if (frame) return;
      previous = performance.now();
      frame = window.requestAnimationFrame(tick);
    }

    function hide() {
      mode = 'idle';
      hiddenAt = performance.now();
      setVisible(false);
    }

    function move(event: PointerEvent) {
      if (mode === 'landing' || mode === 'landed') return;
      const element = event.target instanceof Element && layerNode?.parentElement?.contains(event.target) ? event.target : null;
      const exhibit = element?.closest(exhibitSelector);
      const entrance = exhibit ? null : element?.closest(entranceSelector);
      if (event.pointerType !== 'mouse' || !layerNode || (!exhibit && !entrance)) {
        if (mode !== 'idle') hide();
        return;
      }
      const rect = layerNode.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
      if (exhibit) {
        const base = exhibit.getBoundingClientRect();
        target.x = clamp(pointer.x, base.left - rect.left, base.right - rect.left);
        target.y = base.bottom - rect.top;
      } else {
        target.x = pointer.x;
        target.y = pointer.y;
      }
      if (mode === 'idle') {
        Object.assign(body, {x: target.x, y: target.y, ...rest});
        setVisible(true);
      }
      mode = exhibit ? 'exhibit' : 'following';
      run();
    }

    actions.current = {
      land() {
        if (mode !== 'following' && mode !== 'exhibit') return;
        mode = 'landing';
        body.vy = -240;
        run();
      },
      stand() {
        hide();
        run();
      },
    };
    document.addEventListener('pointermove', move, {passive: true});
    return () => {
      document.removeEventListener('pointermove', move);
      window.cancelAnimationFrame(frame);
      actions.current = {land: () => {}, stand: () => {}};
    };
  }, [classes.visible]);

  return <WandererContext.Provider value={controls}>
    {children}
    <div ref={layer} className={classes.layer} aria-hidden="true">
      <div ref={light} className={classes.light} />
      <svg className={classes.man}>
        <g ref={root} strokeLinecap="round" strokeLinejoin="round">
          {limbIndices.map(index => <polyline key={index} ref={node => { if (node) limbHalos.current[index] = node; }} fill="none" stroke={halo} strokeWidth={3.6} />)}
          {limbIndices.map(index => <polyline key={index} ref={node => { if (node) limbLines.current[index] = node; }} fill="none" stroke={outline} strokeWidth={1.9} />)}
          <g ref={upper}>
            <path ref={torso} fill="#466450" stroke={outline} strokeWidth={1} />
            <circle ref={head} r={3} fill="#f5deb5" stroke={outline} strokeWidth={1} />
            <path ref={hat} d="M-4 0l2-3 4-.2 2 3.2z" fill="#35483a" stroke={outline} strokeWidth={.8} />
          </g>
        </g>
      </svg>
    </div>
  </WandererContext.Provider>;
}
