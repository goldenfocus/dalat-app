// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ cleanup: undefined as (()=>void)|undefined, getUser: vi.fn(), unsubscribe: vi.fn() }));
vi.mock('react',()=>({useEffect:(effect:()=>()=>void)=>{state.cleanup=effect();}}));
vi.mock('next/navigation',()=>({usePathname:()=>'/meet'}));
vi.mock('@/lib/supabase/client',()=>({createClient:()=>({auth:{getUser:state.getUser,onAuthStateChange:()=>({data:{subscription:{unsubscribe:state.unsubscribe}}})}})}));
import { AccountBridge } from './AccountBridge';
let doc: EventTarget & { cookie?: string; referrer?: string };
let win: EventTarget;
let known: Map<string,string>;
const fromPeer=()=>{doc.referrer='https://ezviet.org/learn';};
let loc: {pathname:string;search:string;hash:string;replace:ReturnType<typeof vi.fn>};
let finish: (value:unknown)=>void;
const flush=()=>new Promise(resolve=>setImmediate(resolve));
beforeEach(()=>{
  const saved=new Map<string,string>();doc=new EventTarget();win=new EventTarget();
  loc={pathname:'/meet',search:'',hash:'',replace:vi.fn()};
  Object.defineProperty(doc,'cookie',{value:'',writable:true});
  Object.defineProperty(doc,'referrer',{value:'',writable:true});
  known=new Map<string,string>();
  vi.stubGlobal('localStorage',{getItem:(k:string)=>known.get(k)??null,setItem:(k:string,v:string)=>known.set(k,v)});
  vi.stubGlobal('document',doc);vi.stubGlobal('window',win);vi.stubGlobal('location',loc);
  vi.stubGlobal('sessionStorage',{getItem:(k:string)=>saved.get(k),setItem:(k:string,v:string)=>saved.set(k,v)});
  state.getUser.mockResolvedValue({data:{user:null}});
  vi.stubGlobal('fetch',vi.fn(()=>new Promise(resolve=>{finish=resolve;})));
});
afterEach(()=>{state.cleanup?.();state.cleanup=undefined;vi.unstubAllGlobals();vi.clearAllMocks();});
it('leaves a guest on the page they opened when nothing suggests a peer session',async()=>{
  doc.referrer='https://www.google.com/';
  AccountBridge();await flush();
  expect(state.getUser).not.toHaveBeenCalled();
  expect(fetch).not.toHaveBeenCalled();
  expect(loc.replace).not.toHaveBeenCalled();
});
it('discovers an existing peer session for a visitor arriving from the peer app',async()=>{
  fromPeer();
  AccountBridge();await flush();finish({ok:true,json:async()=>({enabled:true})});await flush();
  expect(state.getUser).not.toHaveBeenCalled();
  expect(loc.replace).toHaveBeenCalledWith('/auth/deovia/start?next=%2Fmeet');
});
it('discovers an existing peer session in a browser that connected before',async()=>{
  known.set('deovia-known','1');
  AccountBridge();await flush();finish({ok:true,json:async()=>({enabled:true})});await flush();
  expect(loc.replace).toHaveBeenCalledWith('/auth/deovia/start?next=%2Fmeet');
});
it('respects an explicit sign-out even when a peer session is likely',async()=>{
  fromPeer();doc.cookie='deovia_signed_out=1';
  AccountBridge();await flush();
  expect(fetch).not.toHaveBeenCalled();
  expect(loc.replace).not.toHaveBeenCalled();
});
it('syncs a signed-in member and remembers the connection',async()=>{
  doc.cookie='sb-project-auth-token=session';
  state.getUser.mockResolvedValue({data:{user:{id:'member'}}});
  AccountBridge();
  // The client arrives through a dynamic import, which takes a few turns.
  await vi.waitFor(()=>expect(fetch).toHaveBeenCalledWith('/api/deovia/sync',{method:'POST'}));
  finish({ok:true,json:async()=>({connected:true})});
  await vi.waitFor(()=>expect(known.get('deovia-known')).toBe('1'));
  expect(loc.replace).not.toHaveBeenCalled();
});
it('never hijacks navigation after a pointer interaction',async()=>{
  fromPeer();
  AccountBridge();await flush();doc.dispatchEvent(new Event('pointerdown'));
  finish({ok:true,json:async()=>({enabled:true})});await flush();expect(loc.replace).not.toHaveBeenCalled();
});
it('never redirects an unloading document',async()=>{
  fromPeer();
  AccountBridge();await flush();win.dispatchEvent(new Event('beforeunload'));
  finish({ok:true,json:async()=>({enabled:true})});await flush();expect(loc.replace).not.toHaveBeenCalled();
});
it('rechecks the current path after the asynchronous status body',async()=>{
  fromPeer();
  AccountBridge();await flush();let parsed:(v:unknown)=>void=()=>{};
  finish({ok:true,json:()=>new Promise(resolve=>{parsed=resolve;})});await flush();
  loc.pathname='/login';parsed({enabled:true});await flush();expect(loc.replace).not.toHaveBeenCalled();
});

it.each(['/events/yoga-lily', '/vi/events/yoga-lily/arrive', '/fr/events/yoga-lily/prepare'])(
  'keeps a signed-out event guest on %s while leaving explicit peer sign-in available', async path => {
    // Even with a likely peer session: the event page itself opts out.
    fromPeer();
    loc.pathname=path;
    AccountBridge(); await flush();
    expect(fetch).not.toHaveBeenCalled();
    expect(loc.replace).not.toHaveBeenCalled();
  },
);

it('still synchronizes signed-in guest accounts on public event pages', async () => {
  loc.pathname='/events/yoga-lily';
  // A signed-in account always holds the session cookie; the client loads on demand.
  doc.cookie='sb-project-auth-token=session';
  state.getUser.mockResolvedValue({ data: { user: { id: 'fixture' } } });
  AccountBridge();
  await vi.waitFor(()=>expect(fetch).toHaveBeenCalledWith('/api/deovia/sync', { method: 'POST' }));
  expect(loc.replace).not.toHaveBeenCalled();
});

it.each([
  '/practice/rehearsal', '/vi/practice/rehearsal',
  '/events/language-exchange-social-house-z8oc-20261118/host',
  '/fr/events/language-exchange-social-house-z8oc-20261118/play',
  '/events/language-exchange-social-house-z8oc-20261118/arrive',
  '/events/language-exchange-social-house-z8oc-20261118',
])('keeps fresh event visits on DaLat: %s', async path => {
  fromPeer();
  loc.pathname=path;
  AccountBridge();await flush();
  expect(state.getUser).not.toHaveBeenCalled();
  expect(fetch).not.toHaveBeenCalled();
  expect(loc.replace).not.toHaveBeenCalled();
});
