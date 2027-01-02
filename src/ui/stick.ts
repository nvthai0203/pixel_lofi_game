import { readStick, type Steering } from '../controls/steering';
import { byId } from './dom';

/** Connects the stick for the thumb, which the style sheet only shows on touch screens. */
export function bindStick(): Steering {
  const stick = byId('stick', HTMLDivElement);
  const knob = byId('stick-knob', HTMLDivElement);
  const steering: Steering = { direction: null };
  let held: number | null = null;

  const move = ({ clientX, clientY }: PointerEvent) => {
    const { left, top, width, height } = stick.getBoundingClientRect();
    const push = { x: clientX - left - width / 2, y: clientY - top - height / 2 };
    const { knob: at, direction } = readStick(push, width / 2 - knob.offsetWidth / 4);
    knob.style.translate = `${at.x}px ${at.y}px`;
    steering.direction = direction;
  };
  const letGo = (event: PointerEvent) => {
    if (event.pointerId !== held) return;
    held = null;
    steering.direction = null;
    knob.style.translate = '';
  };

  stick.addEventListener('pointerdown', (event) => {
    if (held !== null) return;
    held = event.pointerId;
    // Goes on when the thumb slides off the stick.
    stick.setPointerCapture(event.pointerId);
    move(event);
  });
  stick.addEventListener('pointermove', (event) => {
    if (event.pointerId === held) move(event);
  });
  stick.addEventListener('pointerup', letGo);
  stick.addEventListener('pointercancel', letGo);
  stick.addEventListener('lostpointercapture', letGo);
  return steering;
}
