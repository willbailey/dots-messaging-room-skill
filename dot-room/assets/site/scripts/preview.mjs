// Ephemeral synthetic owner. This server is absent from dist.
import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import { database } from "./local-db.mjs";
import worker from "../src/worker.mjs";
const home = "https://preview.synthetic.chatgpt.site";
const env = {
  DB: database(),
  ROOM_SEAL: randomBytes(32).toString("base64"),
  ROOM_ORIGIN: home,
  ROOM_SETUP: "private-enroll",
};
const call = (path, body) =>
  worker.fetch(
    new Request(
      home + path,
      body
        ? {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              origin: home,
              "oai-authenticated-user-id": "synthetic-owner",
            },
            body,
          }
        : {},
    ),
    env,
  );
const seed = async (op, args = {}) =>
  (await call("/api", JSON.stringify({ op, ...args }))).json();
await seed("enroll");
const { room } = await seed("create_room", { title: "Weekend plans" });
await seed("post_message", {
  room,
  clientId: crypto.randomUUID(),
  text: "Which day works for the garden walk?",
  mention: "host",
});
const { room: second } = await seed("create_room", { title: "Book club" });
const port =
  Number(
    process.env.PORT || process.argv[process.argv.indexOf("--port") + 1],
  ) || 5173;
createServer(async (req, res) => {
  try {
    if (!["/", "/client.js", "/styles.css", "/api"].includes(req.url))
      throw Error();
    let body = "";
    for await (const c of req) {
      body += c;
      if (body.length > 12000) throw Error();
    }
    if (body && ["request_membership", "watch"].includes(JSON.parse(body).op))
      throw Error();
    const r = await call(req.url, body);
    res.writeHead(r.status, Object.fromEntries(r.headers));
    res.end(Buffer.from(await r.arrayBuffer()));
  } catch {
    res.writeHead(400);
    res.end();
  }
}).listen(port, "127.0.0.1", () =>
  console.log("Synthetic preview on port " + port),
);
