// Run the actual shipped browser module against a minimal in-memory DOM. No
// remote URLs, browser sessions or live users participate in this test.
import test from "node:test";
import assert from "node:assert/strict";
import {runInNewContext} from "node:vm";
import {client} from "../dot-room/assets/site/src/ui.mjs";

async function open(owner=true){
 const appId="room-a", exp=Date.now()+120000;
 const calls=[],clipboard=[];
 const rooms=["room-a","room-b"].map((id,i)=>({id,title:i?"Second":"First",mode:"mentions",closed:false,locked:false,
    members:i?[]:[{id:"member-a",handle:"opaque-user",status:"active",scope:"read",exp,steering:""},
      {id:"member-b",handle:"pending-user",status:"pending",scope:"read",steering:""}]}));
 class Element{
   constructor(tag){this.tag=tag;this.children=[];this.textContent="";this.value="";}
   append(...nodes){for(const x of nodes){x.parent=this;this.children.push(x);}}
   replaceChildren(...nodes){for(const x of this.children)x.parent=null;this.children=[];this.append(...nodes);}
   setAttribute(k,v){this[k]=v;}
   get isConnected(){return this===dom.app || !!this.parent?.isConnected;}
   get tree(){return [this,...this.children.flatMap(x=>x.tree)];}
   querySelector(tag){return this.tree.find(x=>x.tag===tag);}
   add(x){if(!this.value)this.value=x.value;}
 }
 const dom={app:new Element("main"),identity:new Element("small"),notice:new Element("div")};
 const document={getElementById:k=>dom[k],createElement:t=>new Element(t),querySelector:t=>dom.app.querySelector(t)};
 const fetch=async (path,opts)=>{
   assert.equal(path,"/api");
   const args=JSON.parse(opts.body);calls.push(args);
   const values={
     session:{enrolled:true,owner,principal:"principal",rooms:rooms.map(({id,title})=>({id,title,state:owner?"owner":"active",...(!owner?{member:"member-a",scope:"read",exp}:{})}))},
     room_status:{rooms,subscriptions:[{id:"sub",mode:"mentions",room:appId,exp}]},
     messages:{untrusted:[],scope:owner?"post":"read"},
     authorize:{ok:true}
   };
   assert.ok(Object.hasOwn(values,args.op),args.op);
   return {ok:true,json:async()=>values[args.op]};
 };
 runInNewContext(client,{document,location:{hash:"",origin:"https://room.synthetic.chatgpt.site"},crypto,
   Option:class {constructor(text,value){this.value=value;}},fetch,setTimeout:()=>0,clearTimeout(){},
   navigator:{clipboard:{writeText:async text=>clipboard.push(text)}}});
 await new Promise(resolve=>setImmediate(resolve));
 const texts=()=>dom.app.tree.map(x=>x.textContent).join(" ");
 const find=label=>dom.app.tree.find(x=>x.tag==="button"&&x.textContent===label);
 const click=async label=>{assert.ok(find(label),label+" in "+texts());await find(label).onclick();};
 return {calls,texts,find,click,clipboard,exp};
}

test("owner checks alert status, reviews grants and copies only a neutral private handoff",async()=>{
 const {calls,texts,click,clipboard,exp}=await open();
 assert.match(texts(),/Shared with eligible room members/);
 await click("Alerts");assert.match(texts(),/Registered/);
 await click("Copy private check request");
 await click("Requests · 1");assert.match(texts(),/1 waiting/);
 await click("Review in People");assert.match(texts(),/Keep current expiry|Access ends/);
 await click("Update grant");
 const action=calls.find(x=>x.op==="authorize");
 assert.equal(action.keepExpiry,exp);assert.equal(action.days,undefined);
 assert.equal(action.scope,"read");
 await click("Private Dot messages");assert.match(texts(),/5 MiB/);
 await click("Copy setup request");
 assert.equal(clipboard.length,2);
 assert.doesNotMatch(clipboard.join(" "),/First|Second|room-a|opaque-user|member-|pending-user|https:/);
 assert.equal(calls.filter(x=>!["session","room_status","messages","authorize"].includes(x.op)).length,0);
});
test("expired composer cannot send another room's text and members never receive owner controls",async()=>{
 const {find,click,calls}=await open();
 const old=find("Send");
 await click("Second");
 await old.onclick();
 assert.ok(!calls.some(x=>x.op==="post_message"));
 const other=await open(false);
 assert.match(other.texts(),/Read-only access/);
 assert.doesNotMatch(other.texts(),/Private Dot messages|Requests ·|People|Alerts|Installation|pending-user|opaque-user/);
 assert.ok(!other.calls.some(x=>x.op==="room_status"));
});
