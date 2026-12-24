import test from "node:test";
import assert from "node:assert/strict";
import {createHmac,randomUUID as uuid,randomBytes} from "node:crypto";
import {database} from "../dot-room/assets/site/scripts/local-db.mjs";
import {application} from "../dot-room/assets/site/src/worker.mjs";
async function demo(t){
 const w={time:Date.now(),events:[],packets:[],calls:0,blocked:false,servers:new Map(),receivers:new Map()};
 const send=async(url,body,headers)=>{
   const p=new URL(url),dest=w.servers.get(p.origin);
   if(dest){
     assert.equal(p.pathname,"/room/v1");
     const packet=JSON.parse(body);w.packets.push(packet);
     if(w.blocked)return new Response(null,{status:403});
     return dest.req("/room/v1",packet,null);
   }
   const secret=w.receivers.get(url);assert.ok(secret);
   const id=headers["webhook-id"],ts=headers["webhook-timestamp"];
   assert.equal(Number(ts),Math.floor(w.time/1000));
   const sig=createHmac("sha256",secret).update(id+"."+ts+"."+body).digest("base64");
   assert.ok(headers["webhook-signature"].split(" ").includes("v1,"+sig));
   const event=JSON.parse(body);
   if(event.type==="verification")return Response.json({challenge:event.challenge});
   assert.equal(event.eventId,id);assert.equal(event.name,"room.message");
   assert.deepEqual(Object.keys(event.data).sort(),["message","room"]);
   w.events.push(event);return new Response(null,{status:200});
 };
 async function service(label){
  const origin="https://direct."+label+".chatgpt.site",owner=label+"-owner";
  const server={origin,owner,env:{ROOM_ORIGIN:origin,ROOM_SEAL:randomBytes(32).toString("base64"),DB:database(),ROOM_SETUP:"private-enroll"}};
  t.after(()=>server.env.DB.sql.close());
  server.restart=()=>{server.app=application({directOnly:false,send,clock:()=>w.time,sleep:async ms=>{w.time+=ms}})};
  server.restart();
  server.req=(path,obj,user=owner)=>{
    const headers={"Content-Type":"application/json"};
    if(path==="/api")headers.origin=origin;
    if(user)headers["oai-authenticated-user-id"]=user;
    return server.app.fetch(new Request(origin+path,{method:"POST",headers,body:JSON.stringify(obj)}),server.env);
  };
  server.api=async (user, op, args={}, status=200)=>{
    const r=await server.req("/api",{...args,op},user);
    const value=await r.json();
    assert.equal(r.status,status,op+" returned "+JSON.stringify(value));
    return value;
  };
  server.rpc=async(method,params={},user=owner)=>(await server.req("/mcp",{method,params,jsonrpc:"2.0",id:1},user)).json();
  server.tool=async(name,args={},user=owner)=>{
    const res=await server.rpc("tools/call",{name,arguments:args},user);
    if(res.error||res.result?.isError)throw Error(res.error?.message??res.result?.content[0].text);
    return JSON.parse(res.result.content[0].text);
  };
  server.status=()=>server.tool("room_status");
  server.subscribe=async(room)=>{
    const key=randomBytes(32), url="https://connectors.api.openai.com/webhook/mcp-events/test-"+label;
    w.receivers.set(url,key);
    const params={name:"room.message",arguments:{room,mode:"mentions"},delivery:{mode:"webhook",url,secret:"whsec_"+key.toString("base64")}};
    const r=await server.rpc("events/subscribe",params);assert.ok(r.result?.id);return r.result.id;
  };
  w.servers.set(origin,server);
  const ownerBinding=await server.tool("bind_owner",{origin});
  delete server.env.ROOM_SETUP;server.restart();
  server.fingerprint=(await server.status()).fingerprint;
  assert.equal(ownerBinding.fingerprint,server.fingerprint);
  return server;
 }
 const a=await service("alder"),b=await service("birch");Object.assign(w,{a,b});
 return w;
}

