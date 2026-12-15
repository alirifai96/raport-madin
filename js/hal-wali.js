/* =====================================================================
 * hal-wali.js — halaman yang dipakai wali kelas & admin:
 * Beranda wali, Data Santri, Form Biodata, Input Nilai, Absensi &
 * Kepribadian (+ keputusan kenaikan semester genap), Leger & Ranking.
 * ===================================================================== */
(function () {
  'use strict';
  var $ = U.$, $$ = U.$$, esc = U.esc, ikon = U.ikon;
  var HST = window.HST = window.HST || {};

  function kosong(ik, judul, teks, tombol) {
    return '<div class="kartu kosong"><div class="bulatan">' + ikon(ik, 'b') + '</div><h4>' + judul + '</h4><p>' + teks + '</p>' + (tombol || '') + '</div>';
  }
  function cincin(persen) {
    var c = 2 * Math.PI * 15, off = c * (1 - Math.min(100, persen) / 100);
    return '<svg class="cincin" viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" fill="none" stroke="#E3ECE6" stroke-width="3.2"/><circle cx="18" cy="18" r="15" fill="none" stroke="' + (persen >= 100 ? '#1F5C3F' : '#E9B949') + '" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '" transform="rotate(-90 18 18)"/><text x="18" y="21.5" text-anchor="middle" font-size="8.5" font-weight="700" fill="#1F5C3F">' + persen + '%</text></svg>';
  }
  function stat(label, nilai, kanan) { return '<div class="stat"><div><small>' + label + '</small><b class="ttb">' + nilai + '</b></div>' + kanan + '</div>'; }
  function bulat(ik) { return '<div class="bulatan">' + ikon(ik) + '</div>'; }
  function lencanaKunci(t) { return t ? '<span class="lencana l-kunci">' + ikon('kunci') + 'Dikunci</span>' : '<span class="lencana l-terbuka">Terbuka</span>'; }
  window.UI = { kosong: kosong, cincin: cincin, stat: stat, bulat: bulat, lencanaKunci: lencanaKunci };

  function namaSmt(s) { return 'Semester ' + s + ' (' + (s === '2' ? 'Genap' : 'Ganjil') + ')'; }
  function subjudulKelas(d) { return esc(d.kelas.nama) + ' · ' + namaSmt(d.smt) + ' · ' + esc(d.kelas.ta); }

  /* =================================================================== BERANDA */
  Router.daftar('beranda', {
    judul: 'Beranda', kerangka: 'stat',
    muat: function () { return [['beranda.data', {}]]; },
    render: function (ctx) {
      return Q('beranda.data', {}).then(function (d) {
        if (ctx.basi()) return;
        if (Sesi.me.peran === 'ADMIN') return Halaman.berandaAdmin.gambar(ctx, d);
        var me = Sesi.me, ks = d.kelas;
        HST.beranda = HST.beranda || {};
        var k = ks.filter(function (x) { return x.id === HST.beranda.kelas; })[0] || ks[0];
        var html = '<div class="kepala-hal"><div><h1>Assalamu\'alaikum, ' + esc(me.nama) + '</h1><p>' + (k ? 'Wali Kelas ' + esc(ks.map(function (x) { return x.nama; }).join(', ')) + ' · ' + k.santri + ' santri aktif · TP ' + esc(d.ta) + ' ' + namaSmt(d.smt) : 'TP ' + esc(d.ta)) + '</p></div></div>';
        if (!k) { ctx.el.innerHTML = html + kosong('kelas', 'Belum ada kelas', 'Akun Anda belum ditugaskan sebagai wali kelas pada tahun pelajaran ' + esc(d.ta) + '. Hubungi Admin.'); return; }
        if (ks.length > 1) html += '<div style="display:flex;gap:8px;flex-wrap:wrap">' + ks.map(function (x) { return '<button class="chip' + (x.id === k.id ? ' aktif' : '') + '" data-kelas="' + x.id + '">' + esc(x.nama) + '</button>'; }).join('') + '</div>';
        html += '<div class="kisi-stat">' + stat('Santri Aktif', k.santri, bulat('santri')) + stat('Nilai Terisi', k.persen + '%', cincin(k.persen)) +
          stat('Kepribadian Terisi', k.absensi + '/' + k.santri, bulat('absensi')) +
          '<div class="stat"><div><small>Status Nilai</small><div style="margin-top:8px">' + lencanaKunci(k.terkunci) + '</div></div>' + bulat(k.terkunci ? 'kunci' : 'buka') + '</div></div>';
        html += '<div class="kartu"><div class="kartu-kepala"><h3>Kelengkapan Nilai per Mapel</h3><span class="redup kecil">' + k.mapel + ' mata pelajaran</span></div><div class="kartu-isi">' +
          (k.perMapel.length ? '<div class="kisi-2" style="gap:14px 28px">' + k.perMapel.map(function (m) {
            var p = k.santri ? Math.round(m.terisi / k.santri * 100) : 0;
            return '<div><div style="display:flex;justify-content:space-between;margin-bottom:6px"><span style="font-weight:500">' + esc(m.nama) + '</span><span class="ttb kecil" style="font-weight:600;color:' + (p >= 100 ? 'var(--primer)' : 'var(--kuning)') + '">' + m.terisi + '/' + k.santri + ' (' + p + '%)</span></div><div class="bilah"><i class="' + (p < 100 ? 'kurang' : '') + '" style="width:' + p + '%"></i></div></div>';
          }).join('') + '</div>' : '<p class="redup" style="margin:0">Kurikulum tingkat ini belum diatur Admin.</p>') + '</div></div>';
        html += '<div class="kartu"><div class="kartu-kepala"><h3>Santri Belum Lengkap</h3><span class="redup kecil">' + k.belum.length + ' santri perlu tindak lanjut</span></div>' +
          (k.belum.length ? '<div class="tabel-wrap"><table class="tabel susun"><thead><tr><th>Nama Santri</th><th>Kekurangan</th><th>Status</th><th class="kanan">Aksi</th></tr></thead><tbody>' + k.belum.slice(0, 12).map(function (s) {
            return '<tr><td class="nama-kuat">' + esc(s.nama) + '</td><td class="redup">' + esc(s.kurang) + '</td><td><span class="lencana l-kurang">Belum lengkap</span></td><td class="kanan"><a class="btn btn-hantu btn-kecil" href="#/' + (/mapel/.test(s.kurang) ? 'nilai' : 'absensi') + '" data-ke-kelas="' + k.id + '">Lengkapi ' + ikon('panah', 'k') + '</a></td></tr>';
          }).join('') + '</tbody></table></div>' : '<div class="kartu-isi"><div class="info hijau">' + ikon('sukses') + '<span>Semua santri sudah lengkap. Alhamdulillah.</span></div></div>') + '</div>';
        html += '<div style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn btn-primer" href="#/nilai" data-ke-kelas="' + k.id + '">' + ikon('nilai') + 'Input Nilai</a><a class="btn" href="#/absensi" data-ke-kelas="' + k.id + '">' + ikon('absensi') + 'Absensi & Kepribadian</a><a class="btn" href="#/cetak" data-ke-kelas="' + k.id + '">' + ikon('cetak') + 'Cetak Raport Kelas</a></div>';
        ctx.el.innerHTML = html;
        ctx.on('click', '[data-kelas]', function (e, t) { HST.beranda.kelas = t.getAttribute('data-kelas'); Router.tampilkan({ diam: true }); });
        ctx.on('click', '[data-ke-kelas]', function (e, t) { Pil.ta = Sesi.boot.ta; Pil.smt = Sesi.boot.smt; Pil.kelas = t.getAttribute('data-ke-kelas'); Pil.simpan(); App.perbaruiPeriode(); });
      });
    }
  });

  /* =================================================================== DATA SANTRI */
  Router.daftar('santri', {
    judul: 'Data Santri', kerangka: 'tabel',
    muat: function () { var h = HST.santri || {}; return [['santri.list', { ta: Pil.ta, status: h.status || 'aktif' }]]; },
    render: function (ctx) {
      var h = HST.santri = HST.santri || { status: 'aktif', cari: '', kelas: Sesi.me.peran === 'ADMIN' ? '' : Pil.kelas, hal: 1 };
      return Q('santri.list', { ta: Pil.ta, status: h.status }).then(function (data) {
        if (ctx.basi()) return;
        var admin = Sesi.me.peran === 'ADMIN', ks = App.kelasTersedia();
        ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Data Santri</h1><p>Biodata diisi sekali dan dipakai terus setiap semester dan saat naik kelas.</p></div><div class="aksi">' +
          '<button class="btn" id="btnImpor">' + ikon('unggah') + 'Impor dari Excel</button><a class="btn btn-primer" href="#/santri-form">' + ikon('tambah') + 'Tambah Santri</a></div></div>' +
          '<div class="kartu"><div class="saring"><div class="cari">' + ikon('cari') + '<input class="input" id="cariSantri" placeholder="Cari nama / NIS" value="' + esc(h.cari) + '"></div>' +
          '<select class="input" id="saringKelas">' + (admin || ks.length > 1 ? '<option value="">Semua kelas</option>' : '') + ks.map(function (k) { return '<option value="' + k.id + '"' + (k.id === h.kelas ? ' selected' : '') + '>' + esc(k.nama) + '</option>'; }).join('') + '</select>' +
          '<select class="input" id="saringStatus"><option value="aktif">Status: Aktif</option><option value="nonaktif">Status: Nonaktif</option><option value="lulus">Status: Lulus</option><option value="semua">Semua status</option></select></div></div>' +
          '<div class="kartu" id="wadahTabel"></div>';
        $('#saringStatus', ctx.el).value = h.status;
        var gambar = function () {
          var q = h.cari.toLowerCase(), baris = data.filter(function (s) { return (!h.kelas || s.kelas === h.kelas) && (!q || s.nama.toLowerCase().indexOf(q) > -1 || s.nis.toLowerCase().indexOf(q) > -1); });
          var per = 25, total = baris.length, hal = Math.min(h.hal, Math.max(1, Math.ceil(total / per))), awal = (hal - 1) * per;
          var w = $('#wadahTabel', ctx.el);
          if (!total) { w.outerHTML = '<div id="wadahTabel">' + kosong('mapel', h.status === 'aktif' && !q ? 'Belum ada data santri' : 'Tidak ada yang cocok', h.status === 'aktif' && !q ? 'Tambahkan santri satu per satu atau impor langsung dari Excel.' : 'Ubah kata kunci atau saringan.', h.status === 'aktif' && !q ? '<a class="btn btn-primer" href="#/santri-form">' + ikon('tambah') + 'Tambah Santri</a>' : '') + '</div>'; return; }
          var html = '<div class="tabel-wrap"><table class="tabel susun ringkas"><thead><tr><th class="hp-x">No</th><th>NIS</th><th>Nama Santri</th><th>L/P</th><th>Kelas</th><th class="hp-x">Nama Ayah</th><th>Status</th><th class="kanan">Aksi</th></tr></thead><tbody>' +
            baris.slice(awal, awal + per).map(function (s, i) {
              var non = s.status === 'NONAKTIF', lls = s.status === 'LULUS';
              return '<tr class="' + (non ? 'redup-baris' : '') + '"><td class="ttb redup">' + (awal + i + 1) + '</td><td class="ttb">' + esc(s.nis) + '</td><td class="nama-kuat">' + esc(s.nama) + '</td><td>' + s.jk + '</td><td>' + esc(s.kelas_nama || '-') + '</td><td>' + esc(s.ayah || '-') + '</td>' +
                '<td>' + (non ? '<span class="lencana">Nonaktif · ' + esc(s.alasan ? s.alasan.charAt(0) + s.alasan.slice(1).toLowerCase() : '') + '</span>' : lls ? '<span class="lencana l-lulus">Lulus</span>' : '<span class="lencana l-aktif">Aktif</span>') + '</td>' +
                '<td><div class="aksi-baris">' + (non ? '<button class="btn btn-garis btn-kecil" data-aktifkan="' + esc(s.nis) + '">' + ikon('aktifkan', 'k') + 'Aktifkan Kembali</button>' :
                  '<a class="btn btn-ikon" title="Edit biodata" href="#/santri-form?nis=' + encodeURIComponent(s.nis) + '">' + ikon('nilai') + '</a><a class="btn btn-ikon" title="Cetak biodata" href="#/cetak?jenis=biodata&nis=' + encodeURIComponent(s.nis) + '&kelas=' + esc(s.kelas) + '">' + ikon('berkas') + '</a>' +
                  (lls ? '' : '<button class="btn btn-ikon bahaya" title="Nonaktifkan" data-nonaktif="' + esc(s.nis) + '">' + ikon('nonaktif') + '</button>')) + '</div></td></tr>';
            }).join('') + '</tbody></table></div>';
          var nHal = Math.ceil(total / per), tombol = '';
          if (nHal > 1) for (var p = 1; p <= nHal; p++) tombol += '<button data-hal="' + p + '" class="' + (p === hal ? 'aktif' : '') + '">' + p + '</button>';
          html += '<div class="kaki-tabel"><span>Menampilkan ' + (awal + 1) + '–' + Math.min(total, awal + per) + ' dari ' + total + ' santri</span><div class="halaman-no">' + tombol + '</div></div>';
          w.outerHTML = '<div class="kartu" id="wadahTabel">' + html + '</div>';
        };
        gambar();
        ctx.on('input', '#cariSantri', U.debounce(function (e, t) { h.cari = e.target.value; h.hal = 1; gambar(); }, 150));
        ctx.on('change', '#saringKelas', function (e, t) { h.kelas = t.value; h.hal = 1; gambar(); });
        ctx.on('change', '#saringStatus', function (e, t) { h.status = t.value; h.hal = 1; Router.tampilkan({ redup: true }); });
        ctx.on('click', '[data-hal]', function (e, t) { h.hal = Number(t.getAttribute('data-hal')); gambar(); });
        ctx.on('click', '#btnImpor', function () { modalImpor(); });
        ctx.on('click', '[data-nonaktif]', function (e, t) { var s = data.filter(function (x) { return x.nis === t.getAttribute('data-nonaktif'); })[0]; if (s) modalNonaktif(s); });
        ctx.on('click', '[data-aktifkan]', function (e, t) {
          U.sibuk(t, true);
          T('santri.status', { nis: t.getAttribute('data-aktifkan'), aktif: true }, { lengkap: true }).then(function (r) { U.toast(r.pesan); Router.muatUlang(); }).catch(function (er) { U.sibuk(t, false); U.toast(er.message, 'error'); });
        });
      });
    }
  });

  function modalNonaktif(s) {
    U.modal({ judul: 'Nonaktifkan Santri', ikon: 'peringatan', warna: 'kuning',
      isi: '<div class="isian"><label>Nama Santri</label><input readonly value="' + esc(s.nama) + '"></div>' +
        '<div class="isian"><label>Alasan</label><div class="pilihan"><label><input type="radio" name="alasan" value="PINDAH" checked> Pindah</label><label><input type="radio" name="alasan" value="KELUAR"> Keluar</label><label><input type="radio" name="alasan" value="LAINNYA"> Lainnya</label></div></div>' +
        '<div class="isian"><label>Tanggal Efektif</label><input type="date" id="tglNon" value="' + U.hariIni() + '"></div>' +
        '<div class="isian"><label>Keterangan</label><textarea id="ketNon" placeholder="Mis. Pindah ke Madin Al-Hidayah" maxlength="200"></textarea></div>' +
        '<div class="info">' + ikon('info') + '<span>Santri tidak akan masuk penilaian, leger, dan ranking. Data tidak dihapus dan bisa diaktifkan kembali.</span></div>',
      kaki: '<button class="btn" data-tutup>Batal</button><button class="btn btn-emas" id="yaNon">Nonaktifkan</button>',
      pasang: function (m) {
        $('#yaNon', m.el).onclick = function () {
          var btn = this; U.sibuk(btn, true);
          T('santri.status', { nis: s.nis, aktif: false, alasan: $('input[name=alasan]:checked', m.el).value, tanggal: $('#tglNon', m.el).value, ket: $('#ketNon', m.el).value }, { lengkap: true })
            .then(function (r) { m.tutup(); U.toast(r.pesan); Router.muatUlang(); }).catch(function (er) { U.sibuk(btn, false); U.toast(er.message, 'error'); });
        };
      } });
  }

  function modalImpor() {
    var ks = App.kelasTersedia(Sesi.boot.ta);
    if (!ks.length) { U.toast('Belum ada kelas di tahun pelajaran aktif.', 'warning'); return; }
    var tabel = null;
    U.modal({ judul: 'Impor Santri dari Excel', ikon: 'unggah', lebar: true,
      isi: '<div class="info">' + ikon('info') + '<span>Di Excel, blok tabel <b>beserta baris judul kolom</b> lalu salin (Ctrl+C) dan tempel di bawah. Minimal ada kolom <b>NIS</b> dan <b>Nama</b>. Kolom lain yang dikenali: Jenis Kelamin / L/P, Tempat Lahir, Tanggal Lahir, Alamat, Nama Ayah, Nama Ibu, Pekerjaan Ayah/Ibu, No HP, Sekolah Asal.</span></div>' +
        '<div class="kisi-2"><div class="isian"><label>Masukkan ke kelas</label><select id="impKelas">' + ks.map(function (k) { return '<option value="' + k.id + '"' + (k.id === Pil.kelas ? ' selected' : '') + '>' + esc(k.nama) + '</option>'; }).join('') + '</select></div>' +
        '<div class="isian"><label>&nbsp;</label><label style="font-weight:500;display:flex;gap:8px;align-items:center;height:40px"><input type="checkbox" id="impTimpa"> Timpa biodata santri yang NIS-nya sudah ada</label></div></div>' +
        '<div class="isian"><label>Tempel data dari Excel di sini</label><textarea id="impTeks" style="min-height:130px;font-family:ui-monospace,Consolas,monospace;font-size:12.5px;border-style:dashed;border-width:2px" placeholder="NIS&#9;Nama&#9;L/P&#9;Nama Ayah&#10;250016&#9;MUHAMMAD HADI WIJAYA&#9;L&#9;…"></textarea></div><div id="impPratinjau"></div>',
      kaki: '<button class="btn btn-hantu" id="impTemplat">' + ikon('salin', 'k') + 'Salin judul kolom</button><span style="flex:1"></span><button class="btn" data-tutup>Batal</button><button class="btn" id="impPindai">Periksa</button><button class="btn btn-primer" id="impYa" disabled>Impor</button>',
      pasang: function (m) {
        var pr = $('#impPratinjau', m.el), ya = $('#impYa', m.el);
        $('#impTemplat', m.el).onclick = function () { U.salin(['NIS', 'Nama', 'L/P', 'Tempat Lahir', 'Tanggal Lahir', 'Alamat', 'Nama Ayah', 'Nama Ibu', 'Pekerjaan Ayah', 'Pekerjaan Ibu', 'No HP', 'Sekolah Asal'].join('\t')); };
        $('#impTeks', m.el).addEventListener('input', function () { tabel = U.parseTabel(this.value); ya.disabled = true; ya.textContent = 'Impor'; pr.innerHTML = tabel.rows.length ? '<div class="redup kecil">' + tabel.rows.length + ' baris terbaca · kolom: ' + esc(tabel.header.join(', ')) + '. Klik <b>Periksa</b>.</div>' : ''; });
        var kirim = function (dry, btn) {
          if (!tabel || !tabel.rows.length) { U.toast('Tempel data dari Excel dulu.', 'warning'); return; }
          U.sibuk(btn, true);
          T('santri.impor', { kelas: $('#impKelas', m.el).value, tabel: tabel, dryRun: dry, timpa: $('#impTimpa', m.el).checked }).then(function (h) {
            U.sibuk(btn, false);
            var rep = '<div class="tabel-wrap kartu"><table class="tabel"><thead><tr><th>Ditambah</th><th>Diperbarui</th><th>Dilewati</th></tr></thead><tbody><tr><td class="ttb nama-kuat">' + h.tambah + '</td><td class="ttb">' + h.ubah + '</td><td class="ttb">' + h.lewati + '</td></tr></tbody></table></div>' +
              (h.peringatan.length ? '<div class="info kuning">' + ikon('peringatan') + '<span>' + h.peringatan.slice(0, 8).map(esc).join('<br>') + (h.peringatan.length > 8 ? '<br>… dan ' + (h.peringatan.length - 8) + ' lainnya' : '') + '</span></div>' : '');
            if (dry) { pr.innerHTML = '<div class="label">Hasil pemeriksaan (belum disimpan)</div>' + rep; ya.disabled = !(h.tambah + h.ubah); ya.textContent = 'Impor ' + (h.tambah + h.ubah) + ' Santri'; }
            else { m.tutup(); U.toast('Impor selesai: ' + h.tambah + ' ditambah, ' + h.ubah + ' diperbarui.'); Router.muatUlang(); }
          }).catch(function (er) { U.sibuk(btn, false); pr.innerHTML = '<div class="info merah">' + ikon('peringatan') + '<span>' + esc(er.message) + '</span></div>'; });
        };
        $('#impPindai', m.el).onclick = function () { kirim(true, this); };
        ya.onclick = function () { kirim(false, this); };
      } });
  }

  /* =================================================================== FORM BIODATA */
  var BIO = [
    ['Identitas Santri', [['nama', 'Nama Santri', 'text', 1, 'Nama lengkap santri'], ['nis', 'NIS', 'text', 1, 'Contoh: 250016'], ['jenis_kelamin', 'Jenis Kelamin', 'jk', 1], ['tempat_lahir', 'Tempat Lahir', 'text', 0, 'Kota / Kabupaten'],
      ['tanggal_lahir', 'Tanggal Lahir', 'date'], ['agama', 'Agama', 'text', 0, 'Islam'], ['anak_ke', 'Anak Ke-', 'number'], ['status_keluarga', 'Status dalam Keluarga', 'sk'], ['alamat_santri', 'Alamat Santri', 'area', 0, 'Alamat lengkap tempat tinggal santri']]],
    ['Penerimaan', [['diterima_kelas', 'Diterima di Kelas', 'text', 0, "Contoh: Ibtida' 1-A"], ['diterima_tanggal', 'Pada Tanggal', 'date'], ['kelas', 'Kelas Saat Ini', 'kelas', 1]]],
    ['Madrasah/Sekolah Asal', [['asal_nama', 'Nama Madrasah/Sekolah', 'text', 0, 'Nama madrasah / sekolah asal'], ['asal_alamat', 'Alamat', 'text', 0, 'Alamat madrasah / sekolah asal']]],
    ['Orang Tua', [['nama_ayah', 'Nama Ayah', 'text', 0, 'Nama lengkap ayah'], ['nama_ibu', 'Nama Ibu', 'text', 0, 'Nama lengkap ibu'], ['pekerjaan_ayah', 'Pekerjaan Ayah', 'text'], ['pekerjaan_ibu', 'Pekerjaan Ibu', 'text'],
      ['alamat_ortu', 'Alamat Orang Tua', 'area', 0, 'Alamat lengkap orang tua'], ['hp_ortu', 'No. Handphone', 'tel', 0, '08xxxxxxxxxx']]]
  ];
  Router.daftar('santri-form', {
    judul: 'Biodata Santri', kerangka: 'tabel',
    render: function (ctx) {
      var nis = ctx.q.nis, baru = !nis;
      var p = baru ? Promise.resolve({ agama: 'Islam', status_keluarga: 'Anak Kandung', kelas: Pil.ta === Sesi.boot.ta ? Pil.kelas : '' }) : Q('santri.get', { nis: nis }, { paksa: true });
      return p.then(function (s) {
        if (ctx.basi()) return;
        var ks = App.kelasTersedia(Sesi.boot.ta), kotor = false;
        var medan = function (f) {
          var id = 'f_' + f[0], v = s[f[0]] == null ? '' : s[f[0]], wajib = f[3] ? ' <span class="wajib">*</span>' : '', ph = f[4] ? ' placeholder="' + esc(f[4]) + '"' : '', inp;
          if (f[2] === 'jk') inp = '<div class="pilihan"><label><input type="radio" name="jenis_kelamin" value="Laki-laki"' + (v === 'Laki-laki' ? ' checked' : '') + '> Laki-laki</label><label><input type="radio" name="jenis_kelamin" value="Perempuan"' + (v === 'Perempuan' ? ' checked' : '') + '> Perempuan</label></div>';
          else if (f[2] === 'sk') inp = '<select id="' + id + '" name="' + f[0] + '">' + ['Anak Kandung', 'Anak Tiri', 'Anak Angkat'].map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select>';
          else if (f[2] === 'kelas') inp = '<select id="' + id + '" name="kelas"><option value="">— Pilih kelas —</option>' + ks.map(function (k) { return '<option value="' + k.id + '"' + (k.id === v ? ' selected' : '') + '>' + esc(k.nama) + '</option>'; }).join('') + '</select>';
          else if (f[2] === 'area') inp = '<textarea id="' + id + '" name="' + f[0] + '" rows="2"' + ph + '>' + esc(v) + '</textarea>';
          else inp = '<input id="' + id + '" name="' + f[0] + '" type="' + f[2] + '" value="' + esc(v) + '"' + ph + (f[0] === 'nis' && !baru ? ' readonly title="NIS tidak dapat diubah"' : '') + (f[2] === 'number' ? ' min="1" max="20"' : '') + '>';
          return '<div class="isian' + (f[2] === 'area' ? ' penuh' : '') + '" data-medan="' + f[0] + '"><label for="' + id + '">' + f[1] + wajib + '</label>' + inp + '</div>';
        };
        ctx.el.innerHTML = '<div><a class="btn btn-kecil" href="#/santri">' + ikon('kiri', 'k') + 'Kembali ke Data Santri</a></div>' +
          '<div class="kepala-hal"><div><h1>' + (baru ? 'Tambah Santri' : 'Biodata Santri') + '</h1><p>' + (baru ? 'Isi sesuai 12 butir "Keterangan Tentang Diri Santri".' : esc(s.nama) + ' · NIS ' + esc(s.nis)) + '</p></div><span class="lencana l-admin">Biodata diisi sekali, dipakai terus setiap semester dan saat naik kelas</span></div>' +
          '<form id="formBio" autocomplete="off" style="display:flex;flex-direction:column;gap:16px">' + BIO.map(function (b) {
            return '<div class="kartu"><div class="kartu-kepala"><h3>' + b[0] + '</h3></div><div class="kartu-isi kisi-2">' + b[1].map(medan).join('') + '</div></div>';
          }).join('') + '<p class="redup kecil" style="margin:0">Kolom kosong dicetak sebagai tanda (-). Tanda <span style="color:var(--merah)">*</span> wajib diisi.</p>' +
          '<div class="kartu kartu-isi" style="position:sticky;bottom:12px;display:flex;justify-content:space-between;gap:10px;box-shadow:var(--bayang-2)"><a class="btn" href="#/santri">Batal</a><button class="btn btn-primer" type="submit" id="simpanBio">' + ikon('simpan') + 'Simpan Biodata</button></div></form>';
        Router.penjaga = { kotor: function () { return kotor; } };
        ctx.on('input', 'input,select,textarea', function () { kotor = true; });
        ctx.on('change', 'input[type=radio]', function () { kotor = true; });
        ctx.on('submit', '#formBio', function (e) {
          e.preventDefault();
          var f = e.target, d = {};
          BIO.forEach(function (b) { b[1].forEach(function (x) { if (x[2] === 'jk') d.jenis_kelamin = (f.querySelector('input[name=jenis_kelamin]:checked') || {}).value || ''; else if (f.elements[x[0]]) d[x[0]] = f.elements[x[0]].value.trim(); }); });
          $$('.isian.salah', f).forEach(function (x) { x.classList.remove('salah'); var g = $('.galat', x); if (g) g.remove(); });
          var salah = function (medanId, pesan) { var w = $('[data-medan=' + medanId + ']', f); w.classList.add('salah'); w.insertAdjacentHTML('beforeend', '<span class="galat">' + esc(pesan) + '</span>'); };
          var ada = false;
          if (!d.nama) { salah('nama', 'Nama wajib diisi.'); ada = true; }
          if (!d.nis) { salah('nis', 'NIS wajib diisi.'); ada = true; }
          if (!d.jenis_kelamin) { salah('jenis_kelamin', 'Pilih jenis kelamin.'); ada = true; }
          if (!d.kelas) { salah('kelas', 'Pilih kelas saat ini.'); ada = true; }
          if (ada) { U.toast('Periksa kembali isian yang ditandai merah.', 'warning'); return; }
          var kelas = d.kelas; delete d.kelas;
          var btn = $('#simpanBio', f); U.sibuk(btn, true);
          T('santri.simpan', { data: d, kelas: kelas, baru: baru }, { lengkap: true }).then(function (r) {
            kotor = false; U.toast(r.pesan); Router.ke('#/santri');
          }).catch(function (er) {
            U.sibuk(btn, false);
            if (/NIS/.test(er.message)) salah('nis', er.message);
            U.toast(er.message, 'error');
          });
        });
      });
    }
  });

  /* =================================================================== GRID BERSAMA (nilai & absensi) */
  function kepalaKelas(ctx, judul, d, tombolSimpan) {
    return '<div class="kepala-hal"><div><h1>' + judul + '</h1><p>' + subjudulKelas(d) + (Pil.arsip() ? ' · <span class="lencana l-arsip">Arsip</span>' : '') + '</p></div><div class="aksi"><div style="min-width:190px">' + App.pilihKelasHtml('pilKelas') + '</div>' + tombolSimpan + '</div></div>';
  }
  function tanpaKelas(ctx, judul) {
    ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>' + judul + '</h1></div></div>' + kosong('kelas', 'Belum ada kelas', 'Tidak ada kelas yang bisa Anda buka pada TP ' + esc(Pil.ta) + '.' + (Sesi.me.peran === 'ADMIN' ? ' Buat kelas di menu Kelas & Tingkat.' : ' Hubungi Admin.'), Sesi.me.peran === 'ADMIN' ? '<a class="btn btn-primer" href="#/kelas">' + ikon('kelas') + 'Kelas & Tingkat</a>' : '');
  }
  function navGrid(e) {
    var t = e.target; if (!t.matches('.grid td.sel input, .grid td.sel select')) return;
    var td = t.closest('td'), tr = td.parentNode, col = Array.prototype.indexOf.call(tr.children, td), tujuan = null;
    if (e.key === 'Enter' || (e.key === 'ArrowDown' && t.tagName === 'INPUT')) tujuan = tr.nextElementSibling;
    else if (e.key === 'ArrowUp' && t.tagName === 'INPUT') tujuan = tr.previousElementSibling;
    if (!tujuan) return;
    var sel = tujuan.children[col], f = sel && $('input,select', sel);
    if (f) { e.preventDefault(); f.focus(); if (f.select) f.select(); }
  }
  function aturPenjaga(ubah, nav) {
    Router.penjaga = { kotor: function () { return Object.keys(ubah).length > 0; } };
    App.badge(nav, Object.keys(ubah).length || '');
  }

  /* =================================================================== INPUT NILAI */
  Router.daftar('nilai', {
    judul: 'Input Nilai', kerangka: 'grid',
    muat: function () { return Pil.kelas ? [['nilai.kelas', { kelas: Pil.kelas, smt: Pil.smt }]] : []; },
    render: function (ctx) {
      Pil.pastikan();
      if (!Pil.kelas) { tanpaKelas(ctx, 'Input Nilai'); return; }
      var key = { kelas: Pil.kelas, smt: Pil.smt };
      return Q('nilai.kelas', key).then(function (d) {
        if (ctx.basi()) return;
        var ubah = {}, items = d.items, kunci = d.terkunci;
        var tombol = '<button class="btn btn-primer" id="simpanNilai" disabled>' + ikon('simpan') + 'Simpan Semua <span class="hitung" id="nUbah">0 perubahan</span></button>';
        var html = kepalaKelas(ctx, 'Input Nilai', d, kunci ? '' : tombol);
        if (kunci) html += '<div class="info indigo">' + ikon('kunci') + '<span>Nilai kelas ini sudah dikunci Admin. Minta Admin membuka kunci untuk mengubah.</span></div>';
        else html += '<div class="info">' + ikon('info') + '<span>Kolom mapel mengikuti kurikulum tingkat ' + esc(d.kelas.tingkat_nama) + ' (' + items.length + ' mapel). Santri nonaktif tidak ditampilkan. Tekan <b>Enter</b> untuk pindah ke baris berikutnya.</span></div>';
        if (!items.length) { ctx.el.innerHTML = html + kosong('mapel', 'Kurikulum belum diatur', 'Mata pelajaran untuk tingkat ' + esc(d.kelas.tingkat_nama) + ' TP ' + esc(d.kelas.ta) + ' belum disusun.' + (Sesi.me.peran === 'ADMIN' ? '' : ' Hubungi Admin.'), Sesi.me.peran === 'ADMIN' ? '<a class="btn btn-primer" href="#/mapel">' + ikon('mapel') + 'Atur Kurikulum</a>' : ''); App.pasangPilihKelas(ctx, 'pilKelas'); return; }
        if (!d.santri.length) { ctx.el.innerHTML = html + kosong('santri', 'Belum ada santri aktif', 'Tambahkan santri ke kelas ini lebih dulu.', '<a class="btn btn-primer" href="#/santri">' + ikon('santri') + 'Data Santri</a>'); App.pasangPilihKelas(ctx, 'pilKelas'); return; }
        var grup = []; items.forEach(function (it) { var g = grup[grup.length - 1]; if (!g || g.k !== it.k) grup.push(g = { k: it.k, latin: it.kat_latin, arab: it.kat_arab, n: 0 }); g.n++; });
        html += '<div class="kartu"><div class="grid-wrap"><table class="grid' + (kunci ? ' terkunci' : '') + '"><thead><tr><th class="beku b1" rowspan="2">No</th><th class="beku b2" rowspan="2">NIS</th><th class="beku b3" rowspan="2">Nama Santri</th>' +
          grup.map(function (g) { return '<th class="kat' + (g.n < 2 ? ' sempit' : '') + '" colspan="' + g.n + '" title="' + esc(g.arab) + '">' + esc(g.k) + ' · ' + esc(g.latin) + '<span class="arab">' + esc(g.arab) + '</span></th>'; }).join('') +
          '<th class="beku bk1" rowspan="2">Jumlah</th><th class="beku bk2" rowspan="2">Rank</th></tr><tr>' +
          items.map(function (it) { return '<th class="mp">' + esc(it.latin) + '<span class="arab">' + esc(it.arab) + '</span></th>'; }).join('') + '</tr></thead><tbody>' +
          d.santri.map(function (s, i) {
            var n = (d.rapor[s.nis] || {}).nilai || {}, rk = d.rekap[s.nis];
            return '<tr data-nis="' + esc(s.nis) + '"><td class="beku b1 ttb">' + (i + 1) + '</td><td class="beku b2 ttb">' + esc(s.nis) + '</td><td class="beku b3" title="' + esc(s.nama) + '">' + esc(s.nama) + '</td>' +
              items.map(function (it) { var v = n[it.key]; return '<td class="sel' + (v === undefined ? ' kosong-sel' : '') + '"><input inputmode="numeric" maxlength="3" data-key="' + it.key + '" value="' + (v === undefined ? '' : v) + '" aria-label="' + esc(it.latin + ' ' + s.nama) + '"' + (kunci ? ' readonly tabindex="-1"' : '') + '></td>'; }).join('') +
              '<td class="beku bk1 ttb nama-kuat" data-jml>' + rk.jumlah + '</td><td class="beku bk2 ttb nama-kuat" data-rank style="color:var(--primer)">' + rk.ranking + '</td></tr>';
          }).join('') + '</tbody></table></div></div>' +
          '<div class="legenda"><span><i style="background:repeating-linear-gradient(-45deg,#FFE9A8,#FFE9A8 3px,#FFF8E1 3px,#FFF8E1 6px)"></i>Belum diisi</span><span><i style="border:2px solid var(--emas)"></i>Diubah, belum disimpan</span><span><i style="border:2px solid var(--merah);background:var(--merah-tipis)"></i>Nilai harus 0–100</span></div>';
        ctx.el.innerHTML = html;
        App.pasangPilihKelas(ctx, 'pilKelas');
        aturPenjaga(ubah, 'nilai');
        var hitungUlang = function () {
          var jml = {};
          $$('tbody tr', ctx.el).forEach(function (tr) {
            var t = 0; $$('input', tr).forEach(function (x) { if (/^\d{1,3}$/.test(x.value) && Number(x.value) <= 100) t += Number(x.value); });
            jml[tr.getAttribute('data-nis')] = t; $('[data-jml]', tr).textContent = t;
          });
          var arr = Object.keys(jml).map(function (k) { return jml[k]; });
          $$('tbody tr', ctx.el).forEach(function (tr) { var j = jml[tr.getAttribute('data-nis')]; $('[data-rank]', tr).textContent = 1 + arr.filter(function (x) { return x > j; }).length; });
        };
        var perbaruiTombol = function () {
          var n = 0; Object.keys(ubah).forEach(function (k) { n += Object.keys(ubah[k]).length; });
          var b = $('#simpanNilai', ctx.el); if (b) { b.disabled = !n; $('#nUbah', ctx.el).textContent = n + ' perubahan'; }
          App.badge('nilai', n || '');
        };
        ctx.on('input', '.grid td.sel input', function (e, t) {
          t.value = t.value.replace(/[^\d]/g, '');
          var td = t.parentNode, nis = t.closest('tr').getAttribute('data-nis'), k = t.getAttribute('data-key'), asli = ((d.rapor[nis] || {}).nilai || {})[k];
          var asliS = asli === undefined ? '' : String(asli), salah = t.value !== '' && Number(t.value) > 100;
          td.classList.toggle('salah', salah); td.classList.toggle('kosong-sel', t.value === '');
          if (t.value !== asliS) { (ubah[nis] = ubah[nis] || {})[k] = t.value; td.classList.add('ubah'); }
          else { if (ubah[nis]) { delete ubah[nis][k]; if (!Object.keys(ubah[nis]).length) delete ubah[nis]; } td.classList.remove('ubah'); }
          hitungUlang(); perbaruiTombol();
        });
        ctx.on('focusin', '.grid td.sel input', function (e, t) { setTimeout(function () { t.select(); }, 0); });
        ctx.el.addEventListener('keydown', navGrid);
        ctx.on('click', '#simpanNilai', function (e, btn) {
          if ($('.grid td.salah', ctx.el)) { U.toast('Masih ada nilai di luar 0–100 (kotak merah).', 'warning'); $('.grid td.salah input', ctx.el).focus(); return; }
          var baris = Object.keys(ubah).map(function (nis) { return { nis: nis, nilai: ubah[nis] }; });
          U.sibuk(btn, true);
          T('nilai.simpan', { kelas: Pil.kelas, smt: Pil.smt, baris: baris }, { lengkap: true }).then(function (r) {
            Data.isi('nilai.kelas', key, r.data);
            Object.keys(ubah).forEach(function (k) { delete ubah[k]; });
            App.badge('nilai', ''); U.toast(r.pesan); Router.tampilkan({ diam: true });
          }).catch(function (er) { U.sibuk(btn, false); U.toast(er.message, 'error'); });
        });
      });
    }
  });

  /* =================================================================== ABSENSI & KEPRIBADIAN */
  Router.daftar('absensi', {
    judul: 'Absensi & Kepribadian', kerangka: 'grid',
    muat: function () { return Pil.kelas ? [['nilai.kelas', { kelas: Pil.kelas, smt: Pil.smt }]] : []; },
    render: function (ctx) {
      Pil.pastikan();
      if (!Pil.kelas) { tanpaKelas(ctx, 'Absensi & Kepribadian'); return; }
      var key = { kelas: Pil.kelas, smt: Pil.smt };
      return Q('nilai.kelas', key).then(function (d) {
        if (ctx.basi()) return;
        var ubah = {}, kunci = d.terkunci, genap = d.smt === '2', akhir = d.kelas.akhir;
        var tombol = '<button class="btn btn-primer" id="simpanAbs" disabled>' + ikon('simpan') + 'Simpan Semua <span class="hitung" id="nUbahA">0</span></button>';
        var html = kepalaKelas(ctx, 'Absensi & Kepribadian', d, kunci ? '' : tombol);
        if (kunci) html += '<div class="info indigo">' + ikon('kunci') + '<span>Data kelas ini sudah dikunci Admin.</span></div>';
        if (!d.santri.length) { ctx.el.innerHTML = html + kosong('santri', 'Belum ada santri aktif', 'Tambahkan santri ke kelas ini lebih dulu.', '<a class="btn btn-primer" href="#/santri">Data Santri</a>'); App.pasangPilihKelas(ctx, 'pilKelas'); return; }
        var belumKep = genap ? d.santri.filter(function (s) { return !(d.rapor[s.nis] || {}).keputusan; }).length : 0;
        if (genap) html += '<div class="info ' + (belumKep ? 'kuning' : 'hijau') + '">' + ikon(belumKep ? 'peringatan' : 'sukses') + '<span><b>Semester 2 (Genap):</b> isi juga <b>Keputusan</b> kenaikan kelas. ' + (belumKep ? belumKep + ' santri belum ada keputusan — raport genap belum bisa dicetak final.' : 'Semua santri sudah ada keputusan.') + (akhir ? ' Kelas ini tingkat akhir: pilihannya Lulus atau Tinggal Kelas.' : '') + '</span></div>';
        var opsiPred = function (v) { return '<option value=""></option>' + ['A', 'B', 'C', 'D'].map(function (x) { return '<option value="' + x + '"' + (x === v ? ' selected' : '') + '>' + x + ' · ' + U.predikat[x] + '</option>'; }).join(''); };
        var namaKelas = {}; Sesi.boot.kelas.forEach(function (k) { namaKelas[k.nama] = 1; });
        html += '<datalist id="dlKelas">' + Object.keys(namaKelas).sort().map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist>';
        html += '<div class="kartu"><div class="grid-wrap"><table class="grid' + (kunci ? ' terkunci' : '') + '"><thead><tr><th class="beku b1">No</th><th class="beku b3" style="left:44px">Nama Santri</th><th>Sakit</th><th>Izin</th><th>Alpa</th><th>Sikap</th><th>Kerajinan</th><th>Kerapian</th><th style="min-width:240px">Catatan Wali Kelas</th>' + (genap ? '<th style="min-width:130px">Keputusan</th><th style="min-width:150px">Kelas Tujuan</th>' : '') + '</tr></thead><tbody>' +
          d.santri.map(function (s, i) {
            var r = d.rapor[s.nis] || {}, ro = kunci ? ' readonly tabindex="-1"' : '', dis = kunci ? ' disabled' : '';
            var kp = r.keputusan || '';
            return '<tr data-nis="' + esc(s.nis) + '"><td class="beku b1 ttb">' + (i + 1) + '</td><td class="beku b3" style="left:44px">' + esc(s.nama) + '</td>' +
              ['sakit', 'izin', 'alpa'].map(function (f) { return '<td class="sel" style="width:64px"><input data-f="' + f + '" inputmode="numeric" maxlength="3" value="' + esc(r[f] || '') + '" placeholder="-"' + ro + '></td>'; }).join('') +
              ['sikap', 'kerajinan', 'kerapian'].map(function (f) { return '<td class="sel" style="min-width:118px"><select data-f="' + f + '"' + dis + '>' + opsiPred(r[f]) + '</select></td>'; }).join('') +
              '<td class="sel"><input class="teks" data-f="catatan" maxlength="300" value="' + esc(r.catatan || '') + '" placeholder="Tulis catatan wali kelas…"' + ro + '></td>' +
              (genap ? '<td class="sel' + (kp ? '' : ' kosong-sel') + '"><select data-f="keputusan"' + dis + '><option value="">— Pilih —</option>' + (akhir ? '<option value="LULUS"' + (kp === 'LULUS' ? ' selected' : '') + '>Lulus</option>' : '<option value="NAIK"' + (kp === 'NAIK' ? ' selected' : '') + '>Naik</option>') + '<option value="TINGGAL"' + (kp === 'TINGGAL' ? ' selected' : '') + '>Tinggal Kelas</option></select></td>' +
                '<td class="sel"><input class="teks" list="dlKelas" data-f="kelas_tujuan" value="' + esc(r.kelas_tujuan || '') + '" placeholder="' + esc(kp === 'TINGGAL' ? d.kelas.nama : (d.kelas.lanjutan || 'Kelas tujuan')) + '"' + ro + (Sesi.me.peran !== 'ADMIN' && !kunci ? ' title="Diisi otomatis; admin dapat mengubah"' : '') + '></td>' : '') + '</tr>';
          }).join('') + '</tbody></table></div></div><p class="redup kecil" style="margin:0">A = Sangat Baik, B = Baik, C = Cukup, D = Kurang. Absensi kosong dicetak "-".</p>';
        ctx.el.innerHTML = html;
        App.pasangPilihKelas(ctx, 'pilKelas');
        aturPenjaga(ubah, 'absensi');
        var catat = function (el) {
          var tr = el.closest('tr'), nis = tr.getAttribute('data-nis'), f = el.getAttribute('data-f'), asli = String((d.rapor[nis] || {})[f] || ''), v = el.value;
          if (f === 'sakit' || f === 'izin' || f === 'alpa') { v = el.value = el.value.replace(/[^\d]/g, ''); }
          if (v !== asli) { (ubah[nis] = ubah[nis] || {})[f] = v; el.parentNode.classList.add('ubah'); }
          else { if (ubah[nis]) { delete ubah[nis][f]; if (!Object.keys(ubah[nis]).length) delete ubah[nis]; } el.parentNode.classList.remove('ubah'); }
          var n = Object.keys(ubah).length, b = $('#simpanAbs', ctx.el); if (b) { b.disabled = !n; $('#nUbahA', ctx.el).textContent = n; }
          App.badge('absensi', n || '');
        };
        ctx.on('input', '.grid input', function (e, t) { catat(t); });
        ctx.on('change', '.grid select', function (e, t) {
          catat(t);
          if (t.getAttribute('data-f') === 'keputusan') {
            t.parentNode.classList.toggle('kosong-sel', !t.value);
            var tj = $('[data-f=kelas_tujuan]', t.closest('tr'));
            if (tj && !tj.value) { tj.value = t.value === 'TINGGAL' ? d.kelas.nama : t.value === 'NAIK' ? (d.kelas.lanjutan || '') : ''; catat(tj); }
            if (tj && t.value === 'LULUS') { tj.value = ''; catat(tj); }
          }
        });
        ctx.el.addEventListener('keydown', navGrid);
        ctx.on('click', '#simpanAbs', function (e, btn) {
          var baris = Object.keys(ubah).map(function (nis) { return Object.assign({ nis: nis }, ubah[nis]); });
          U.sibuk(btn, true);
          T('nilai.simpan', { kelas: Pil.kelas, smt: Pil.smt, baris: baris }, { lengkap: true }).then(function (r) {
            Data.isi('nilai.kelas', key, r.data);
            Object.keys(ubah).forEach(function (k) { delete ubah[k]; });
            App.badge('absensi', ''); U.toast(r.pesan); Router.tampilkan({ diam: true });
          }).catch(function (er) { U.sibuk(btn, false); U.toast(er.message, 'error'); });
        });
      });
    }
  });

  /* =================================================================== LEGER & RANKING */
  Router.daftar('leger', {
    judul: 'Leger & Ranking', kerangka: 'tabel',
    muat: function () { return Pil.kelas ? [['nilai.kelas', { kelas: Pil.kelas, smt: Pil.smt }]] : []; },
    render: function (ctx) {
      Pil.pastikan();
      if (!Pil.kelas) { tanpaKelas(ctx, 'Leger & Ranking'); return; }
      var h = HST.leger = HST.leger || { cari: '', urut: 'ranking', naik: true };
      return Q('nilai.kelas', { kelas: Pil.kelas, smt: Pil.smt }).then(function (d) {
        if (ctx.basi()) return;
        var items = d.items, rk = d.rekap;
        var rata = d.santri.length ? (d.santri.reduce(function (a, s) { return a + rk[s.nis].rata; }, 0) / d.santri.length) : 0;
        var maks = d.santri.reduce(function (a, s) { return Math.max(a, rk[s.nis].jumlah); }, 0);
        var belum = d.santri.filter(function (s) { return !rk[s.nis].lengkap; }).length;
        ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Leger Nilai & Ranking</h1><p>' + subjudulKelas(d) + ' · ' + lencanaKunci(d.terkunci) + '</p></div><div class="aksi"><div style="min-width:190px">' + App.pilihKelasHtml('pilKelas') + '</div>' +
          '<button class="btn" id="cetakLeger"' + (d.santri.length ? '' : ' disabled') + '>' + ikon('cetak') + 'Cetak Leger Kelas</button></div></div>' +
          '<div class="kisi-stat" style="grid-template-columns:repeat(3,minmax(0,1fr))">' + stat('Rata-rata kelas', rata.toFixed(1).replace('.', ','), bulat('leger')) + stat('Jumlah tertinggi', maks, bulat('toga')) + stat('Santri belum lengkap', belum, bulat(belum ? 'peringatan' : 'sukses')) + '</div>' +
          '<div class="kartu"><div class="saring"><div class="cari">' + ikon('cari') + '<input class="input" id="cariLeger" placeholder="Cari nama / NIS" value="' + esc(h.cari) + '"></div></div><div class="tabel-wrap" id="wadahLeger"></div></div>' +
          '<p class="redup kecil" style="margin:0">Ranking dihitung otomatis dalam satu kelas, hanya santri aktif. Jumlah sama mendapat ranking sama.</p>';
        App.pasangPilihKelas(ctx, 'pilKelas');
        var grup = []; items.forEach(function (it) { var g = grup[grup.length - 1]; if (!g || g.k !== it.k) grup.push(g = { k: it.k, latin: it.kat_latin, n: 0 }); g.n++; });
        var medali = function (r) { var w = r === 1 ? '#C9A227' : r === 2 ? '#9CA3AF' : r === 3 ? '#B45309' : ''; return w ? '<span style="display:inline-grid;place-items:center;width:28px;height:28px;border-radius:50%;background:' + w + ';color:#fff;font-weight:700">' + r + '</span>' : '<b>' + r + '</b>'; };
        var gambar = function () {
          var q = h.cari.toLowerCase(), list = d.santri.filter(function (s) { return !q || s.nama.toLowerCase().indexOf(q) > -1 || s.nis.indexOf(q) > -1; });
          list.sort(function (a, b) {
            var x = h.urut === 'nama' ? a.nama.localeCompare(b.nama) : h.urut === 'jumlah' ? rk[b.nis].jumlah - rk[a.nis].jumlah : rk[a.nis].ranking - rk[b.nis].ranking || a.nama.localeCompare(b.nama);
            return h.naik ? x : -x;
          });
          if (!d.santri.length) { $('#wadahLeger', ctx.el).innerHTML = kosong('santri', 'Belum ada santri', 'Belum ada santri aktif di kelas ini.'); return; }
          var panah = function (k) { return h.urut === k ? (h.naik ? ' ↑' : ' ↓') : ' ↕'; };
          $('#wadahLeger', ctx.el).innerHTML = '<table class="tabel"><thead><tr><th rowspan="2" class="tengah" style="cursor:pointer" data-urut="ranking">Rank' + panah('ranking') + '</th><th rowspan="2">NIS</th><th rowspan="2" style="cursor:pointer" data-urut="nama">Nama Santri' + panah('nama') + '</th>' +
            grup.map(function (g) { return '<th colspan="' + g.n + '" class="tengah" style="background:var(--primer-tipis);color:var(--primer)">' + esc(g.k) + ' · ' + esc(g.latin) + '</th>'; }).join('') +
            '<th rowspan="2" class="kanan" style="cursor:pointer" data-urut="jumlah">Jumlah' + panah('jumlah') + '</th><th rowspan="2" class="kanan">Rata-rata</th><th rowspan="2">Kelengkapan</th><th rowspan="2"></th></tr><tr>' +
            items.map(function (it) { return '<th class="tengah" style="text-transform:none;letter-spacing:0">' + esc(it.latin) + '</th>'; }).join('') + '</tr></thead><tbody>' +
            list.map(function (s) {
              var n = (d.rapor[s.nis] || {}).nilai || {}, r = rk[s.nis];
              return '<tr><td class="tengah">' + medali(r.ranking) + '</td><td class="ttb">' + esc(s.nis) + '</td><td class="nama-kuat" style="white-space:nowrap">' + esc(s.nama) + '</td>' +
                items.map(function (it) { var v = n[it.key]; return v === undefined ? '<td class="tengah" style="background:repeating-linear-gradient(-45deg,#FFF6DD,#FFF6DD 5px,#FFFBEE 5px,#FFFBEE 10px);color:var(--teks-3)">—</td>' : '<td class="tengah ttb">' + v + '</td>'; }).join('') +
                '<td class="kanan ttb nama-kuat">' + r.jumlah + '</td><td class="kanan ttb">' + String(r.rata).replace('.', ',') + '</td><td>' + (r.lengkap ? '<span class="lencana l-aktif">Lengkap</span>' : '<span class="lencana l-kurang">Kurang ' + (items.length - r.terisi) + ' mapel</span>') + '</td>' +
                '<td><a class="btn btn-hantu btn-kecil" href="#/cetak?nis=' + encodeURIComponent(s.nis) + '">' + ikon('lihat', 'k') + 'Raport</a></td></tr>';
            }).join('') + '</tbody></table>';
        };
        gambar();
        ctx.on('input', '#cariLeger', U.debounce(function (e) { h.cari = e.target.value; gambar(); }, 120));
        ctx.on('click', '[data-urut]', function (e, t) { var k = t.getAttribute('data-urut'); if (h.urut === k) h.naik = !h.naik; else { h.urut = k; h.naik = true; } gambar(); });
        ctx.on('click', '#cetakLeger', function () { Cetak.leger(d); });
      });
    }
  });
})();
