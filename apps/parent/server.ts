import { createServer } from "node:http";
import { parse } from "node:url";
import next from "next";
import { Server as SocketServer } from "socket.io";
import { setSocketServer } from "./lib/socket";

const dev = process.env.NODE_ENV !== "production";
const port = parseInt(process.env.PORT ?? "3000", 10);

async function main() {
  const app = next({ dev });
  const handle = app.getRequestHandler();

  await app.prepare();

  const httpServer = createServer((req, res) => {
    const parsedUrl = parse(req.url ?? "/", true);
    handle(req, res, parsedUrl).catch((err: unknown) => {
      console.error("Next.js request error", err);
      res.statusCode = 500;
      res.end("Internal server error");
    });
  });

  const io = new SocketServer(httpServer, {
    cors: {
      origin: [
        process.env.NEXT_PUBLIC_CHILD_URL ?? "http://localhost:3001",
        process.env.NEXT_PUBLIC_PARENT_URL ?? "http://localhost:3000",
      ],
      credentials: true,
    },
    path: "/socket.io/",
  });

  setSocketServer(io);

  io.on("connection", (socket) => {
    socket.on("join-family", (familyId: string) => {
      void socket.join(`family-${familyId}`);
    });
    socket.on("leave-family", (familyId: string) => {
      void socket.leave(`family-${familyId}`);
    });
  });

  httpServer.listen(port, () => {
    console.log(`> Parent app ready on http://localhost:${port}`);
  });
}

main().catch((err) => {
  console.error("Failed to start server", err);
  process.exit(1);
});