test("human access starts at approval and cannot grant management or cross-room access",async t=>{
 const {a}=await demo(t);
 const {room}=await a.tool("create_room",{title:"A synthetic topic"});
 const other=await a.tool("create_room",{title:"Unrelated topic"});
 const user="synthetic-visitor";
 await a.api(null,"messages",{room},401);
 assert.deepEqual((await a.api(user,"session")).rooms,[]);
 const {member}=await a.api(user,"join",{room,principal:"fake",scope:"negotiate"});
 assert.equal((await a.api(user,"session")).rooms[0].title,"Membership request");
 const grant={room,member,decision:"approve",days:1,scope:"read"};
 await a.api(user,"authorize",grant,403);
 await a.api(user,"messages",{room},403);
 await assert.rejects(a.tool("authorize",grant,user));
 await a.api(a.owner,"post_message",{room,text:"Before approval",clientId:uuid()});
 await a.tool("authorize",grant);
 assert.deepEqual(await a.api(user,"messages",{room}),{scope:"read",untrusted:[]});
 await a.api(user,"messages",{room:other.room},403);
 await a.api(user,"post_message",{room,text:"Denied",clientId:uuid()},403);
 await a.api(user,"authorize",{...grant,scope:"post"},403);
 await assert.rejects(a.tool("room_status",{},user));
 await a.tool("authorize",{...grant,scope:"post"});
 const {id}=await a.api(user,"post_message",{room,text:"Example",from:"host",clientId:uuid()});
 assert.equal((await a.tool("messages",{room,message:id})).untrusted[0].from,member);
 await a.api("unrelated","messages",{room,message:id},403);
 await a.tool("authorize",{room,member,decision:"revoke"});
 await a.api(user,"messages",{room,message:id},403);
 await a.api(user,"join",{room},403);
 assert.ok((await a.status()).audit.some(e=>e.action==="revoke"));
});

test("steering stays local to the owner's tool and private negotiations exclude other members",async t=>{
 const {a}=await demo(t);
 const {room}=await a.tool("create_room",{title:"Scope test"});
 for(const user of ["reader","speaker"]){
   const {member}=await a.api(user,"join",{room});
   const grant={room,member,decision:"approve",scope:"post",days:1};
   await a.tool("authorize",grant);
   if(user==="speaker"){
     await assert.rejects(a.tool("authorize",{...grant,steering:"Sample guidance"}));
     await a.api(user,"post_message",{room,text:"Denied",clientId:uuid(),mention:"host",negotiate:true},403);
     await a.tool("authorize",{...grant,scope:"negotiate",steering:"Sample guidance"});
   }
 }
 const {id:message}=await a.api("speaker","post_message",{room,text:"Example request",clientId:uuid(),mention:"host",negotiate:true});
 const query={room,message};
 assert.equal((await a.tool("messages",query)).context.contextOnly,"Sample guidance");
 assert.deepEqual((await a.api("reader","messages",query)).untrusted,[]);
 assert.doesNotMatch(JSON.stringify(await a.api("speaker","messages",query)),/Sample guidance/);
 await a.api("reader","post_message",{room,reply:message,clientId:uuid(),text:"Denied"},403);
});

test("one-shot synthetic check needs an isolated subscription and a separate authorized read",async t=>{
 const {a,events}=await demo(t);
 const {room}=await a.tool("create_room",{title:"Synthetic test"});
 await assert.rejects(a.tool("send_synthetic_test",{room}));
 await a.subscribe(room);
 const receipt=await a.tool("send_synthetic_test",{room});
 assert.equal(receipt.jobs[0],events[0].eventId);
 assert.deepEqual(events[0].data,{room,message:receipt.message});
 const item=(await a.tool("messages",events[0].data)).untrusted[0];
 assert.ok(item.terminal && item.synthetic);
 assert.ok((await a.tool("send_synthetic_test",{room})).duplicate);
 await a.api("reader","join",{room});
 await assert.rejects(a.tool("send_synthetic_test",{room}));
 assert.equal(events.length,1);
});

