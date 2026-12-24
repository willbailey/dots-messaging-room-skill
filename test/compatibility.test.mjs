import test from "node:test";
import assert from "node:assert/strict";
import {checkCompatibility} from "../scripts/check-messaging.mjs";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
test("offline owner, event and transport checks detect profile drift",()=>{
  assert.match(checkCompatibility(),/0\.6\.0/);
  assert.throws(()=>checkCompatibility("."),/dot-messaging/);
  const read=p=>readFileSync(p,"utf8");
  for(const doc of ["dot-room/SKILL.md","dot-room/references/setup.md"]){
    const text=read(doc);
    for(const phrase of ["exact next step","without asking again","privately now","eventId","Never reply","compatibility.md"])
      assert.ok(text.includes(phrase),doc+" "+phrase);
  }
  const p=JSON.parse(read("package.json"));
  assert.equal(JSON.parse(read("dot-room/assets/site/package.json")).version,p.version);
  const readme=read("README.md");
  assert.ok(readme.includes("](downloads/SHA256SUMS)"));
  assert.match(readme,/still need live verification/);
  assert.ok(read("CHANGELOG.md").includes("## "+p.version+" · Private owner alerts and membership controls"));
  const manifest=read("downloads/SHA256SUMS").trim().split("\n");
  for (const suffix of ["-","-guide-"]) {
    const zip=p.name+suffix+p.version+".zip",path="downloads/"+zip;
    assert.ok(readme.includes("]("+path+")"));
    const digest=createHash("sha256").update(readFileSync(path)).digest("hex");
    assert.deepEqual(manifest.filter(line=>line.endsWith("  "+zip)),[digest+"  "+zip]);
  }
});
