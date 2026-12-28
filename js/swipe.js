/* Swiping sideways. Drag, flick or scroll inside `zones` to move, coast and settle:
   grab()       it starts to move
   move(pixels) how far it has gone since then, to the right
   drop()       it has settled
   tap(x)       a tap, not a swipe
   Gives back stop(), which leaves it where it is, and start(event, tap, slack), which takes over a press
   from somewhere else. It can move `slack` pixels and still be a tap. */
export function swipe(el, zones, { grab, move, drop, tap }) {
  let pointer = null, // the finger or mouse button that's down
    moving = false,
    distance = 0,
    speed = 0, // pixels a second
    frame,
    timer;

  const halt = () => {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
  };
  const begin = () => {
    if (!moving) {
      moving = true;
      distance = 0;
      grab();
    }
  };
  const settle = () => {
    moving = false;
    drop();
  };
  function coast(last) {
    frame = requestAnimationFrame((time) => {
      const passed = Math.min(0.05, Math.max(0, time - last) / 1000);
      speed *= Math.exp(-passed * 2);
      distance += speed * passed;
      move(distance);
      if (Math.abs(speed) < 60) settle();
      else coast(time);
    });
  }

  function start(e, tapped = tap, slack = 8) {
    if (pointer || e.button) return false;
    halt();
    el.setPointerCapture(e.pointerId);
    pointer = { id: e.pointerId, start: e.clientX, x: e.clientX, time: e.timeStamp, tapped, slack };
    speed = 0;
    return true;
  }
  el.addEventListener('pointerdown', (e) => {
    if (e.target.closest(zones) && !e.target.closest('button')) start(e);
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pointer?.id) return;
    if (!moving && Math.abs(e.clientX - pointer.start) < pointer.slack) return;
    begin();
    const step = e.clientX - pointer.x,
      passed = Math.max(1, e.timeStamp - pointer.time);
    speed = 0.5 * speed + (0.5 * step * 1000) / passed;
    distance += step;
    Object.assign(pointer, { x: e.clientX, time: e.timeStamp });
    move(distance);
  });
  const lift = (e) => {
    if (e.pointerId !== pointer?.id) return;
    /* a finger that stops before it lifts isn't a flick */
    if (e.timeStamp - pointer.time > 90) speed = 0;
    const { tapped } = pointer;
    pointer = null;
    if (moving) coast(performance.now());
    else if (e.type === 'pointerup') tapped(e.clientX);
  };
  el.addEventListener('pointerup', lift);
  el.addEventListener('pointercancel', lift);
  el.addEventListener(
    'wheel',
    (e) => {
      if (!e.target.closest(zones)) return;
      e.preventDefault();
      halt();
      begin();
      distance -= Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      move(distance);
      timer = setTimeout(settle, 160);
    },
    { passive: false },
  );

  return {
    start,
    stop() {
      halt();
      pointer = null;
      moving = false;
    },
  };
}
