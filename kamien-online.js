'use strict';
// Kamień i Cegła – gra online dla dwóch osób przez Firebase Realtime Database.
//
// Gra toczy się w czasie rzeczywistym, więc całą fizykę liczy gospodarz (Zamek Zachodni),
// a gość (Zamek Wschodni) tylko rysuje to, co dostaje, i wysyła swoje sterowanie.
// Pokój to siege/<kod> w bazie:
//   cfg:  { d: JSON ustawień bitwy, g: numer bitwy }        – gospodarz, przy starcie bitwy
//   pres: { h: gospodarz online, g: gość online }            – onDisconnect usuwa wpis
//   k:    { d: pełny obraz pola bitwy, n: numer }            – gospodarz, co ~3 s
//   s:    { d: zmiany od ostatniego pełnego obrazu + reszta stanu } – gospodarz, ~8×/s
//   in:   { d: sterowanie gościa (kąt, siła, strzały, obsługa) }  – gość, przy zmianie
//   t:    czas ostatniego zapisu (do sprzątania starych pokojów)
(function () {
  const FB_URL = 'vendor/firebase-db.min.js';
  const CFG = window.MLYNEK_FIREBASE || {};
  const ROOM_RE = /^[a-z0-9]{6,12}$/;
  let fbLib = null, fbDb = null;

  const configured = () => !!(CFG.databaseURL && /^https?:\/\//.test(CFG.databaseURL));
  function load() {
    if (window.MlynekFirebase) return Promise.resolve();
    if (fbLib) return fbLib;
    fbLib = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = FB_URL; s.onload = res;
      s.onerror = () => { fbLib = null; rej(new Error('Nie udało się wczytać biblioteki Firebase')); };
      document.head.appendChild(s);
    });
    return fbLib;
  }
  function db() {
    if (fbDb) return fbDb;
    const F = window.MlynekFirebase;
    const app = F.initializeApp({ databaseURL: CFG.databaseURL }, 'siege');
    fbDb = F.getDatabase(app);
    if (CFG.emulator) F.connectDatabaseEmulator(fbDb, CFG.emulator.host, CFG.emulator.port);
    return fbDb;
  }
  function randomCode(len) {
    const a = 'abcdefghjkmnpqrstuvwxyz23456789';
    let r = '';
    for (const x of crypto.getRandomValues(new Uint8Array(len || 6))) r += a[x % a.length];
    return r;
  }
  const cleanCode = s => (s || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  const link = room => location.origin + location.pathname + '?oblezenie=' + room;
  const parse = v => { try { return v && typeof v.d === 'string' ? JSON.parse(v.d) : null; } catch (e) { return null; } };

  // opts: room, host, onChange(net), onCfg(cfg, g), onKey(key), onSnap(snap), onInput(inp)
  function create(opts) {
    const host = !!opts.host, room = opts.room;
    const net = { room, host, up: false, everUp: false, opp: false, err: null, closed: false, left: false, cfg: null, g: 0 };
    const unsub = [];
    let F = null, ref = null, presRef = null, seenCfg = false, firstUp = true;

    const changed = () => { if (!net.left && opts.onChange) opts.onChange(net); };
    function fbErr(e) {
      const code = (e && (e.code || e.message)) || '';
      net.err = /permission/i.test(code) ? 'Serwer odrzucił połączenie (sprawdź reguły bazy Firebase).' : 'Błąd serwera: ' + code;
      changed();
    }

    net.start = async function () {
      changed();
      if (!configured()) { net.err = 'Gra online nie jest jeszcze skonfigurowana na tej stronie.'; return changed(); }
      if (!ROOM_RE.test(room)) { net.err = 'Nieprawidłowy kod pokoju.'; return changed(); }
      try { await load(); } catch (e) { net.err = e.message; return changed(); }
      if (net.left) return;
      F = window.MlynekFirebase;
      const d = db();
      ref = p => F.ref(d, 'siege/' + room + (p ? '/' + p : ''));
      presRef = ref('pres/' + (host ? 'h' : 'g'));

      unsub.push(F.onValue(F.ref(d, '.info/connected'), s => {
        if (net.left) return;
        net.up = s.val() === true;
        if (net.up) {
          net.everUp = true;
          F.onDisconnect(presRef).remove().catch(() => {});
          // nowa sesja gospodarza (np. po odświeżeniu): poprzednia bitwa przepada
          const fresh = host && firstUp ? { k: null, s: null } : {};
          firstUp = false;
          if (host) F.update(ref(''), { 'pres/h': true, t: F.serverTimestamp(), ...fresh }).catch(fbErr);
          else F.set(presRef, true).catch(fbErr);
        }
        changed();
      }));
      unsub.push(F.onValue(ref('pres/' + (host ? 'g' : 'h')), s => {
        if (net.left) return;
        net.opp = s.val() === true;
        changed();
      }, fbErr));

      if (host) {
        unsub.push(F.onValue(ref('in'), s => { if (!net.left && opts.onInput) { const v = parse(s.val()); if (v) opts.onInput(v); } }, fbErr));
      } else {
        unsub.push(F.onValue(ref('cfg'), s => {
          if (net.left) return;
          const v = s.val();
          if (!v) { if (seenCfg) { net.closed = true; changed(); } return; }
          seenCfg = true; net.closed = false;
          const c = parse(v);
          if (c && typeof v.g === 'number') { net.cfg = c; net.g = v.g; if (opts.onCfg) opts.onCfg(c, v.g); }
          changed();
        }, fbErr));
        // pokój bez gospodarza i bez ustawień = gospodarz go zamknął
        unsub.push(F.onValue(ref('pres/h'), s => { if (!net.left && s.val() !== true && seenCfg && !net.opp) changed(); }));
        unsub.push(F.onValue(ref('k'), s => { if (!net.left && opts.onKey) { const v = s.val(); const k = parse(v); if (k) { k.n = v.n; opts.onKey(k); } } }, fbErr));
        unsub.push(F.onValue(ref('s'), s => { if (!net.left && opts.onSnap) { const raw = s.val(); const v = parse(raw); if (v || raw === null) opts.onSnap(v); } }, fbErr));
      }
    };

    // Gospodarz: nowa bitwa (ustawienia, numer) – czyści stare obrazy pola bitwy.
    net.sendCfg = function (cfg, g) {
      if (!ref || net.left) return;
      net.cfg = cfg; net.g = g;
      F.update(ref(''), { cfg: { d: JSON.stringify(cfg), g }, k: null, s: null, in: null, t: F.serverTimestamp() }).catch(fbErr);
    };
    // Gospodarz wraca do ustawień – gość przestaje widzieć poprzednią bitwę.
    net.clearLive = function () {
      if (!ref || net.left) return;
      F.update(ref(''), { k: null, s: null, t: F.serverTimestamp() }).catch(fbErr);
    };
    net.sendKey = function (data, n) {
      if (!ref || net.left) return;
      F.update(ref(''), { k: { d: data, n }, t: F.serverTimestamp() }).catch(fbErr);
    };
    net.sendSnap = function (data) {
      if (!ref || net.left) return;
      F.set(ref('s'), { d: data }).catch(() => {});
    };
    net.sendInput = function (data) {
      if (!ref || net.left) return;
      F.set(ref('in'), { d: data }).catch(() => {});
    };

    // Wyjście z pokoju. Gospodarz usuwa cały pokój z bazy, gość tylko swoje wpisy.
    net.leave = function () {
      if (net.left) return;
      net.left = true;
      for (const u of unsub) { try { u(); } catch (e) {} }
      if (ref && F) {
        F.onDisconnect(presRef).cancel().catch(() => {});
        if (host) F.remove(ref('')).catch(() => {});
        else F.update(ref(''), { 'pres/g': null, in: null }).catch(() => {});
      }
    };

    net.status = function () {
      const side = host ? 'Bronisz Zamku Zachodniego.' : 'Bronisz Zamku Wschodniego.';
      if (net.err) return { kind: 'err', text: net.err };
      if (net.closed) return { kind: 'err', text: 'Gospodarz zamknął pokój.' };
      if (!net.up) return net.everUp ? { kind: 'err', text: 'Brak połączenia z internetem – ponawiam…' } : { kind: 'wait', text: 'Łączenie z serwerem…' };
      if (net.opp) return { kind: 'ok', text: 'Przeciwnik połączony. ' + side };
      return { kind: 'wait', text: (host ? 'Czekam na przeciwnika – wyślij mu link. ' : 'Gospodarz jest offline. ') + side };
    };
    return net;
  }

  window.SiegeOnline = { ROOM_RE, configured, randomCode, cleanCode, link, create };
})();