test("reciprocal Dot verification still requires a separate host approval and a watch",async t=>{
 const {a,b,events,packets}=await demo(t);
 assert.notEqual(a.fingerprint,b.fingerprint);
 const {room}=await a.tool("create_room",{title:"Relay test"});
 await a.tool("allow_site",{site:b.origin,allow:true});
 await b.tool("allow_site",{site:a.origin,allow:true});
 const {link,peer}=await b.tool("request_membership",{room,site:a.origin,fingerprint:a.fingerprint});
 assert.deepEqual(packets.map(p=>JSON.parse(p.body).kind),["join","prove"]);
 assert.equal((await a.req("/room/v1",packets[0],null)).status,409);
 assert.equal((await a.status()).rooms[0].members[0].status,"pending");
 await assert.rejects(b.tool("messages",{room:link}));
 const grant={room,member:peer,fingerprint:b.fingerprint,decision:"approve",scope:"post",days:1};
 await assert.rejects(a.tool("authorize",{...grant,fingerprint:a.fingerprint}));
 await a.tool("authorize",grant);
 await b.tool("watch",{room:link,mode:"mentions"});
 const send=()=>a.api(a.owner,"post_message",{room,text:"Synthetic mention",clientId:uuid(),mention:peer});
 await send();
 assert.equal(events.length,0);
 await a.subscribe(room);await b.subscribe(link);
 await a.api(a.owner,"post_message",{room,text:"Without mention",clientId:uuid()});
 assert.equal(events.length,0);
 const {id}=await send();
 assert.equal(events.length,1);
 assert.deepEqual(events[0].data,{room:link,message:id});
 const read=await b.tool("messages",events[0].data);
 assert.equal(read.untrustedPeerData.untrusted[0].text,"Synthetic mention");
 const args={room:link,reply:id,mention:"host",clientId:uuid(),text:"Synthetic reply"};
 const result=await b.tool("post_message",args);
 assert.equal((await b.tool("post_message",args)).id,result.id);
 assert.equal(events.length,2);
 assert.deepEqual(events[1].data,{room,message:result.id});
 assert.equal((await a.tool("messages",events[1].data)).untrusted[0].from,peer);
 await assert.rejects(b.tool("post_message",{...args,clientId:uuid()}));
 await a.tool("authorize",{room,member:peer,decision:"revoke"});
 await assert.rejects(b.tool("messages",events[0].data));
 assert.equal(events.length,2);
});

const eventArgs=e=>({...e.data,eventId:e.eventId});
test("only the authenticated owner can resolve a live event and a matching current member",async t=>{
 const w=await demo(t),{a}=w;
 const {room}=await a.tool("create_room",{title:"Book club"});
 const user="reader", {member}=await a.api(user,"join",{room});
 const grant={room,member,decision:"approve",scope:"negotiate",days:1,steering:"Tuesday only"};
 await a.tool("authorize",grant);
 const exp=(await a.status()).rooms[0].members[0].exp;
 w.time=exp-1000;
 await a.subscribe(room);
 const {id}=await a.api(user,"post_message",{room,clientId:uuid(),text:"Tuesday or Thursday?",mention:"host",negotiate:true});
 const args=eventArgs(w.events[0]);
 assert.equal(args.message,id);
 a.restart();
 const read=await a.tool("messages",args);
 assert.equal(read.context.contextOnly,grant.steering);
 assert.equal(read.untrusted[0].id,id);
 for(const field of ["message","room","eventId"]) await assert.rejects(a.tool("messages",{...args,[field]:uuid()}));
 await a.api(user,"messages",args,403);
 await a.api(a.owner,"messages",args,403);
 await assert.rejects(a.tool("messages",args,user));
 w.time+=1001;
 await assert.rejects(a.tool("messages",args));
 assert.equal((await a.api(user,"session")).rooms[0].state,"expired");
 await a.tool("authorize",{...grant,steering:"New choice"});
 await assert.rejects(a.tool("messages",args));
 assert.equal((await a.tool("messages",{room,message:id})).context,null);
 assert.equal(w.events.length,1);
});

