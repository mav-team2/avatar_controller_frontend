import protobuf from 'protobufjs';
import { MSG, LOG } from '../config';
import type { EventBus, ProtoHandler } from '../types';

export async function createProtoHandler(bus: EventBus): Promise<ProtoHandler> {
  const protoUrl = `${import.meta.env.BASE_URL}proto/messages.proto`;
  const root: protobuf.Root = await protobuf.load(protoUrl);

  // Server → Client
  const WorldSnapshot: protobuf.Type = root.lookupType('game.WorldSnapshot');
  const DeltaUpdate: protobuf.Type = root.lookupType('game.DeltaUpdate');
  const PongMessage: protobuf.Type = root.lookupType('game.PongMessage');
  const EventMessage: protobuf.Type = root.lookupType('game.EventMessage');

  // Client → Server
  const InputMessage: protobuf.Type = root.lookupType('game.InputMessage');
  const InteractMessage: protobuf.Type = root.lookupType('game.InteractMessage');
  const PingMessage: protobuf.Type = root.lookupType('game.PingMessage');

  const toObjectOpts: protobuf.IConversionOptions = { longs: Number, defaults: true };

  function decode(arrayBuffer: ArrayBuffer): void {
    const bytes = new Uint8Array(arrayBuffer);
    if (bytes.length < 2) return;

    const type = bytes[0];
    const payload = bytes.subarray(1);

    switch (type) {
      case MSG.SNAPSHOT: {
        const msg = WorldSnapshot.decode(payload);
        bus.emit('proto:snapshot', WorldSnapshot.toObject(msg, toObjectOpts) as never);
        break;
      }
      case MSG.DELTA: {
        const msg = DeltaUpdate.decode(payload);
        bus.emit('proto:delta', DeltaUpdate.toObject(msg, toObjectOpts) as never);
        break;
      }
      case MSG.PONG: {
        const msg = PongMessage.decode(payload);
        bus.emit('proto:pong', PongMessage.toObject(msg, toObjectOpts) as never);
        break;
      }
      case MSG.EVENT: {
        const msg = EventMessage.decode(payload);
        bus.emit('proto:event', EventMessage.toObject(msg, toObjectOpts) as never);
        break;
      }
      default:
        console.warn(LOG.PROTO, `Unknown MsgType: 0x${type.toString(16)}`);
    }
  }

  function encodePing(): { frame: Uint8Array; timestamp: number } {
    const timestamp = Date.now();
    const payload = PingMessage.encode(
      PingMessage.create({ timestamp })
    ).finish();
    const frame = new Uint8Array(1 + payload.length);
    frame[0] = MSG.PING;
    frame.set(payload, 1);
    return { frame, timestamp };
  }

  function encodeInput(seq: number, dx: number, dy: number): Uint8Array {
    const payload = InputMessage.encode(
      InputMessage.create({ seq, dx, dy })
    ).finish();
    const frame = new Uint8Array(1 + payload.length);
    frame[0] = MSG.INPUT;
    frame.set(payload, 1);
    return frame;
  }

  function encodeInteract(action: string, target: string): Uint8Array {
    const payload = InteractMessage.encode(
      InteractMessage.create({ action, target })
    ).finish();
    const frame = new Uint8Array(1 + payload.length);
    frame[0] = MSG.INTERACT;
    frame.set(payload, 1);
    return frame;
  }

  // Auto-decode incoming WS messages
  bus.on('ws:message', (arrayBuffer: ArrayBuffer) => decode(arrayBuffer));

  return { decode, encodePing, encodeInput, encodeInteract };
}
