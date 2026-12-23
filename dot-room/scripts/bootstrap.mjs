import {existsSync} from "node:fs";
const bundled=new URL("./core.mjs",import.meta.url);
const {bootstrap}=await import(existsSync(bundled)?bundled:new URL("../../dot-messaging/scripts/bootstrap.mjs",import.meta.url));
await bootstrap(existsSync(bundled)?null:new URL("../assets/site/",import.meta.url),"room");