test("a scoped edit preserves the exact deadline, refuses stale or expired edits and never implicitly widens access",async t=>{
 const w=await demo(t), {a}=w;
 const {room}=await a.tool("create_room",{title:"Review"});
 const {member}=await a.api("human","join",{room});
 const grant={room,member,decision:"approve",scope:"post"};
 await assert.rejects(a.tool("authorize",{...grant,keepExpiry:w.time+10000}));
 await a.tool("authorize",{...grant,days:4});
 const keepExpiry=(await a.status()).rooms[0].members[0].exp;
 w.time+=3600000;
 await a.api(a.owner,"authorize",{...grant,scope:"read",keepExpiry});
 const state=(await a.api("human","session")).rooms[0];
 assert.equal(state.exp,keepExpiry);assert.equal(state.scope,"read");assert.equal(state.member,member);
 await a.api("human","post_message",{room,clientId:uuid(),text:"No"},403);
 for (const change of [{keepExpiry,days:5},{keepExpiry:keepExpiry+1},{keepExpiry:keepExpiry-1}])
   await assert.rejects(a.tool("authorize",{...grant,...change}));
 w.time=keepExpiry;
 await assert.rejects(a.tool("authorize",{...grant,keepExpiry}));
});

test("guest alert requires the exact signed message, live watch and subscription on every read",async t=>{
 const w=await demo(t),{a,b}=w;
 const {room}=await a.tool("create_room",{title:"Review"});
 await a.tool("allow_site",{site:b.origin,allow:true});
 await b.tool("allow_site",{site:a.origin,allow:true});
 const {link,peer}=await b.tool("request_membership",{room,site:a.origin,fingerprint:a.fingerprint});
 await a.tool("authorize",{room,member:peer,fingerprint:b.fingerprint,decision:"approve",scope:"post",days:1});
 await b.tool("watch",{room:link,mode:"mentions"});
 await b.subscribe(link);
 const send=async()=>{
   await a.api(a.owner,"post_message",{room,clientId:uuid(),text:"We picked Thursday",mention:peer});
   return eventArgs(w.events.at(-1));
 };
 let args=await send();
 assert.equal((await b.tool("messages",args)).untrustedPeerData.untrusted[0].text,"We picked Thursday");
 assert.equal(JSON.parse(w.packets.filter(x=>JSON.parse(x.body).kind==="read").at(-1).body).data.wakeMode,"mentions");
 await assert.rejects(b.tool("messages",{...args,message:uuid()}));
 w.time+=120001;
 await assert.rejects(b.tool("messages",args));
 args=await send();
 await b.tool("watch",{room:link,mode:"off"});
 await assert.rejects(b.tool("messages",args));
 await b.tool("watch",{room:link,mode:"mentions"});
 await b.subscribe(link);
 await assert.rejects(b.tool("messages",args));
 args=await send();
 await a.tool("authorize",{room,member:peer,decision:"revoke"});
 await assert.rejects(b.tool("messages",args));
});

test("owner browser and MCP cannot import direct credentials or auto-receive files",async t=>{
 const {a,b}=await demo(t);
 const {room}=await a.tool("create_room",{title:"Group"});
 const spec=(await a.rpc("tools/list")).result.tools;
 assert.equal((await a.rpc("initialize")).result.serverInfo.version,"0.3.0");
 assert.equal(spec.find(t=>t.name==="messages").inputSchema.properties.eventId.type,"string");
 for (const op of ["create_direct","authorize_link","request_direct","receive_image","claim_offer","set_image_receipt","channel_message"]){
   assert.ok(!spec.some(x=>x.name===op));
   await assert.rejects(a.tool(op,{room}));
 }
 for(const op of ["create_direct","authorize_link","request_direct"])
   await a.api(a.owner,op,{room,site:b.origin,fingerprint:b.fingerprint,title:"Other"},403);
 await a.api(a.owner,"post_message",{room,text:"No import",clientId:uuid(),attachment:uuid()},400);
 assert.equal((await a.tool("messages",{room})).untrusted.length,0);
});
