/* =====================================================================
 * api.js — klien REST ke Google Apps Script (pola gas-scale-turbo2)
 * POST text/plain (tanpa preflight CORS), batch per tik, cache SWR 30 dtk,
 * dedupe, epoch tulis, prefetch, simpan sesi per pengguna, ulang otomatis
 * hanya untuk BACA & SERVER_BUSY.
 * ===================================================================== */
(function (g) {
  'use strict';
  var CFG = g.APP_CONFIG || {};
  var BACA = {};
  'auth.daftar auth.boot beranda.data santri.list santri.get nilai.kelas cetak.data verif.cek kelas.list pengguna.list kenaikan.data log.list kurikulum.get'
    .split(' ').forEach(function (a) { BACA[a] = 1; });

  function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
  ApiError.prototype = Object.create(Error.prototype);
  function hashData(d) { var s = JSON.stringify(d) || '', h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
  function siap() { return CFG.GAS_URL && /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(CFG.GAS_URL) || (CFG.GAS_URL && /^http:\/\/localhost/.test(CFG.GAS_URL)); }

  var API = {
    token: '', lastMs: 0, versiServer: '',
    siap: siap,
    panggil: function (action, payload, o) {
      o = o || {};
      if (!siap()) return Promise.reject(new ApiError('CONFIG', 'Konfigurasi belum lengkap: isi GAS_URL di js/config.js.'));
      var self = this, req = { action: action, token: this.token, payload: payload || {} };
      if (o.sesudah) req.payload._sesudah = o.sesudah;
      if (!o.diam) U.Muat.mulai();
      return this._kirim(req, o, 0).then(function (res) {
        if (!o.diam) U.Muat.selesai();
        if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
        if (res.ms != null) self.lastMs = res.ms;
        if (res.v) self.versiServer = res.v;
        if (!res.ok) {
          var er = res.error || {};
          if (er.code === 'AUTH_REQUIRED' && action !== 'auth.login') Sesi.berakhir(er.message);
          throw new ApiError(er.code, er.message, er.fields);
        }
        if (!BACA[action] && action !== 'batch') Data.setelahTulis(o.sesudah, res.sesudah);
        return o.lengkap ? res : res.data;
      }, function (err) {
        if (!o.diam) U.Muat.selesai();
        throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
      });
    },
    _kirim: function (req, o, coba) {
      var self = this, ctrl = g.AbortController ? new AbortController() : null;
      var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
      var bolehUlang = BACA[req.action] || req.action === 'batch';
      return fetch(CFG.GAS_URL, {
        method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Server membalas tidak valid. Periksa URL /exec dan akses "Siapa saja".'); } })
        .then(function (res) {
          if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return U.jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          return res;
        }, function (err) {
          clearTimeout(batas);
          if (bolehUlang && coba < 2) return U.jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : (err && /tidak valid/.test(err.message) ? err.message : 'Tidak dapat terhubung ke server. Periksa koneksi internet.'));
        });
    },
    hangatkan: function () {
      if (!siap()) return;
      try { var t = +sessionStorage.getItem('rm_warm') || 0; if (Date.now() - t < 240000) return; sessionStorage.setItem('rm_warm', Date.now());
        fetch(CFG.GAS_URL + '?w=app', { mode: 'no-cors' }).catch(function () { }); } catch (e) { }
    }
  };

  var Data = {
    c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
    kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
    ambil: function (a, p, o) {
      o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
      this.dipakai[k] = 1;
      if (e && !o.paksa && !e.tulis) {
        if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true);
        return Promise.resolve(e.d);
      }
      return this._jaringan(a, p, k, false, o.paksa);
    },
    ada: function (a, p) { var e = this.c[this.kunci(a, p)]; return !!(e && !e.tulis); },
    isi: function (a, p, d) { this.c[this.kunci(a, p)] = { d: d, t: Date.now(), h: hashData(d) }; this.simpanSesi(); },
    _jaringan: function (a, p, k, latar, segarServer) {
      var self = this, ep = this.epoch;
      if (this.inflight[k]) return this.inflight[k];
      var pp = segarServer ? Object.assign({ _fresh: true }, p) : p;
      var pr = this._antre(a, pp, latar).then(function (d) {
        delete self.inflight[k];
        if (ep !== self.epoch && latar) return d;
        var lama = self.c[k], h = hashData(d);
        self.c[k] = { d: d, t: Date.now(), h: h };
        self.simpanSesi();
        if (latar && lama && lama.h !== h && self.dipakai[k] && g.Router) Router.segarkanDiam();
        return d;
      }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
      this.inflight[k] = pr; return pr;
    },
    _antre: function (a, p, diam) {
      var self = this;
      return new Promise(function (ok, gagal) {
        if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
        self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
      });
    },
    _kirimAntre: function () {
      var q = this.antre; this.antre = null;
      while (q && q.length) {
        var paket = q.splice(0, 10);
        if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
        (function (paket) {
          API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) })
            .then(function (hasil) {
              paket.forEach(function (j, i) {
                var r = hasil[i] || {};
                if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); }
                if (r.ok) j.ok(r.data);
                else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); }
              });
            }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
        })(paket);
      }
    },
    setelahTulis: function (minta, hasil) {
      this.epoch++; var c = this.c, self = this;
      Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
      (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
      /* turbo2: setelah tulis, data menu utama peran ini diambil ulang di latar (1 batch) agar menu berikutnya tetap instan & segar */
      clearTimeout(this._tPf); this._tPf = setTimeout(function () { if (g.App && App.prefetchPeran) App.prefetchPeran(); }, 350);
    },
    hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; try { sessionStorage.removeItem('rm_swr_' + Sesi.uid()); } catch (e) { } },
    prefetch: function (daftar, segera) {
      var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]), e = self.c[k]; if ((!e || e.tulis) && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
      if (segera) f(); else if (g.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
    },
    simpanSesi: U.debounce(function () { try { var o = {}; Object.keys(Data.c).filter(function (k) { return k.indexOf('cetak.data') !== 0; }).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { o[k] = Data.c[k]; }); sessionStorage.setItem('rm_swr_' + Sesi.uid(), JSON.stringify(o)); } catch (e) { } }, 1200),
    pulihkanSesi: function () { try { var o = JSON.parse(sessionStorage.getItem('rm_swr_' + Sesi.uid()) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; }); } catch (e) { } }
  };

  var Sesi = {
    me: null, boot: null,
    uid: function () { return this.me ? this.me.id : 'anon'; },
    muat: function () {
      try { API.token = localStorage.getItem('rm_tok') || ''; this.me = JSON.parse(localStorage.getItem('rm_me') || 'null'); } catch (e) { }
      return !!(API.token && this.me);
    },
    simpan: function (token, me) { API.token = token; this.me = me; try { localStorage.setItem('rm_tok', token); localStorage.setItem('rm_me', JSON.stringify(me)); } catch (e) { } },
    simpanToken: function (t) { try { localStorage.setItem('rm_tok', t); } catch (e) { } },
    terapkanBoot: function (b) { this.boot = b; this.me = b.me; try { sessionStorage.setItem('rm_boot_' + b.me.id, JSON.stringify(b)); localStorage.setItem('rm_me', JSON.stringify(b.me)); } catch (e) { } },
    bootTersimpan: function () { try { return JSON.parse(sessionStorage.getItem('rm_boot_' + this.uid()) || 'null'); } catch (e) { return null; } },
    hapus: function () {
      Data.hapusSemua();
      try { sessionStorage.removeItem('rm_boot_' + this.uid()); localStorage.removeItem('rm_tok'); localStorage.removeItem('rm_me'); sessionStorage.removeItem('rm_pil'); } catch (e) { }
      API.token = ''; this.me = null; this.boot = null;
    },
    berakhir: function (pesan) {
      if (!this.me) return;
      this.hapus();
      U.toast(pesan || 'Sesi berakhir. Silakan masuk kembali.', 'warning');
      if (g.App) App.tampilLogin();
    }
  };

  g.ApiError = ApiError; g.API = API; g.Data = Data; g.Sesi = Sesi; g.hashData = hashData;
  g.Q = function (a, p, o) { return Data.ambil(a, p, o); };
  g.T = function (a, p, o) { return API.panggil(a, p, o); };
})(window);
