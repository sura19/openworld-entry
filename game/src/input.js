// input.js — keyboard and mouse: WASD/arrows to move, Shift to sprint,
// E to interact, M for the full map, click to walk to a point, right-click
// to drop a waypoint pin, wheel to zoom the camera.

export function makeInput(canvas) {
  const input = {
    keys: new Set(), pressed: new Set(),
    mouse: { x: 0, y: 0, down: false },
    walkTarget: null, pin: null, zoomDelta: 0,
  };
  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (!input.keys.has(k)) input.pressed.add(k);
    input.keys.add(k);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  });
  addEventListener('keyup', (e) => input.keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('mousemove', (e) => { input.mouse.x = e.clientX; input.mouse.y = e.clientY; });
  canvas.addEventListener('mousedown', (e) => {
    input.mouse.down = true;
    input.click = { x: e.clientX, y: e.clientY, button: e.button };
  });
  addEventListener('mouseup', () => { input.mouse.down = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => { input.zoomDelta += Math.sign(e.deltaY); }, { passive: true });
  return input;
}

export function moveAxis(input) {
  let x = 0, y = 0;
  if (input.keys.has('a') || input.keys.has('arrowleft')) x -= 1;
  if (input.keys.has('d') || input.keys.has('arrowright')) x += 1;
  if (input.keys.has('w') || input.keys.has('arrowup')) y -= 1;
  if (input.keys.has('s') || input.keys.has('arrowdown')) y += 1;
  const len = Math.hypot(x, y);
  return len ? { x: x / len, y: y / len } : { x: 0, y: 0 };
}
export function wasPressed(input, key) { return input.pressed.has(key); }
export function endInputFrame(input) { input.pressed.clear(); input.click = null; input.zoomDelta = 0; }
