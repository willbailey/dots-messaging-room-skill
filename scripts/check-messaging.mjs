// Inspect the other project strictly as data. Never import it into Room.
import { readFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";

const room = fileURLToPath(new URL("../dot-room", import.meta.url));
const read = (...parts) => readFileSync(join(...parts),"utf8").replace(/\r\n/g,"\n");
const section = (s,a,b) => {
  const from=s.indexOf(a), to=s.indexOf(b,from+1);
  assert.ok(from>=0 && to>from, "Missing contract block: "+a);
  return s.slice(from,to).trim();
};
const digest = text => createHash("sha256").update(text).digest("hex");
const reviewed = "0.6.0";
const ownerHash = "4e3262264b60cdc3fe31130865a0cfc2fd48026bd2a9e35ff5993591c53bde34";
const common = text => section(text,"export function ownerInstructions", "Pause only the blocked action.");
const eventShape = text => section(text,"export const eventName","function secretBytes")
  .replace(/description:\s*"[^"]*",?/g,"");
const shapeHash = "c499e5ef87c5e3dbc618198e22fb3189534630ff1302718bcfca35bd596289f8";
const normalized = text => text.replace('(expect.kind==="file.read.ok" ? 268288 : 60000)','60000');
const securityHash = "b32e7aa3e504901d80d398fd92759a701baa5c5f323df7393314dce9a23adb24";

export function checkCompatibility(path, allowPrevious=false) {
  const local=read(room,"scripts/wake.mjs");
  assert.equal(digest(common(local)),ownerHash,"Room private owner model instructions changed. Review the Messaging baseline.");
  assert.equal(digest(eventShape(read(room,"assets/site/src/events.mjs"))),shapeHash,"Room event shape changed");
  assert.equal(digest(read(room,"assets/site/src/security.mjs")),securityHash,"Room guards changed");
  assert.ok(read(room,"references/compatibility.md").includes("Dot Messaging "+reviewed));
  if (!path) return "Room matches the offline "+reviewed+" baseline.";
  const meta=JSON.parse(read(path,"package.json"));
  assert.equal(meta.name,"dot-messaging");
  if (allowPrevious && meta.version==="0.5.2") return "::warning::Messaging 0.6.0 is absent from main. Only Room's offline baseline was checked.";
  assert.equal(meta.version,reviewed,"Review paired releases before updating the baseline.");
  const direct=join(path,"dot-messaging");
  assert.equal(JSON.parse(read(direct,"assets/site/package.json")).version,reviewed);
  assert.equal(digest(common(read(direct,"scripts/wake.mjs"))),ownerHash,"Review owner notification behavior in both projects");
  assert.equal(digest(eventShape(read(direct,"assets/site/src/events.mjs"))),shapeHash,"Review event names, filters and payloads");
  assert.equal(digest(normalized(read(direct,"assets/site/src/security.mjs"))),securityHash,"Review origin, signature and callback checks");
  return "Matched Dot Messaging "+reviewed+" owner behavior, event shape and transport guards.";
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const [, , path, flag] = process.argv;
  assert.ok(path && (!flag || flag==="--allow-previous"),"Usage: npm run check:messaging -- ../dot-messaging");
  console.log(checkCompatibility(path,flag==="--allow-previous"));
}
