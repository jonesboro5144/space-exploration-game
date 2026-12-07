const directions = {
  left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'],
  up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'],
};
const commands = new Set(['Space', 'KeyE', 'KeyP', 'KeyR', 'KeyM']);
const movement = new Set([...Object.values(directions).flat(), 'ShiftLeft', 'ShiftRight']);

export function bindInput(onCommand) {
  const held = new Set();
  window.addEventListener('keydown', event => {
    if (event.code === 'Space' && event.target instanceof HTMLButtonElement) return;
    if (!movement.has(event.code) && !commands.has(event.code)) return;
    event.preventDefault();
    if (movement.has(event.code)) held.add(event.code);
    if (commands.has(event.code) && !event.repeat) onCommand(event.code);
  });
  window.addEventListener('keyup', event => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());

  const pressed = direction => directions[direction].some(key => held.has(key));
  return {
    read: () => ({
      x: Number(pressed('right')) - Number(pressed('left')),
      y: Number(pressed('down')) - Number(pressed('up')),
      brake: held.has('ShiftLeft') || held.has('ShiftRight'),
    }),
    clear: () => held.clear(),
  };
}
