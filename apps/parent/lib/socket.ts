import type { Server as SocketServer } from "socket.io";

declare global {
  // eslint-disable-next-line no-var
  var socketServer: SocketServer | undefined;
}

export function setSocketServer(io: SocketServer): void {
  global.socketServer = io;
}

export function getSocketServer(): SocketServer | null {
  return global.socketServer ?? null;
}

export function emitToFamily(familyId: string, event: string, data: unknown): void {
  const io = getSocketServer();
  if (io) {
    io.to(`family-${familyId}`).emit(event, data);
  }
}
