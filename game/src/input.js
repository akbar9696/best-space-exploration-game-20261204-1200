// Farlight Survey — input.js
// One job: read the keyboard and mouse and hand the game a clean control
// state each tick. No game logic lives here.
export function makeInput() {
  return {
    keys: new Set(),
    mouse: { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 },
    pressed: new Set(), // keys pressed since the last tick (edge-triggered)
  };
}

export function attachInput(input, canvas, onKey) {
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    if (!event.repeat) {
      input.pressed.add(event.code);
      if (onKey) onKey(event.code);
    }
    input.keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => input.keys.delete(event.code));
  window.addEventListener('blur', () => input.keys.clear());
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.clickX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouse.clickY = ((event.clientY - rect.top) / rect.height) * canvas.height;
    input.mouse.clicked = true;
  });
}

function down(input, ...codes) {
  return codes.some((c) => input.keys.has(c));
}

/** Control state for this tick, from held keys. */
export function readControls(input) {
  return {
    thrust: down(input, 'KeyW', 'ArrowUp'),
    brake: down(input, 'KeyS', 'ArrowDown'),
    left: down(input, 'KeyA', 'ArrowLeft'),
    right: down(input, 'KeyD', 'ArrowRight'),
  };
}

/** Drain edge-triggered keys pressed since the last tick. */
export function drainPressed(input) {
  const out = new Set(input.pressed);
  input.pressed.clear();
  return out;
}

export function drainClick(input) {
  if (!input.mouse.clicked) return null;
  input.mouse.clicked = false;
  return { x: input.mouse.clickX, y: input.mouse.clickY };
}
