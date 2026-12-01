type RoomEvent =
  | { type: "message"; id: string; at: string }
  | { type: "call"; callId: string; status: string };

type Listener = (event: RoomEvent) => void;

const rooms = new Map<string, Set<Listener>>();

export function roomChannel(domain: string, track: string): string {
  return `${domain}:${track}`;
}

export function subscribeRoom(channel: string, listener: Listener): () => void {
  const set = rooms.get(channel) ?? new Set<Listener>();
  set.add(listener);
  rooms.set(channel, set);
  return () => {
    set.delete(listener);
    if (set.size === 0) rooms.delete(channel);
  };
}

export function publishRoomEvent(domain: string, track: string, event: RoomEvent): void {
  const set = rooms.get(roomChannel(domain, track));
  if (!set) return;
  for (const listener of set) {
    try {
      listener(event);
    } catch {
      // Ignore closed stream listeners.
    }
  }
}
