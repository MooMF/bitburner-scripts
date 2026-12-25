import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const code=readFileSync(new URL("../bitburnerFiles/help.js",import.meta.url),"utf8");
const {main}=await import("data:text/javascript;base64,"+Buffer.from(code).toString("base64"));
const state="/data/tutorial/progress.json";
const make=()=>{
    const files=new Map(), logs=[], toasts=[], network={home:["a","b"],a:["home","b"],b:["a","home"]};
    const c={rooted:new Set(["home"]),skill:1,ram:8,contracts:[],owned:[],money:0,factions:[],tix:false,four:false};
    const ns={
      args:[],pid:9,disableLog:()=>{},getHostname:()=> "home",getPlayer:()=>({skills:{hacking:c.skill},money:c.money,factions:c.factions}),
      getHackingLevel:()=>c.skill,scan:h=>network[h],hasRootAccess:h=>c.rooted.has(h),getServerMaxMoney:h=>h==="home"?0:100,
      getServerRequiredHackingLevel:h=>h==="a"?1:50,getServerMaxRam:()=>c.ram,ls:h=>h==="a"?c.contracts:[],
      cloud:{getServerNames:()=>c.owned,getServerCost:()=>100},stock:{hasWseAccount:()=>c.tix,hasTixApiAccess:()=>c.tix,has4SDataTixApi:()=>c.four},
      fileExists:p=>files.has(p),read:p=>files.get(p)??"",write:(p,d)=>files.set(p,d),
      tprint:v=>logs.push(v),toast:v=>toasts.push(v),ps:()=>[],
      flags:defaults=>{const o=Object.fromEntries(defaults);o._=[];for(let i=0;i<ns.args.length;i++){let a=ns.args[i];if(!a.startsWith("--")){o._.push(a);continue}a=a.slice(2);if(typeof o[a]==="boolean")o[a]=true;else o[a]=ns.args[++i]}return o},
      sleep:async()=>{throw Error("test stop")}
    };
    const run=async(...args)=>{logs.length=0;ns.args=args;await main(ns);return logs.join("\n")};
    return {ns,c,files,logs,toasts,run};
};
const m=make();
let json=JSON.parse(await m.run("--json"));assert.deepEqual(json.lessons.map(l=>l.id),["hello","access"]);assert.equal(json.next,"hello");assert.ok(!m.files.has(state));
assert.match(await m.run("--lesson","market"),/not available/);
assert.match(await m.run("--all"),/Advanced progression reference/);
assert.match(await m.run("--done","market"),/not currently available/);
assert.match(await m.run("--done","hello"),/marked complete/);
assert.equal(JSON.parse(await m.run("--json")).next,"access");
m.c.rooted.add("a");json=JSON.parse(await m.run("--json"));assert.ok(json.lessons.some(l=>l.id==="worker"));assert.ok(!json.lessons.some(l=>l.id==="framework"));
let sleeps=0;m.ns.sleep=async()=>{sleeps++;if(sleeps===1){m.c.rooted.add("b");m.c.ram=32;m.c.contracts=["a.cct"];m.files.set("startup.js","");m.files.set("check-infection.js","");const s=JSON.parse(m.files.get(state));s.completed.push("access");m.files.set(state,JSON.stringify(s));}else throw Error("test stop")};
await m.run("--watch");
assert.equal(m.toasts.length,1);assert.ok(m.logs.some(l=>l.includes("Deploy a coordinated system")));assert.ok(m.logs.some(l=>l.includes("Solve discovered programming exercises")));
assert.ok(!m.logs.some(l=>l.includes("Read the market API")));
assert.ok(JSON.parse(m.files.get(state)).completed.includes("access"));
m.ns.sleep=async()=>{throw Error("test stop")};await m.run("--watch");assert.equal(m.toasts.length,1);
m.c.tix=true;m.c.four=true;await m.run("--watch");assert.equal(m.toasts.length,2);
m.c.tix=false;m.c.four=false;assert.ok(!JSON.parse(await m.run("--json")).lessons.some(l=>l.id==="market"));
m.files.set(state,"{broken");assert.match(await m.run(),/progress file is invalid/);assert.equal(m.files.get(state),"{broken");
console.log("PASS: beginner spoiler filtering, explicit catalogue, self-assessment, milestone baseline/new/reconnect/no repeats, shared progress, lost capability, corrupt state.");
