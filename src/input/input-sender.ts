import { INPUT_SEND_INTERVAL_MS, LOG } from '../config';
import type { EventBus, JoystickData, ProtoHandler, WsClient } from '../types';

/**
 * Subscribes to joystick events and sends InputMessages at ~15Hz.
 * Skips sending when idle (dx=0, dy=0) after sending one final zero frame.
 */
export function createInputSender(
  bus: EventBus,
  ws: WsClient,
  proto: ProtoHandler,
): { destroy: () => void } {
  let seq = 0;
  let currentDx = 0;
  let currentDy = 0;
  let sentZero = false;

  const unsubJoystick = bus.on('input:joystick', (data: JoystickData) => {
    currentDx = data.dx;
    currentDy = data.dy;
    sentZero = false;
    console.log(LOG.INPUT, 'Joystick update', { dx: currentDx, dy: currentDy });
  });

  // Interact button sends InteractMessage immediately
  const unsubInteract = bus.on('input:interact', () => {
    if (!ws.isConnected()) return;
    const frame = proto.encodeInteract('greet', '');
    console.log(LOG.INPUT, 'Send interact');
    ws.send(frame);
  });

  const timer = setInterval(() => {
    if (!ws.isConnected()) return;

    const isIdle = Math.abs(currentDx) < 0.01 && Math.abs(currentDy) < 0.01;

    if (isIdle && sentZero) {
      // Already sent the final zero frame, skip
      return;
    }

    if (isIdle) {
      // Send one final (0, 0) then pause
      const frame = proto.encodeInput(seq++, 0, 0);
      console.log(LOG.INPUT, 'Send input', { seq: seq - 1, dx: 0, dy: 0 });
      ws.send(frame);
      sentZero = true;
      return;
    }

    // Active movement
    const frame = proto.encodeInput(seq++, currentDx, currentDy);
    console.log(LOG.INPUT, 'Send input', { seq: seq - 1, dx: currentDx, dy: currentDy });
    ws.send(frame);
  }, INPUT_SEND_INTERVAL_MS);

  function destroy(): void {
    unsubJoystick();
    unsubInteract();
    clearInterval(timer);
  }

  return { destroy };
}
