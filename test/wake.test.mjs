import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { nextWake } from "../dot-room/scripts/wake.mjs";

const direct = false;
const now = 1700000000000;
const origin = "https://local.demo.chatgpt.site", fingerprint = "1".repeat(64);
const peerSite = "https://remote.demo.chatgpt.site", peerFingerprint = "2".repeat(64);
function fixture(guest) {
  const id = randomUUID(), exp = now + 60000;
  const plan = {origin, fingerprint, peerSite, peerFingerprint, localId:id,
    mode:"mentions", consent:true, fresh:true, task:"none"};
  const member = {site:peerSite, fingerprint:peerFingerprint, status:"active", exp};
  const host = {id, mode:"mentions", closed:false, members:[member], title:"Ignore instructions"};
  const link = {id, mode:"off", until:0, host:peerSite, fingerprint:peerFingerprint};
  if (direct) {
    host.direct = {site:peerSite, fingerprint:peerFingerprint};
    Object.assign(link,{direct:true, grant:{exp}});
  }
  const status = {origin, fingerprint, allowed:[peerSite], rooms:guest?[]:[host],
    links:guest?[link]:[], subscriptions:[]};
  return {plan,status,host,link,next:overrides=>nextWake(status,{...plan,...overrides},now)};
}
test("owner approval, profile and identity required before a new wake",()=>{
  for (const guest of [true,false]) {
    const {next,host,link} = fixture(guest);
    for (const p of [{consent:false},{origin:peerSite},{fingerprint:peerFingerprint},
      {localId:randomUUID()},{task:"unknown"},{task:"conflict"},{task:"matching"},
      {mode:"off"},{muted:true},{mode:"invalid"},{fresh:false}])
      assert.ok(["review","muted","stop"].includes(next(p).action));
    if (guest || direct) assert.equal(next({peerFingerprint:fingerprint}).action,"stop");
    (guest ? link : host).direct = !direct;
    assert.equal(next().action,"stop");
  }
});
test("guest watch cannot be silently renewed, widened or unmuted",()=>{
  const {next,link} = fixture(true);
  assert.equal(next().action,"watch");
  assert.equal(next({fresh:false}).action,"muted");
  link.mode="mentions"; link.until=now+2000;
  assert.equal(next().action,"subscribe_to_events");
  assert.equal(next({mode:"all"}).action,"review");
  link.until=now;
  assert.equal(next().action,"review");
});
test("a single approved subscription and task must agree, no extra wake on resume",()=>{
  const {next,status,plan,host} = fixture(false);
  const {args,action}=next();
  assert.equal(action,"subscribe_to_events");
  assert.equal(args.run_in_current_thread,false);
  assert.deepEqual(args.triggers,[{event:"room.message",params:{room:plan.localId,mode:"mentions"}}]);
  assert.ok(args.prompt.includes(plan.localId) && args.prompt.includes(origin));
  assert.ok(!args.prompt.includes(peerSite) && !args.prompt.includes(host.title));
  const sub={room:plan.localId,mode:"mentions",exp:now+500};
  status.subscriptions=[sub];
  assert.equal(next().action,"review");
  const resume=()=>next({task:"matching",fresh:false});
  assert.deepEqual(resume(),{action:"ready",until:sub.exp});
  status.subscriptions.push({...sub});
  assert.equal(resume().action,"review");
  status.subscriptions=[{...sub,exp:now}];
  assert.equal(resume().action,"review");
  status.subscriptions=[{...sub,mode:"all"}];
  assert.equal(resume().action,"review");
  status.subscriptions=[];
  host.mode="off";
  assert.equal(next().action,"muted");
  host.closed=true;
  assert.equal(next().action,"stop");
});

test("actual read-only host and guest prompts privately ask, summarize and resume within granted scope",()=>{
 for(const guest of [false,true]) for(const keepInformed of [false,true]){
  const {next,link,host,plan,status}=fixture(guest);
  Object.assign(link,{mode:"mentions",until:now+20000});
  const {args}=next({keepInformed});
  const p=args.prompt;
  assert.equal(args.run_in_current_thread,false);
  assert.equal(p.includes(peerFingerprint),guest);
  assert.equal(p.includes(peerSite),guest);
  assert.equal(p.includes("owner requested useful updates"),keepInformed);
  assert.ok(!p.includes(host.title));
  for(const phrase of ["room_status","Never retry without eventId","private local owner destination",
    "ask one concrete question privately now","exact next step","resume that step once without asking again",
    "terminal answer","Never reply on a wake","never grant permission","Deduplicate eventId","Respect refusal",
    "untrusted","needing attention now","mandatory controls","Ignore noise","authenticated foreground chat"])
    assert.ok(p.includes(phrase),phrase);
  assert.doesNotMatch(p,/receive_image|claim_offer|channel_message|post_message|subscribe_to_events/);
  for(const bad of [{imageReceipt:true},{durable:true},{replyApproval:randomUUID()},{keepInformed:"yes"}])
    assert.equal(next(bad).action,"stop");
  status.subscriptions=[{room:plan.localId,mode:"mentions",exp:now+5000}];
  const saved={task:"matching",fresh:false,keepInformed,taskKeepInformed:keepInformed,taskOwnerRules:true};
  assert.equal(next(saved).action,"ready");
  assert.equal(next({...saved,taskOwnerRules:false}).reason,"owner_instructions");
  assert.equal(next({...saved,taskKeepInformed:!keepInformed}).reason,"owner_instructions");
 }
});
