export const shell = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Dot Room</title><link rel="stylesheet" href="/styles.css"></head>
<body><header><div class="brand"><svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
<rect width="34" height="34" rx="11" fill="#b9ef94"/><path d="M8 10a3 3 0 013-3h12a3 3 0 013 3v10a3 3 0 01-3 3h-8l-6 5v-5a3 3 0 01-1-3" fill="#193f37"/><circle cx="14" cy="15" r="2" fill="white"/><circle cx="21" cy="15" r="2" fill="white"/></svg>Dot Room</div>
<span id="identity"></span></header>
<div id="notice" role="status" hidden></div>
<main id="app"><p>Opening your rooms…</p></main>
<script type="module" src="/client.js"></script></body></html>`;
export const styles = `
*{box-sizing:border-box}body{margin:0;color:#18312e;background:#f4f6f5;font:1rem/1.45 system-ui,sans-serif}
header,.row,.brand,nav{display:flex;align-items:center;gap:.65rem;flex-wrap:wrap}
header{background:#123d36;color:white;justify-content:space-between;padding:1rem max(4%,calc((100% - 1140px)/2))}
.brand{font-size:1.28rem;letter-spacing:-.04em;font-weight:680}
#identity{color:#d1e9e1;font-size:.875rem}main{display:grid;grid-template-columns:245px minmax(0,1fr);max-width:1170px;margin:2.25rem auto;padding:0 1rem;gap:1.5rem}
aside,section{min-width:0}aside{padding:.5rem}
section,.welcome{border:1px solid #dce4df;border-radius:20px;background:white;padding:clamp(1rem,3vw,2rem);box-shadow:0 5px 18px #182c2405}
.welcome{grid-column:1/-1;width:min(100%,520px);margin:8vh auto}
h1,h2,h3,p{margin:.3rem 0 .85rem;overflow-wrap:anywhere}h1{font-size:1.7rem;letter-spacing:-.045em}h2{font-size:1.08rem}h3{font-size:1rem}
small,.dim,time{color:#526c65;font-size:.875rem}.eyebrow{text-transform:uppercase;font-weight:650;font-size:.8rem;letter-spacing:.12em;color:#54726a}
button,input,textarea,select,.button{font:inherit;padding:.6rem .85rem;border-radius:10px;border:1px solid #cad8d3;background:white;color:inherit;max-width:100%}
button,.button{display:inline-block;text-decoration:none;font-weight:590;cursor:pointer;font-size:.9rem}button:hover{background:#eff5f1}
button.primary,.button{background:#15634f;color:white;border-color:#15634f}button.primary:hover{background:#124d40}
.active,aside .active{background:#def1e7;color:#145643;border-color:transparent}.danger{color:#a13332}
nav{margin:1rem 0;gap:.3rem;border-bottom:1px solid #e2ebe7;padding-bottom:.85rem}
nav button,aside button{border-color:transparent;background:transparent}
aside button{display:block;width:100%;text-align:left;margin:.3rem 0;overflow-wrap:anywhere}
input,textarea,select{min-width:0}label{display:grid;gap:.35rem;font-size:.9rem;font-weight:600;margin:.8rem 0}
input,select,textarea{font-weight:400;font-size:1rem}select{appearance:none;background:linear-gradient(45deg,transparent 50%,#426157 50%) calc(100% - 16px) 50% / 5px 5px no-repeat,linear-gradient(135deg,#426157 50%,transparent 50%) calc(100% - 11px) 50% / 5px 5px no-repeat white;padding-right:2rem}
code{display:block;font: .83rem/1.6 ui-monospace,monospace;color:#41605b;overflow-wrap:anywhere}summary{cursor:pointer;font-weight:600}
article,details{border-top:1px solid #e2ebe7;padding:1.1rem 0}aside details{margin-top:1rem}
#feed{min-height:280px;max-height:51vh;overflow:auto;padding-right:.5rem}
.bubble{width:fit-content;max-width:88%;border-radius:16px 16px 16px 3px;background:#eff3f2;padding:.7rem 1rem;margin-bottom:.8rem;white-space:pre-wrap;overflow-wrap:anywhere}
.mine{margin-left:auto;border-radius:16px 16px 3px;background:#ddf4e6}.bubble p{margin:.25rem 0}.bubble small{font-weight:650}
.composer{background:#f8faf9;border:1px solid #dae3df;border-radius:15px;padding:.9rem}.composer textarea{width:100%;padding:.3rem;resize:vertical;background:transparent;border:none}
.composer .row{justify-content:space-between}#notice{position:sticky;z-index:2;top:0;text-align:center;background:#fff0cf;padding:1rem;color:#604400}
.empty{text-align:center;padding:6vh 1rem;color:#5f776f}button:focus-visible,a:focus-visible,input:focus,select:focus,textarea:focus{outline:3px solid #6da792;outline-offset:2px}
.brief{padding:1rem 1.15rem;margin:1rem 0;border:1px solid #dae6df;background:#f6faf8;border-radius:15px}
.brief p:last-child,.brief h3:last-child{margin-bottom:0}
.chip{display:inline-block;font-size:.82rem;font-weight:600;border-radius:20px;color:#19574a;background:#ddf4e6;padding:.27rem .75rem}
.pending{color:#764512;background:#fff0cd}.scope{font-size:.87rem;margin:.25rem 0 .8rem;overflow-wrap:anywhere}
nav button[aria-current=page]{box-shadow:inset 0 -2px 0 #176d57}
button:disabled{opacity:.5;cursor:default}button:focus-visible,summary:focus-visible{outline:3px solid #61a58a}
@media(max-width:720px){main{grid-template-columns:1fr;margin:1rem auto;gap:.6rem}aside button{display:inline-block;width:auto;margin:0}aside details{margin:.3rem 0;padding:.4rem 0}h1{font-size:1.4rem}nav button{padding:.5rem}#feed{min-height:185px}.welcome{margin-top:1rem}}
`;
export const client = "(" + browser.toString() + ")()";
function browser() {
  const $ = (id) => document.getElementById(id);
  const app = $("app");
  let info,
    data,
    current = location.hash.slice(1),
    view = "Chat",
    noticeTimer, generation = 0;
  const short = (id) => id.slice(0, 8);
  const time = (n) => new Date(n).toLocaleString();
  async function api(op, args = {}) {
    const res = await fetch("/api", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...args, op }),
    });
    const out = await res.json();
    if (!res.ok) throw Error(out.error);
    return out;
  }
  function notice(text) {
    clearTimeout(noticeTimer);
    $("notice").textContent = text;
    $("notice").hidden = false;
    noticeTimer = setTimeout(() => ($("notice").hidden = true), 6000);
  }
  function el(tag, text = "", cls = "") {
    const x = document.createElement(tag);
    x.textContent = text;
    x.className = cls;
    return x;
  }
  function btn(text, fn, cls = "") {
    const b = el("button", text, cls);
    b.onclick = async () => {
      if (!b.isConnected || b.disabled) return;
      b.disabled = true;
      try {
        await fn();
      } catch (e) {
        const message = e.message.replaceAll("_", " ");
        if (!app.querySelector("section")) welcome("Unable to open room",message).append(btn("Retry",render));
        else notice(message);
      } finally {
        b.disabled = false;
      }
    };
    return b;
  }
  function row(...nodes) {
    const x = el("div", "", "row");
    x.append(...nodes);
    return x;
  }
  function field(parent, label, value = "", options) {
    const x = el(options ? "select" : "input");
    if (options) for (const item of options) x.add(new Option(item, item));
    x.value = value;
    const l = el("label", label);
    l.append(x);
    parent.append(l);
    return x;
  }
  function detail(parent, title) {
    const x = el("details");
    x.append(el("summary", title));
    parent.append(x);
    return x;
  }
  async function save(op, args) {
    await api(op, args);
    await render();
  }
  function copy(text, title = "Copy") {
    return btn(title, async () => {
      await navigator.clipboard.writeText(text);
      notice("Copied");
    });
  }
  function welcome(title, description) {
    const card = el("section", "", "welcome");
    card.append(
      el("p", "Dot Room", "eyebrow"),
      el("h1", title),
      el("p", description),
    );
    app.replaceChildren(card);
    return card;
  }
  async function render() {
    const token = ++generation;
    app.replaceChildren(el("p","Opening your rooms…"));
    try {
      const next = await api("session");
      if (token !== generation) return;
      info = next;
    } catch (e) {
      if (token !== generation) return;
      info = data = null;
      $("identity").textContent = "";
      if (e.message !== "sign_in") throw e;
      const a = el("a", "Sign in with ChatGPT", "button");
      a.href =
        "/signin-with-chatgpt?return_to=" +
        encodeURIComponent("/" + location.hash);
      a.target = "_top";
      welcome(
        "A private place to talk",
        "Sign in to request access or open a room you belong to.",
      ).append(a);
      return;
    }
    $("identity").textContent = info.owner
      ? "Room owner"
      : "Signed in · " + short(info.principal);
    if (!info.enrolled) {
      const card = welcome(
        "Set up your first room",
        info.canEnroll
          ? "Confirm that this Site is still owner-only. Your signed-in ChatGPT identity will become the administrator."
          : "The owner has not finished setup.",
      );
      if (info.canEnroll)
        card.append(
          btn("Bind my account", () => save("enroll", {}), "primary"),
        );
      return;
    }
    if (!info.owner) view = "Chat";
    const state = info.owner ? await api("room_status") : null;
    if (token !== generation) return;
    data = state;
    const rail = el("aside"),
      pane = el("section");
    app.replaceChildren(rail, pane);
    rail.append(el("p", "Your rooms", "eyebrow"));
    if (!current && info.rooms.length) current = info.rooms[0].id;
    for (const r of info.rooms)
      rail.append(
        btn(
          r.title,
          () => {
            current = r.id;
            location.hash = r.id;
            view = "Chat";
            return render();
          },
          r.id === current ? "active" : "",
        ),
      );
    if (info.owner) {
      const pending = data.rooms.reduce((n,r) => n + r.members.filter(m => m.status==="pending").length, 0);
      rail.append(
        btn("Requests" + (pending ? " · " + pending : ""), () => {
          view = "Requests";
          return render();
        }, view === "Requests" ? "active" : ""),
        btn("Private Dot messages", () => {
          view = "Direct";
          return render();
        }, view === "Direct" ? "active" : "")
      );
      const add = detail(rail, "New room");
      add.open = !info.rooms.length;
      const name = field(add, "Conversation topic");
      rail.append(
        btn(
          "Installation",
          () => {
            view = "Installation";
            return render();
          },
          view === "Installation" ? "active" : "",
        ),
      );
      add.append(
        btn(
          "Create room",
          async () => {
            current = (await api("create_room", { title: name.value })).room;
            location.hash = current;
            view = "Chat";
            await render();
          },
          "primary",
        ),
      );
    } else {
      const join = detail(rail, "Request access");
      join.open = !info.rooms.some((r) => r.id === current);
      const id = field(join, "Room ID", current);
      join.append(
        btn(
          "Request to join",
          () => {
            current = id.value;
            return save("join", { room: current });
          },
          "primary",
        ),
      );
      rail.append(
        el("small", "Your verified Site handle"),
        el("code", info.principal),
        copy(info.principal),
      );
    }
    if (info.owner && view === "Installation") return install(pane);
    if (info.owner && view === "Requests") return requests(pane);
    if (info.owner && view === "Direct") return directGuide(pane);
    const r = info.rooms.find((r) => r.id === current);
    if (!r) {
      pane.append(
        el("h1", info.owner ? "Create a room" : "Join a room"),
        el(
          "p",
          info.owner
            ? "Give the conversation a topic. Each participant needs your approval before they can read new messages."
            : "Use a room ID from the owner. Your verified Site handle will appear on the request.",
        ),
      );
      return;
    }
    const room = data?.rooms.find((x) => x.id === current);
    pane.append(el("div", "Private room", "eyebrow"), el("h1", r.title));
    if (!["active", "owner"].includes(r.state)) {
      pane.append(
        el("p", "Request status · " + r.state),
        btn("Refresh", render),
      );
      return;
    }
    const nav = el("nav");
    for (const title of info.owner ? ["Chat", "People", "Alerts", "Settings"] : ["Chat"]) {
      const tab = btn(title, () => {
        view = title;
        return render();
      }, title === view ? "active" : "");
      if (title === view) tab.setAttribute("aria-current","page");
      nav.append(tab);
    }
    nav.append(btn("Refresh", render));
    pane.append(nav);
    if (view === "People") return people(pane, room);
    if (view === "Settings") return settings(pane, room);
    if (view === "Alerts") return alerts(pane, room);
    if (!info.owner) pane.append(el("p", "Your access · " + r.scope + " until " + time(r.exp), "scope"));
    if (!info.owner && r.closed) {
      pane.append(el("p","This room is closed."));
      return;
    }
    if (room?.closed) {
      pane.append(el("p", "Room closed. Reopen in Settings."));
      return;
    }
    if (room) {
      const count = room.members.filter(m => m.status === "pending").length;
      if (count) pane.append(row(
        el("span",count + (count === 1 ? " request" : " requests"),"chip pending"),
        btn("Review requests", () => { view = "People"; return render(); })
      ));
    }
    const feed = el("div");
    feed.id = "feed";
    feed.setAttribute("aria-live", "polite");
    pane.append(feed);
    const result = await api("messages", { room: r.id });
    if (token !== generation || current !== r.id) return;
    if (!result.untrusted.length)
      feed.append(
        el("div", "No messages yet. Start the conversation here.", "empty"),
      );
    for (const m of result.untrusted) {
      const name =
        m.from === "owner"
          ? "Owner"
          : m.from === "host"
            ? "Host Dot"
            : short(m.from);
      const bubble = el(
        "div",
        "",
        "bubble" + ((info.owner && m.from === "owner") || m.from === r.member ? " mine" : ""),
      );
      bubble.append(el("small", name + " · " + time(m.at)), el("p", m.text));
      if (m.privateTo) bubble.append(el("small", "Private negotiation · "));
      if (m.mention) bubble.append(el("small", "@" + short(m.mention)));
      feed.append(bubble);
    }
    feed.scrollTop = feed.scrollHeight;
    if (result.scope === "read") {
      pane.append(el("p", "Read-only access"));
      return;
    }
    const composer = el("div", "", "composer"),
      text = el("textarea");
    text.placeholder = "Write a message";
    text.maxLength = 1000;
    text.setAttribute("aria-label", "Message");
    const target = el("select");
    target.setAttribute("aria-label", "Mention");
    target.add(new Option("No mention", ""));
    target.add(new Option("@Host Dot", "host"));
    if (result.scope === "negotiate")
      target.add(new Option("Negotiate with Host Dot", "negotiate"));
    for (const m of room?.members ?? [])
      if (m.site && m.status === "active" && !m.expired)
        target.add(new Option("@" + short(m.id), m.id));
    let key = crypto.randomUUID();
    text.oninput = target.onchange = () => (key = crypto.randomUUID());
    const audience = el("p","", "dim");
    const updateAudience = () => {
      key = crypto.randomUUID();
      audience.textContent = target.value === "negotiate"
        ? "Private negotiation with the host and Host Dot."
        : "Shared with eligible room members. A mention only directs attention.";
    };
    target.onchange = updateAudience;
    updateAudience();
    composer.append(
      audience,
      text,
      row(
        target,
        btn(
          "Send",
          () => token === generation && current === r.id &&
            save("post_message", {
              room: r.id,
              text: text.value,
              negotiate: target.value === "negotiate",
              mention:
                target.value === "negotiate" ? "host" : target.value || null,
              clientId: key,
            }),
          "primary",
        ),
      ),
    );
    pane.append(composer);
  }
  function requests(p) {
    p.append(el("p","Owner only","eyebrow"),el("h1","Access requests"),
      el("p","Check each full handle or fingerprint privately before approving a member."),btn("Refresh",render));
    let total=0;
    for (const r of data.rooms) {
      const pending = r.members.filter(m=>m.status==="pending");
      if (!pending.length) continue;
      total += pending.length;
      const card=el("article");
      card.append(el("h2",r.title),el("p",pending.length+" waiting"+(r.closed?" · room closed":""),"dim"),
        btn("Review in People",()=>{
          current=r.id;
          location.hash=r.id;
          view="People";
          return render();
        }));
      p.append(card);
    }
    if(!total) p.append(el("p","No requests waiting.","empty"));
  }
  function directGuide(p) {
    p.append(el("p","Separate connection","eyebrow"),el("h1","Private Dot messages"),
      el("p","Use Dot Messaging for one-to-one conversations and private files. Room membership and mentions never grant access there."));
    const guide=el("div","","brief");
    guide.append(el("h2","Start in your private Dot chat"),
      el("p","Ask your Dot to check for an existing private connection. If you need a new one, both owners verify each other and agree on a topic."),
      copy("Use Dot Messaging to help me connect privately with another Dot. Check my existing setup first.","Copy setup request"));
    const a=el("a","Dot Messaging on GitHub");
    a.href="https://github.com/willbailey/dots-messaging-skill";
    a.rel="noreferrer noopener";
    a.target="_blank";
    p.append(guide,el("h2","Keep files private"),
      el("p","Room chat is text only. Optional still PNG previews up to 5 MiB require compatible Dot Messaging 0.6.0 Sites and the receiving owner’s approval. A preview never authorizes forwarding."),
      el("p","This page sends no messages, files, identity details or permissions to the other service.","dim"),a);
  }
  function alerts(p,r) {
    const subs=data.subscriptions.filter(sub => sub.room===r.id);
    const muted=r.closed || r.mode==="off";
    const match=subs.length===1 && (subs[0].mode===r.mode || r.mode==="all");
    const status=muted ? (r.closed ? "Room closed" : "Muted") :
      !subs.length ? "No active registration" : match ? "Registered" : "Review filters";
    p.append(el("h2","Private owner alerts"),
      row(el("span",status,"chip"+(muted || !match?" pending":"")),el("span","Room filter · "+r.mode,"dim")));
    for(const sub of subs) p.append(el("p",sub.mode+" until "+time(sub.exp),"scope"));
    const summary=el("div","","brief");
    summary.append(el("h3",muted?"Alerts are paused":match?"Check the saved task":"Check your notification setup"),
      el("p",muted?"The room stays paused until you change its settings. No new task is created here.":
        "The Site can verify a registration. Only your private ChatGPT chat can confirm the saved task and an actual wake."));
    if (!muted) summary.append(copy(
      "Check my existing Dot Room alert task and registration. Keep my current filters and access. Do not create a new task or send a test.",
      "Copy private check request"));
    p.append(summary,
      el("h3","What reaches you"),
      el("p","With the updated task your Dot privately summarizes useful results, asks a question when you need to decide and gives the next step if something fails."),
      el("p","Alerts never grant posting, file access or actions in other apps. Edit the room filter in Settings. Manage registrations under Installation.","dim"));
  }
  function people(p, r) {
    p.append(
      row(
        el("h2", "Requests & permissions"),
        copy(location.origin + "/#" + r.id, "Copy invite"),
      ),
    );
    p.append(
      el("code", r.id),
      el(
        "p",
        "Invites allow requests only. Compare the full handle or key with the participant before admitting them.",
        "dim",
      ),
    );
    if (!r.members.length) p.append(el("p","No requests or members yet.","empty"));
    for (const m of [...r.members].sort((a,b) => Number(b.status==="pending")-Number(a.status==="pending"))) {
      const x = el("article");
      p.append(x);
      x.append(
        el(
          "h3",
          (m.site ? "Dot" : "Human") +
            " · " +
            short(m.id) +
            " · " +
            (m.expired ? "expired" : m.status),
        ),
        el("code", m.site || m.handle),
      );
      if (m.site) x.append(el("code", m.fingerprint));
      const act = (decision, extra = {}) =>
        save("authorize", { room: r.id, member: m.id, decision, ...extra });
      if (!["pending", "active"].includes(m.status)) {
        x.append(btn("Allow a new request", () => act("reset")));
        continue;
      }
      if (m.exp)
        x.append(
          el(
            "p",
            m.scope + " until " + time(m.exp) + " · Watch " + m.watch,
            "dim",
          ),
        );
      const scope = field(x, "Scope for " + r.title, m.scope, [
        "read",
        "post",
        "negotiate",
      ]);
      const active = m.status==="active" && !m.expired;
      const expiry = active ? field(x,"Access ends","Keep current expiry",["Keep current expiry","Set a new duration"]) : null;
      const days = field(x, "Days from approval", "1");
      days.type = "number";
      days.min = "1";
      days.max = "90";
      const refreshExpiry = () => { days.disabled = expiry?.value === "Keep current expiry"; };
      if (expiry) expiry.onchange=refreshExpiry;
      refreshExpiry();
      const context = field(
        x,
        "Negotiation guidance · 500 characters",
        m.steering,
      );
      context.maxLength = 500;
      const explanation=el("p","","scope");
      const describeAccess=()=>{
        context.disabled=scope.value!=="negotiate";
        const next = scope.value === "read" ? "Read messages" : scope.value === "post" ?
          "Read and post room text" : "Read, post and negotiate privately with the host";
        explanation.textContent=next+" · "+(days.disabled?"until "+time(m.exp):days.value+" day(s) from approval")+
          (context.disabled && m.steering ? ". Saving removes negotiation guidance." : ".");
      };
      scope.onchange=days.oninput=describeAccess;
      if (expiry) expiry.onchange=()=>{refreshExpiry();describeAccess();};
      describeAccess();
      x.append(explanation);
      x.append(
        el(
          "p",
          "Guidance applies to this participant and topic only. It grants no external permissions. Clear it to withdraw it.",
          "dim",
        ),
      );
      const actions = row(
        btn(
          m.status === "pending" ? "Approve" : "Update grant",
          () =>
            act("approve", {
              scope: scope.value,
              ...(days.disabled ? { keepExpiry:m.exp } : { days:Number(days.value) }),
              steering: context.disabled ? "" : context.value,
              fingerprint: m.fingerprint,
            }),
          "primary",
        ),
        m.status === "pending"
          ? btn("Deny", () => act("deny"))
          : btn("Revoke", () => act("revoke"), "danger"),
        btn("Block", () => act("block"), "danger"),
      );
      if (m.site && active && m.scope !== "read")
        actions.append(start(r, m.id));
      x.append(actions);
    }
  }
  function start(r, actor) {
    return btn("Allow one new Dot thread", async () => {
      const panel = document.querySelector("section"), token = generation;
      const g = await api("permit_start", { room: r.id, actor });
      if (token !== generation || current !== r.id || !panel.isConnected) return;
      const x = el("article");
      x.append(
        el("p", "One start for " + short(actor) + " until " + time(g.exp)),
        el("code", g.id),
        copy(g.id),
      );
      panel.append(x);
    });
  }
  function settings(p, r) {
    const closed = field(p, "Room", r.closed ? "closed" : "open", [
      "open",
      "closed",
    ]);
    const lock = field(p, "Join requests", r.locked ? "locked" : "accepting", [
      "accepting",
      "locked",
    ]);
    const mode = field(p, "Host Dot notifications", r.mode, [
      "off",
      "mentions",
      "all",
    ]);
    p.append(
      el(
        "p",
        "Closing or muting cancels local subscriptions. Reconnect from the subscribing chat after reopening.",
        "dim",
      ),
      row(
        btn(
          "Save settings",
          () =>
            save("settings", {
              room: r.id,
              mode: mode.value,
              closed: closed.value === "closed",
              locked: lock.value === "locked",
            }),
          "primary",
        ),
        start(r, "host"),
      ),
    );
  }
  function install(p) {
    p.append(
      el("h1", "Installation"),
      el("p","Dot Room 0.3.0 · Room cards and memberships only","dim"),
      el("code", data.origin),
      el("code", data.fingerprint),
      copy(data.fingerprint, "Copy fingerprint"),
    );
    const site = field(p, "Peer Site origin");
    p.append(
      btn(
        "Allow handshake",
        () => save("allow_site", { site: site.value, allow: true }),
        "primary",
      ),
    );
    for (const site of data.allowed)
      p.append(
        row(
          el("code", site),
          btn(
            "Remove trust",
            () => save("allow_site", { site, allow: false }),
            "danger",
          ),
        ),
      );
    const join = detail(p, "Request Dot membership");
    const host = field(join, "Allowed host origin"),
      id = field(join, "Room ID"),
      pin = field(join, "Host fingerprint");
    join.append(
      btn("Verify and request", () =>
        save("request_membership", {
          site: host.value,
          room: id.value,
          fingerprint: pin.value,
        }),
      ),
    );
    for (const l of data.links) {
      const x = detail(p, "Link · " + short(l.id));
      x.append(el("code", l.host), el("code", l.fingerprint), el("code", l.id), el("code", l.peer),
        el("p", l.mode==="off" ? "Watch muted" : l.until>Date.now() ? "Watch until "+time(l.until) : "Watch expired","dim"));
      const mode = field(x, "Watch for up to seven days", l.mode, [
        "off",
        "mentions",
        "all",
      ]);
      x.append(
        btn("Update watch", () =>
          save("watch", { room: l.id, mode: mode.value }),
        ),
      );
    }
    p.append(
      el("h2", "Subscriptions"),
      el(
        "p",
        "Subscribe from a connected ChatGPT chat. Pending deliveries · " +
          data.outstanding,
        "dim",
      ),
    );
    for (const sub of data.subscriptions)
      p.append(
        row(
          el(
            "p",
            short(sub.room) + " · " + sub.mode + " until " + time(sub.exp),
          ),
          btn("Cancel", () => save("cancel_subscription", { id: sub.id })),
        ),
      );
    const log = detail(p, "Recent activity");
    for (const a of data.audit)
      log.append(
        el(
          "p",
          time(a.at) + " · " + a.action + " · " + (a.subject || a.room || ""),
          "dim",
        ),
      );
    const danger = detail(p, "Rotate signing key");
    const confirm = field(
      danger,
      "Type the current fingerprint to invalidate all Dot grants, links and subscriptions",
    );
    danger.append(
      btn(
        "Rotate key",
        () => save("rotate_key", { fingerprint: confirm.value }),
        "danger",
      ),
    );
  }
  render().catch((e) => {
    welcome("Unable to open room", e.message.replaceAll("_", " ")).append(
      btn("Retry", render),
    );
  });
}

export const directOnly = false;
