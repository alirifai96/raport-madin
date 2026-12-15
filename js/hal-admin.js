/* =====================================================================
 * hal-admin.js — halaman khusus Admin: Beranda admin, Kelas & Tingkat,
 * Mapel & Kurikulum per tingkat, Akun & PIN (serah terima), Kenaikan
 * Kelas (wizard 4 langkah), Pengaturan (+ impor data lama), Log.
 * ===================================================================== */
(function () {
  'use strict';
  var $ = U.$, $$ = U.$$, esc = U.esc, ikon = U.ikon;
  var HST = window.HST = window.HST || {};

  function sesudahTulis(pesan) { if (pesan) U.toast(pesan); return App.segarkanBoot().then(function () { Router.muatUlang(); }, function () { Router.muatUlang(); }); }
  function gagal(btn) { return function (er) { U.sibuk(btn, false); U.toast(er.message, 'error'); }; }
  function taBerikut(ta) { var m = String(ta).match(/^(\d{4})\/(\d{4})$/); return m ? (Number(m[1]) + 1) + '/' + (Number(m[2]) + 1) : ''; }
  function pengguna(peran) { return Sesi.boot.pengguna.filter(function (u) { return u.aktif && (!peran || u.peran === peran); }).sort(function (a, b) { return a.nama.localeCompare(b.nama); }); }
  function modalPin(judul, nama, pin, catatan) {
    U.modal({ judul: judul, ikon: 'pin', isi: '<p style="margin:0">PIN baru untuk <b>' + esc(nama) + '</b>:</p><div class="kotak-pin"><b>' + esc(pin.split('').join(' ')) + '</b><button class="btn btn-kecil" id="salinPin">' + ikon('salin', 'k') + 'Salin</button></div>' +
      '<div class="info kuning">' + ikon('info') + '<span>Sampaikan PIN ini <b>secara pribadi</b>. PIN hanya tampil sekali dan tidak bisa dilihat lagi.' + (catatan ? ' ' + catatan : '') + '</span></div>',
      kaki: '<button class="btn btn-primer" data-tutup>Selesai</button>', pasang: function (m) { $('#salinPin', m.el).onclick = function () { U.salin(pin); }; } });
  }

  /* =================================================================== BERANDA ADMIN */
  Halaman.berandaAdmin = { gambar: function (ctx, d) {
    var b = Sesi.boot, ks = d.kelas;
    var santri = ks.reduce(function (a, k) { return a + k.santri; }, 0), lengkap = ks.filter(function (k) { return k.santri && k.persen >= 100 && k.absensi >= k.santri; }).length, kunci = ks.filter(function (k) { return k.terkunci; }).length;
    var html = '<div class="kepala-hal"><div><h1>Beranda Admin</h1><p>TP ' + esc(d.ta) + ' · Semester ' + d.smt + ' (' + (d.smt === '2' ? 'Genap' : 'Ganjil') + ')</p></div></div>' +
      '<div class="kisi-stat">' + UI.stat('Santri Aktif', santri, UI.bulat('santri')) + UI.stat('Kelas', ks.length, UI.bulat('kelas')) + UI.stat('Kelas Lengkap', lengkap + '/' + ks.length, UI.cincin(ks.length ? Math.round(lengkap / ks.length * 100) : 0)) + UI.stat('Kelas Dikunci', kunci + '/' + ks.length, UI.bulat('kunci')) + '</div>';
    html += '<div class="kartu"><div class="kartu-kepala"><h3>Progres per Kelas</h3><span class="lencana l-admin">' + ks.length + ' kelas</span></div>' +
      (ks.length ? '<div class="tabel-wrap"><table class="tabel susun"><thead><tr><th>Kelas</th><th>Wali Kelas</th><th class="kanan">Santri</th><th style="min-width:170px">Nilai Terisi</th><th class="kanan">Kepribadian</th><th>Status</th><th class="kanan">Aksi</th></tr></thead><tbody>' + ks.map(function (k) {
        return '<tr><td class="nama-kuat">' + esc(k.nama) + '</td><td><div style="display:flex;align-items:center;gap:8px"><span class="avatar" style="width:28px;height:28px;font-size:11px;background:var(--primer-tipis);color:var(--primer)">' + esc(U.inisial(k.wali_nama)) + '</span>' + esc(k.wali_nama || '-') + '</div></td><td class="kanan ttb">' + k.santri + '</td>' +
          '<td><div style="display:flex;align-items:center;gap:10px"><div class="bilah" style="flex:1"><i class="' + (k.persen < 100 ? 'kurang' : '') + '" style="width:' + k.persen + '%"></i></div><span class="ttb kecil" style="width:38px;text-align:right">' + k.persen + '%</span></div></td>' +
          '<td class="kanan ttb">' + k.absensi + '/' + k.santri + '</td><td>' + UI.lencanaKunci(k.terkunci) + '</td>' +
          '<td><div class="aksi-baris"><a class="btn btn-hantu btn-kecil" href="#/leger" data-pk="' + k.id + '">Leger</a>' +
          (k.terkunci ? '<button class="btn btn-kecil" data-kunci="' + k.id + '" data-v="0">' + ikon('buka', 'k') + 'Buka</button>' : '<button class="btn btn-garis btn-kecil" data-kunci="' + k.id + '" data-v="1">' + ikon('kunci', 'k') + 'Kunci</button>') +
          '<a class="btn btn-hantu btn-kecil" href="#/cetak" data-pk="' + k.id + '">Cetak</a></div></td></tr>';
      }).join('') + '</tbody></table></div>' : UI.kosong('kelas', 'Belum ada kelas', 'Buat kelas dan tetapkan wali kelasnya.', '<a class="btn btn-primer" href="#/kelas">' + ikon('tambah') + 'Kelas & Tingkat</a>')) + '</div>';
    var genap = d.smt === '2';
    html += '<div class="kisi-2 kisi-hp" style="grid-template-columns:minmax(0,5fr) minmax(0,7fr)"><div class="kartu"><div class="kartu-kepala"><h3>Aktivitas Terbaru</h3><a href="#/log" class="kecil">Lihat semua →</a></div><div class="kartu-isi" style="padding-top:6px;padding-bottom:6px"><ul class="timeline">' +
      (d.log || []).map(function (l) { return '<li><span class="titik"></span><div><div><b>' + esc(l.pengguna) + '</b> · ' + esc(l.aksi) + ' <span class="redup">' + esc(l.keterangan) + '</span></div><small class="redup ttb">' + esc(U.waktuRelatif(l.waktu)) + '</small></div></li>'; }).join('') + ((d.log || []).length ? '' : '<li class="redup">Belum ada aktivitas.</li>') + '</ul></div></div>' +
      '<div class="kartu"><div class="kartu-kepala"><h3>Siklus Tahun Ini</h3><span class="redup kecil">TP ' + esc(d.ta) + '</span></div><div class="kartu-isi" style="display:flex;flex-direction:column;gap:16px">' +
      '<div class="langkah-langkah" style="padding:0"><div class="langkah ' + (genap ? 'selesai' : 'aktif') + '"><span class="no">' + (genap ? '✓' : '1') + '</span>Semester 1</div><div class="langkah-garis"></div><div class="langkah ' + (genap ? 'aktif' : '') + '"><span class="no">2</span>Semester 2</div><div class="langkah-garis"></div><div class="langkah"><span class="no">3</span>Kenaikan Kelas</div></div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap">' + (genap ? '<a class="btn btn-primer" href="#/kenaikan">' + ikon('naik') + 'Mulai Kenaikan Kelas</a><button class="btn btn-hantu btn-kecil" id="keGanjil">Kembali ke Semester Ganjil</button>' : '<button class="btn btn-primer" id="keGenap">' + ikon('serah') + 'Pindah ke Semester Genap</button><a class="btn" href="#/kenaikan">Kenaikan Kelas →</a>') + '</div>' +
      '<p class="redup kecil" style="margin:0">' + (genap ? 'Isi keputusan kenaikan di menu Absensi & Kepribadian, kunci nilai semua kelas, cetak raport genap, lalu jalankan Kenaikan Kelas.' : 'Kunci & cetak raport semester 1 sebelum pindah ke Semester Genap. Data semester 1 tetap tersimpan.') + '</p></div></div></div>';
    ctx.el.innerHTML = html;
    ctx.on('click', '[data-pk]', function (e, t) { Pil.ta = b.ta; Pil.smt = b.smt; Pil.kelas = t.getAttribute('data-pk'); Pil.simpan(); App.perbaruiPeriode(); });
    ctx.on('click', '[data-kunci]', function (e, t) { kunciKelas(t.getAttribute('data-kunci'), t.getAttribute('data-v') === '1', d.smt, t); });
    ctx.on('click', '#keGenap', function (e, t) { gantiSemester('2', t); });
    ctx.on('click', '#keGanjil', function (e, t) { gantiSemester('1', t); });
  } };
  function gantiSemester(s, btn) {
    U.konfirmasi({ judul: s === '2' ? 'Pindah ke Semester Genap?' : 'Kembali ke Semester Ganjil?', pesan: s === '2' ? 'Nilai semester 1 tetap tersimpan dan bisa dicetak ulang. Lembar nilai semester 2 dibuka kosong. Biodata, kelas, wali kelas, PIN, dan kurikulum tidak berubah.' : 'Semester aktif dikembalikan ke 1 (Ganjil). Data semester 2 tetap tersimpan.', ya: s === '2' ? 'Pindah' : 'Kembali', ikon: 'serah' }).then(function (ya) {
      if (!ya) return; U.sibuk(btn, true);
      T('semester.set', { smt: s }, { lengkap: true }).then(function (r) { Pil.smt = s; Pil.simpan(); return sesudahTulis(r.pesan); }).catch(gagal(btn));
    });
  }
  /* ---------- tahun pelajaran */
  function taUsulan() {
    var b = Sesi.boot, maks = b.daftarTA.reduce(function (m, t) { var y = Number(String(t).slice(0, 4)); return y > m ? y : m; }, 0) || new Date().getFullYear();
    return (maks + 1) + '/' + (maks + 2);
  }
  function jumlahKelasTA(ta) { return Sesi.boot.kelas.filter(function (k) { return k.ta === ta; }).length; }
  function modalTambahTA() {
    var b = Sesi.boot, sumber = b.daftarTA.filter(function (t) { return jumlahKelasTA(t) > 0; }), bawaan = sumber.indexOf(b.ta) > -1 ? b.ta : sumber[0];
    U.modal({ judul: 'Tambah Tahun Pelajaran', ikon: 'kalender',
      isi: '<div class="isian"><label for="mtaTA">Tahun Pelajaran <span class="wajib">*</span></label><input id="mtaTA" value="' + esc(taUsulan()) + '" placeholder="2026/2027" inputmode="numeric" autocomplete="off"><small class="redup kecil">Format 2026/2027. Tahun yang sudah ada: ' + esc(b.daftarTA.join(', ')) + '</small></div>' +
        (sumber.length ? '<div class="isian"><label for="mtaDari">Salin susunan dari</label><select id="mtaDari"><option value="">— Jangan salin (mulai kosong) —</option>' + sumber.map(function (t) { return '<option' + (t === bawaan ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select></div>' +
          '<label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" id="mtaKelas" checked> Salin kelas &amp; wali kelas</label>' +
          '<label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" id="mtaKur" checked> Salin kurikulum (mapel per tingkat)</label>' : '') +
        '<label style="display:flex;gap:8px;align-items:flex-start;font-weight:500"><input type="checkbox" id="mtaAktif" style="margin-top:3px"> <span>Jadikan tahun pelajaran aktif sekarang (Semester 1)</span></label>' +
        '<div class="info">' + ikon('info') + '<span>Biodata santri tidak disalin dan tidak perlu diisi ulang. Untuk memindahkan santri ke kelas di tahun baru, gunakan menu <b>Kenaikan Kelas</b> di akhir tahun.</span></div>',
      kaki: '<button class="btn" data-tutup>Batal</button><button class="btn btn-primer" id="mtaSimpan">' + ikon('tambah', 'k') + 'Tambah</button>',
      pasang: function (m) {
        var dari = $('#mtaDari', m.el), atur = function () { var on = dari && dari.value; ['#mtaKelas', '#mtaKur'].forEach(function (id) { var c = $(id, m.el); if (c) c.disabled = !on; }); };
        if (dari) dari.onchange = atur; atur();
        $('#mtaSimpan', m.el).onclick = function () {
          var btn = this, ta = $('#mtaTA', m.el).value.trim(), aktif = $('#mtaAktif', m.el).checked, d = dari ? dari.value : '';
          if (!/^\d{4}\/\d{4}$/.test(ta)) { U.toast('Format tahun pelajaran: 2026/2027.', 'error'); $('#mtaTA', m.el).focus(); return; }
          U.sibuk(btn, true);
          T('ta.tambah', { ta: ta, dari: d, salinKelas: !!(d && $('#mtaKelas', m.el).checked), salinKurikulum: !!(d && $('#mtaKur', m.el).checked), aktifkan: aktif }, { lengkap: true }).then(function (r) {
            m.tutup();
            var salin = d && (r.data.kelas || r.data.kurikulum) ? ' ' + r.data.kelas + ' kelas & ' + r.data.kurikulum + ' kurikulum disalin.' : '';
            if (aktif) { Pil.ta = ''; Pil.smt = ''; Pil.kelas = ''; }
            return sesudahTulis(r.pesan + salin).then(function () { App.perbaruiPeriode(); });
          }).catch(gagal(btn));
        };
      } });
  }
  function aktifkanTA(ta, btn) {
    var n = jumlahKelasTA(ta);
    U.konfirmasi({ judul: 'Jadikan ' + ta + ' tahun pelajaran aktif?', ikon: 'kalender',
      pesan: 'Semua pengguna akan bekerja di <b>' + esc(ta) + ' · Semester 1</b>. ' + (n ? 'Tahun ini punya ' + n + ' kelas.' : '<b>Tahun ini belum punya kelas.</b>') + ' Santri tidak dipindahkan otomatis: untuk menaikkan santri dari tahun sebelumnya, pakai menu <b>Kenaikan Kelas</b>. Data tahun lain tetap tersimpan dan bisa dibuka lewat pilihan periode.',
      ya: 'Jadikan Aktif' }).then(function (ya) {
      if (!ya) return; U.sibuk(btn, true);
      T('ta.aktifkan', { ta: ta, smt: '1' }, { lengkap: true }).then(function (r) { Pil.ta = ''; Pil.smt = ''; Pil.kelas = ''; return sesudahTulis(r.pesan).then(function () { App.perbaruiPeriode(); }); }).catch(gagal(btn));
    });
  }
  function hapusTA(ta, btn) {
    U.konfirmasi({ judul: 'Hapus tahun pelajaran ' + ta + '?', pesan: 'Tahun pelajaran ini masih kosong (tanpa kelas dan santri), jadi aman dihapus dari daftar.', ya: 'Hapus', kelasTombol: 'btn-bahaya' }).then(function (ya) {
      if (!ya) return; U.sibuk(btn, true);
      T('ta.hapus', { ta: ta }, { lengkap: true }).then(function (r) { if (Pil.ta === ta) Pil.ta = ''; return sesudahTulis(r.pesan); }).catch(gagal(btn));
    });
  }
  window.AdminTA = { tambah: modalTambahTA };
  function kunciKelas(id, kunci, smt, btn) {
    var k = App.kelas(id) || { nama: '' };
    U.konfirmasi({ judul: kunci ? 'Kunci nilai ' + k.nama + ' Semester ' + smt + '?' : 'Buka kunci ' + k.nama + '?', ikon: kunci ? 'kunci' : 'buka', warna: 'indigo', ya: kunci ? 'Kunci' : 'Buka Kunci',
      pesan: kunci ? 'Wali kelas tidak bisa mengubah nilai lagi. Raport menjadi <b>final</b>: nama wali kelas dibekukan dan setiap raport mendapat <b>QR verifikasi</b>.' : 'Wali kelas dapat mengubah nilai kembali. Kode verifikasi tetap sama; halaman verifikasi menandai raport "sedang direvisi".' }).then(function (ya) {
      if (!ya) return; U.sibuk(btn, true);
      T('kelas.kunci', { kelas: id, smt: smt, kunci: kunci }, { lengkap: true }).then(function (r) { U.toast(r.pesan); Router.muatUlang(); }).catch(gagal(btn));
    });
  }

  /* =================================================================== KELAS & TINGKAT */
  Router.daftar('kelas', {
    judul: 'Kelas & Tingkat', peran: 'ADMIN', kerangka: 'tabel',
    muat: function () { return [['kelas.list', { ta: Pil.ta, smt: Pil.smt }]]; },
    render: function (ctx) {
      var h = HST.kelas = HST.kelas || { tab: 'kelas' }, b = Sesi.boot;
      return Q('kelas.list', { ta: Pil.ta, smt: Pil.smt }).then(function (ks) {
        if (ctx.basi()) return;
        var html = '<div class="kepala-hal"><div><h1>Kelas & Tingkat</h1><p>Tahun Pelajaran ' + esc(Pil.ta) + ' · status kunci Semester ' + Pil.smt + '</p></div><div class="aksi">' +
          (h.tab === 'kelas' ? '<button class="btn btn-primer" id="tambahKelas">' + ikon('tambah') + 'Tambah Kelas</button>' : '<button class="btn btn-primer" id="tambahTingkat">' + ikon('tambah') + 'Tambah Tingkat</button>') + '</div></div>' +
          '<div class="tab-garis"><button data-tab="kelas" class="' + (h.tab === 'kelas' ? 'aktif' : '') + '">Kelas</button><button data-tab="tingkat" class="' + (h.tab === 'tingkat' ? 'aktif' : '') + '">Tingkat</button></div>';
        if (h.tab === 'kelas') {
          var sblm = b.daftarTA.filter(function (t) { return t < Pil.ta; })[0];
          html += '<div class="kartu">' + (ks.length ? '<div class="tabel-wrap"><table class="tabel susun"><thead><tr><th>Kelas</th><th>Tingkat</th><th>Wali Kelas</th><th>Kelas Lanjutan</th><th class="kanan">Santri Aktif</th><th>Status Nilai</th><th class="kanan">Aksi</th></tr></thead><tbody>' + ks.map(function (k) {
            return '<tr class="' + (k.aktif ? '' : 'redup-baris') + '"><td class="nama-kuat">' + esc(k.nama) + (k.aktif ? '' : ' <span class="lencana">Nonaktif</span>') + '</td><td>' + esc(k.tingkat_nama) + '</td><td>' + (k.wali_nama !== '-' ? esc(k.wali_nama) : '<span class="lencana l-merah">Belum ada</span>') + '</td>' +
              '<td>' + (k.lanjutan ? '<span class="lencana l-admin">' + esc(k.nama) + ' → ' + esc(k.lanjutan) + '</span>' : '<span class="redup">-</span>') + '</td><td class="kanan ttb">' + k.santri + '</td><td>' + UI.lencanaKunci(k.terkunci) + '</td>' +
              '<td><div class="aksi-baris"><button class="btn btn-ikon" title="Edit" data-edit="' + k.id + '">' + ikon('nilai') + '</button>' + (k.terkunci ? '<button class="btn btn-kecil" data-kunci="' + k.id + '" data-v="0">' + ikon('buka', 'k') + 'Buka Kunci</button>' : '<button class="btn btn-kecil" data-kunci="' + k.id + '" data-v="1">' + ikon('kunci', 'k') + 'Kunci</button>') + '</div></td></tr>';
          }).join('') + '</tbody></table></div>' : UI.kosong('kelas', 'Belum ada kelas di ' + esc(Pil.ta), 'Tambahkan kelas, atau salin semua kelas dari tahun pelajaran sebelumnya.', '<div style="display:flex;gap:8px;justify-content:center"><button class="btn btn-primer" id="tambahKelas2">' + ikon('tambah') + 'Tambah Kelas</button>' + (sblm ? '<button class="btn" id="salinTA" data-dari="' + esc(sblm) + '">' + ikon('salin') + 'Salin dari ' + esc(sblm) + '</button>' : '') + '</div>')) + '</div>' +
            '<p class="redup kecil" style="margin:0">Nama kelas ditulis lengkap seperti di raport, mis. <b>Ibtida\' 1-A</b>. <b>Kelas lanjutan</b> = kelas tujuan bila santri naik (dipakai otomatis di keputusan kenaikan).</p>';
        } else {
          var hitungK = {}, hitungM = {};
          b.kelas.forEach(function (k) { if (k.ta === Pil.ta) hitungK[k.tingkat] = (hitungK[k.tingkat] || 0) + 1; });
          b.kurikulum.forEach(function (k) { if (k.ta === Pil.ta) hitungM[k.tingkat] = k.isi.length; });
          html += '<div class="kartu"><div class="tabel-wrap"><table class="tabel susun"><thead><tr><th>Urutan</th><th>Nama Tingkat</th><th>Tingkat Akhir</th><th class="kanan">Jumlah Kelas</th><th class="kanan">Jumlah Mapel (' + esc(Pil.ta) + ')</th><th class="kanan">Aksi</th></tr></thead><tbody>' + b.tingkat.map(function (t, i) {
            return '<tr><td><div style="display:flex;gap:2px;align-items:center"><span class="no-bulat">' + (i + 1) + '</span><button class="btn btn-ikon" data-geser="' + i + '" data-arah="-1" ' + (i ? '' : 'disabled') + ' title="Naikkan">' + ikon('atas-p', 'k') + '</button><button class="btn btn-ikon" data-geser="' + i + '" data-arah="1" ' + (i < b.tingkat.length - 1 ? '' : 'disabled') + ' title="Turunkan">' + ikon('bawah-p', 'k') + '</button></div></td>' +
              '<td class="nama-kuat">' + esc(t.nama) + '</td><td><label class="sakelar" title="Santri tingkat akhir mendapat keputusan LULUS"><input type="checkbox" data-akhir="' + t.id + '"' + (t.akhir === 'ya' ? ' checked' : '') + '><span></span></label></td><td class="kanan ttb">' + (hitungK[t.id] || 0) + '</td><td class="kanan ttb">' + (hitungM[t.id] || 0) + '</td>' +
              '<td><div class="aksi-baris"><button class="btn btn-ikon" data-edit-t="' + t.id + '">' + ikon('nilai') + '</button></div></td></tr>';
          }).join('') + '</tbody></table></div></div><p class="redup kecil" style="margin:0">Kelas dengan tingkat yang sama memakai daftar mapel yang sama. Tandai <b>Tingkat Akhir</b> untuk tingkat yang santrinya lulus.</p>';
        }
        ctx.el.innerHTML = html;
        ctx.on('click', '[data-tab]', function (e, t) { h.tab = t.getAttribute('data-tab'); Router.tampilkan({ diam: true }); });
        ctx.on('click', '#tambahKelas, #tambahKelas2', function () { modalKelas(null, Pil.ta); });
        ctx.on('click', '[data-edit]', function (e, t) { modalKelas(App.kelas(t.getAttribute('data-edit')), Pil.ta); });
        ctx.on('click', '[data-kunci]', function (e, t) { kunciKelas(t.getAttribute('data-kunci'), t.getAttribute('data-v') === '1', Pil.smt, t); });
        ctx.on('click', '#salinTA', function (e, t) {
          U.sibuk(t, true);
          T('ta.baru', { ta_baru: Pil.ta, dari: t.getAttribute('data-dari'), salinKelas: true, salinKurikulum: true }, { lengkap: true }).then(function (r) { sesudahTulis(r.data.kelas + ' kelas & ' + r.data.kurikulum + ' kurikulum disalin.'); }).catch(gagal(t));
        });
        ctx.on('click', '#tambahTingkat', function () { modalTingkat(null); });
        ctx.on('click', '[data-edit-t]', function (e, t) { modalTingkat(App.tingkat(t.getAttribute('data-edit-t'))); });
        ctx.on('change', '[data-akhir]', function (e, t) { var tk = App.tingkat(t.getAttribute('data-akhir')); T('tingkat.simpan', { id: tk.id, nama: tk.nama, urutan: tk.urutan, akhir: t.checked }, { lengkap: true }).then(function (r) { sesudahTulis(r.pesan); }).catch(function (er) { t.checked = !t.checked; U.toast(er.message, 'error'); }); });
        ctx.on('click', '[data-geser]', function (e, t) {
          var i = Number(t.getAttribute('data-geser')), j = i + Number(t.getAttribute('data-arah')), ids = b.tingkat.map(function (x) { return x.id; });
          var tmp = ids[i]; ids[i] = ids[j]; ids[j] = tmp; U.sibuk(t, true);
          T('tingkat.urut', { ids: ids }).then(function () { sesudahTulis(); }).catch(gagal(t));
        });
      });
    }
  });
  function modalKelas(k, ta, saatSelesai) {
    var b = Sesi.boot, walis = pengguna();
    var semuaNama = {}; b.kelas.forEach(function (x) { semuaNama[x.nama] = 1; });
    U.modal({ judul: k ? 'Edit Kelas' : 'Tambah Kelas', ikon: 'kelas',
      isi: '<div class="isian"><label>Tingkat <span class="wajib">*</span></label><select id="mkTingkat">' + b.tingkat.map(function (t) { return '<option value="' + t.id + '"' + (k && k.tingkat === t.id ? ' selected' : '') + '>' + esc(t.nama) + '</option>'; }).join('') + '</select></div>' +
        '<div class="isian"><label>Nama Kelas <span class="wajib">*</span></label><input id="mkNama" value="' + esc(k ? k.nama : '') + '" placeholder="Contoh: Ibtida\' 1-A"><small class="redup kecil">Ditulis lengkap, dicetak di raport.</small></div>' +
        '<div class="isian"><label>Wali Kelas</label><select id="mkWali"><option value="">— Belum ditetapkan —</option>' + walis.map(function (u) { return '<option value="' + u.id + '"' + (k && k.wali === u.id ? ' selected' : '') + '>' + esc(u.nama) + (u.peran === 'ADMIN' ? ' (Admin)' : '') + '</option>'; }).join('') + '</select></div>' +
        '<div class="isian"><label>Kelas Lanjutan (bila naik)</label><input id="mkLanjut" list="dlKelasM" value="' + esc(k ? k.lanjutan : '') + '" placeholder="Contoh: Ibtida\' 2-A"><datalist id="dlKelasM">' + Object.keys(semuaNama).map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist></div>' +
        (k ? '<label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" id="mkAktif"' + (k.aktif ? ' checked' : '') + '> Kelas aktif</label>' : '') +
        '<p class="redup kecil" style="margin:0">Tahun pelajaran: <b>' + esc(ta) + '</b></p>',
      kaki: '<button class="btn" data-tutup>Batal</button><button class="btn btn-primer" id="mkSimpan">Simpan</button>',
      pasang: function (m) {
        $('#mkSimpan', m.el).onclick = function () {
          var btn = this; U.sibuk(btn, true);
          T('kelas.simpan', { id: k ? k.id : '', ta: ta, tingkat: $('#mkTingkat', m.el).value, nama: $('#mkNama', m.el).value, wali: $('#mkWali', m.el).value, lanjutan: $('#mkLanjut', m.el).value, aktif: k ? $('#mkAktif', m.el).checked : true }, { lengkap: true })
            .then(function (r) { m.tutup(); if (saatSelesai) saatSelesai(r); else sesudahTulis(r.pesan); }).catch(gagal(btn));
        };
      } });
  }
  function modalTingkat(t) {
    U.modal({ judul: t ? 'Edit Tingkat' : 'Tambah Tingkat', ikon: 'lapis',
      isi: '<div class="isian"><label>Nama Tingkat <span class="wajib">*</span></label><input id="mtNama" value="' + esc(t ? t.nama : '') + '" placeholder="Contoh: Ibtida\' 4 / Tsanawi 1"></div><label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" id="mtAkhir"' + (t && t.akhir === 'ya' ? ' checked' : '') + '> Tingkat akhir (santrinya lulus)</label>',
      kaki: '<button class="btn" data-tutup>Batal</button><button class="btn btn-primer" id="mtSimpan">Simpan</button>',
      pasang: function (m) {
        $('#mtSimpan', m.el).onclick = function () {
          var btn = this; U.sibuk(btn, true);
          T('tingkat.simpan', { id: t ? t.id : '', nama: $('#mtNama', m.el).value, urutan: t ? t.urutan : Sesi.boot.tingkat.length + 1, akhir: $('#mtAkhir', m.el).checked }, { lengkap: true }).then(function (r) { m.tutup(); sesudahTulis(r.pesan); }).catch(gagal(btn));
        };
      } });
  }

  /* =================================================================== MAPEL & KURIKULUM */
  Router.daftar('mapel', {
    judul: 'Mapel & Kurikulum', peran: 'ADMIN', kerangka: 'tabel',
    render: function (ctx) {
      var b = Sesi.boot, h = HST.mapel = HST.mapel || { tingkat: (b.tingkat[0] || {}).id, cari: '' };
      if (!App.tingkat(h.tingkat).id) h.tingkat = (b.tingkat[0] || {}).id;
      var ta = Pil.ta, kur = b.kurikulum.filter(function (k) { return k.ta === ta && k.tingkat === h.tingkat; })[0];
      var isi = h.draf && h.draf.key === ta + '|' + h.tingkat ? h.draf.isi : (kur ? kur.isi.slice() : []);
      var mp = {}; b.mapel.forEach(function (m) { mp[m.id] = m; });
      var kotor = !!(h.draf && h.draf.key === ta + '|' + h.tingkat);
      var listMapel = function () {
        var q = h.cari.toLowerCase();
        return b.mapel.filter(function (m) { return !q || m.nama_latin.toLowerCase().indexOf(q) > -1; }).map(function (m) {
          return '<div class="daftar-baris" style="' + (m.aktif === 'tidak' ? 'opacity:.6;background:var(--permukaan-2)' : '') + '"><div style="flex:1;min-width:0"><div class="nama-kuat">' + esc(m.nama_latin) + (m.aktif === 'tidak' ? ' <span class="lencana">Nonaktif</span>' : '') + '</div><div class="arab" style="font-size:18px;text-align:left">' + esc(m.nama_arab) + '</div></div><button class="btn btn-ikon" data-edit-m="' + m.id + '" title="Edit">' + ikon('nilai') + '</button></div>';
        }).join('') || '<div class="kosong">Tidak ada mapel.</div>';
      };
      var html = '<div class="kepala-hal"><div><h1>Mapel & Kurikulum</h1><p>Susun mata pelajaran tiap tingkat. Jumlah & jenis mapel boleh berbeda per tingkat. Disimpan per tahun pelajaran (' + esc(ta) + ').</p></div></div>' +
        '<div class="kisi-2 kisi-hp mapel-kisi" style="grid-template-columns:minmax(0,4fr) minmax(0,8fr);align-items:start"><div class="kartu"><div class="kartu-kepala"><h3>Daftar Induk Mapel</h3><button class="btn btn-primer btn-kecil" id="tambahMapel">' + ikon('tambah', 'k') + 'Mapel</button></div>' +
        '<div style="padding:12px 16px;border-bottom:1px solid var(--garis)"><input class="input" id="cariMapel" placeholder="Cari mata pelajaran…" value="' + esc(h.cari) + '"></div><div id="listMapel" style="max-height:620px;overflow:auto">' + listMapel() + '</div></div>' +
        '<div class="kartu"><div class="kartu-kepala" style="flex-wrap:wrap"><h3>Kurikulum Tingkat</h3><div style="display:flex;gap:8px;flex-wrap:wrap"><select class="input" id="pilTingkat" style="width:auto">' + b.tingkat.map(function (t) { return '<option value="' + t.id + '"' + (t.id === h.tingkat ? ' selected' : '') + '>' + esc(t.nama) + '</option>'; }).join('') + '</select>' +
        '<button class="btn" id="salinKur">' + ikon('salin', 'k') + 'Salin dari…</button></div></div><div class="kartu-isi" style="display:flex;flex-direction:column;gap:14px">' +
        (kotor ? '<div class="info kuning">' + ikon('peringatan') + '<span>Ada perubahan yang belum disimpan.</span></div>' : '') +
        b.kategori.map(function (k) {
          var baris = isi.map(function (x, i) { return { x: x, i: i }; }).filter(function (o) { return o.x.k === k.id; });
          return '<div class="kat-kartu ' + esc(k.id) + '"><div class="kat-kepala"><span>' + esc(k.id) + ' · ' + esc(k.nama_latin) + ' / <span class="arab" style="font-size:16px">' + esc(k.nama_arab) + '</span></span><span class="redup kecil">' + baris.length + ' mapel</span></div>' +
            baris.map(function (o, j) { var m = mp[o.x.m] || { nama_latin: o.x.m, nama_arab: '' }; return '<div class="daftar-baris"><span class="no-bulat">' + (j + 1) + '</span><div style="flex:1;min-width:0"><b>' + esc(m.nama_latin) + '</b> <span class="redup">·</span> <span class="arab" style="font-size:16px">' + esc(m.nama_arab) + '</span></div>' +
              '<button class="btn btn-ikon" data-kur-geser="' + o.i + '" data-arah="-1"' + (j ? '' : ' disabled') + ' title="Naik">' + ikon('atas-p', 'k') + '</button><button class="btn btn-ikon" data-kur-geser="' + o.i + '" data-arah="1"' + (j < baris.length - 1 ? '' : ' disabled') + ' title="Turun">' + ikon('bawah-p', 'k') + '</button><button class="btn btn-ikon bahaya" data-kur-hapus="' + o.i + '" title="Keluarkan">' + ikon('tutup', 'k') + '</button></div>'; }).join('') +
            '<div class="tambah-baris"><select class="input" data-pil-kat="' + esc(k.id) + '"><option value="">+ Tambah mapel ke kategori ini…</option>' + b.mapel.filter(function (m) { return m.aktif !== 'tidak' && !isi.some(function (x) { return x.k === k.id && x.m === m.id; }); }).map(function (m) { return '<option value="' + m.id + '">' + esc(m.nama_latin) + '</option>'; }).join('') + '</select></div></div>';
        }).join('') +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><span>Total <b>' + isi.length + ' mapel</b> untuk ' + esc(App.tingkat(h.tingkat).nama) + ' · ' + esc(ta) + '</span><div style="display:flex;gap:8px">' + (kotor ? '<button class="btn" id="batalKur">Batalkan</button>' : '') + '<button class="btn btn-primer" id="simpanKur"' + (kotor ? '' : ' disabled') + '>' + ikon('simpan') + 'Simpan Kurikulum</button></div></div>' +
        '<p class="redup kecil" style="margin:0">Mapel yang sama boleh dipakai di dua kategori (mis. Alala di Kitab dan Hafalan). Urutan di sini = urutan di raport.</p></div></div></div>';
      ctx.el.innerHTML = html;
      Router.penjaga = { kotor: function () { return !!(HST.mapel.draf); } };
      var ubah = function (baru) { h.draf = { key: ta + '|' + h.tingkat, isi: baru }; Router.tampilkan({ diam: true }); };
      ctx.on('input', '#cariMapel', U.debounce(function (e) { h.cari = e.target.value; $('#listMapel', ctx.el).innerHTML = listMapel(); }, 120));
      ctx.on('change', '#pilTingkat', function (e, t) { if (h.draf && !confirm('Perubahan kurikulum belum disimpan. Buang?')) { t.value = h.tingkat; return; } h.draf = null; h.tingkat = t.value; Router.tampilkan({ diam: true }); });
      ctx.on('change', '[data-pil-kat]', function (e, t) { if (!t.value) return; var baru = isi.slice(), k = t.getAttribute('data-pil-kat'), pos = baru.length; for (var i = baru.length - 1; i >= 0; i--) if (baru[i].k === k) { pos = i + 1; break; } baru.splice(pos, 0, { k: k, m: t.value }); ubah(baru); });
      ctx.on('click', '[data-kur-hapus]', function (e, t) { var baru = isi.slice(); baru.splice(Number(t.getAttribute('data-kur-hapus')), 1); ubah(baru); });
      ctx.on('click', '[data-kur-geser]', function (e, t) {
        var i = Number(t.getAttribute('data-kur-geser')), arah = Number(t.getAttribute('data-arah')), baru = isi.slice(), k = baru[i].k, j = i + arah;
        while (j >= 0 && j < baru.length && baru[j].k !== k) j += arah;
        if (j < 0 || j >= baru.length) return; var tmp = baru[i]; baru[i] = baru[j]; baru[j] = tmp; ubah(baru);
      });
      ctx.on('click', '#batalKur', function () { h.draf = null; Router.tampilkan({ diam: true }); });
      ctx.on('click', '#simpanKur', function (e, btn) {
        U.sibuk(btn, true);
        T('kurikulum.simpan', { ta: ta, tingkat: h.tingkat, isi: isi }, { lengkap: true }).then(function (r) { h.draf = null; sesudahTulis(r.pesan); }).catch(gagal(btn));
      });
      ctx.on('click', '#tambahMapel', function () { modalMapel(null); });
      ctx.on('click', '[data-edit-m]', function (e, t) { modalMapel(mp[t.getAttribute('data-edit-m')]); });
      ctx.on('click', '#salinKur', function () {
        var pilihan = b.kurikulum.filter(function (k) { return k.isi.length && !(k.ta === ta && k.tingkat === h.tingkat); });
        if (!pilihan.length) { U.toast('Belum ada kurikulum lain untuk disalin.', 'warning'); return; }
        U.modal({ judul: 'Salin Kurikulum', ikon: 'salin', isi: '<div class="isian"><label>Salin dari</label><select id="skDari">' + pilihan.map(function (k, i) { return '<option value="' + i + '">' + esc(App.tingkat(k.tingkat).nama) + ' · ' + esc(k.ta) + ' (' + k.isi.length + ' mapel)</option>'; }).join('') + '</select></div><div class="info">' + ikon('info') + '<span>Isi kurikulum ' + esc(App.tingkat(h.tingkat).nama) + ' akan diganti. Periksa lalu klik Simpan Kurikulum.</span></div>',
          kaki: '<button class="btn" data-tutup>Batal</button><button class="btn btn-primer" id="skYa">Salin</button>',
          pasang: function (m) { $('#skYa', m.el).onclick = function () { var src = pilihan[Number($('#skDari', m.el).value)]; m.tutup(); ubah(src.isi.map(function (x) { return { k: x.k, m: x.m }; })); }; } });
      });
    }
  });
  function modalMapel(m) {
    U.modal({ judul: m ? 'Edit Mata Pelajaran' : 'Tambah Mata Pelajaran', ikon: 'mapel',
      isi: '<div class="isian"><label>Nama (Latin) <span class="wajib">*</span></label><input id="mmLatin" value="' + esc(m ? m.nama_latin : '') + '" placeholder="Contoh: Takhsin Al-Qur\'an"></div>' +
        '<div class="isian"><label>Nama (Arab)</label><input id="mmArab" class="arab" dir="rtl" value="' + esc(m ? m.nama_arab : '') + '" placeholder="تحسين القرآن"></div>' +
        (m ? '<label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" id="mmAktif"' + (m.aktif !== 'tidak' ? ' checked' : '') + '> Aktif (bisa dipilih di kurikulum)</label>' : ''),
      kaki: '<button class="btn" data-tutup>Batal</button><button class="btn btn-primer" id="mmSimpan">Simpan</button>',
      pasang: function (md) {
        $('#mmSimpan', md.el).onclick = function () {
          var btn = this; U.sibuk(btn, true);
          T('mapel.simpan', { id: m ? m.id : '', nama_latin: $('#mmLatin', md.el).value, nama_arab: $('#mmArab', md.el).value, aktif: m ? $('#mmAktif', md.el).checked : true }, { lengkap: true }).then(function (r) { md.tutup(); sesudahTulis(r.pesan); }).catch(gagal(btn));
        };
      } });
  }

  /* =================================================================== AKUN & PIN */
  Router.daftar('akun', {
    judul: 'Akun & PIN', peran: 'ADMIN', kerangka: 'tabel',
    muat: function () { return [['pengguna.list', {}]]; },
    render: function (ctx) {
      return Q('pengguna.list', {}).then(function (us) {
        if (ctx.basi()) return;
        ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Akun Pengguna</h1><p>Kelola akses wali kelas, reset PIN, dan serah terima akun ke guru lain.</p></div><div class="aksi"><button class="btn btn-primer" id="tambahAkun">' + ikon('tambah') + 'Tambah Akun</button></div></div>' +
          '<div class="kartu"><div class="tabel-wrap"><table class="tabel susun"><thead><tr><th>Nama Pemegang</th><th>Peran</th><th>Kelas Diampu (' + esc(Sesi.boot.ta) + ')</th><th>Status</th><th>Login Terakhir</th><th class="kanan">Aksi</th></tr></thead><tbody>' + us.map(function (u) {
            return '<tr class="' + (u.aktif ? '' : 'redup-baris') + '"><td><div style="display:flex;align-items:center;gap:10px"><span class="avatar" style="' + (u.peran === 'ADMIN' ? '' : 'background:var(--primer-tipis);color:var(--primer)') + '">' + esc(U.inisial(u.nama)) + '</span><b>' + esc(u.nama) + '</b></div></td>' +
              '<td>' + (u.peran === 'ADMIN' ? '<span class="lencana l-admin">Admin</span>' : '<span class="lencana">Wali Kelas</span>') + '</td><td>' + (u.peran === 'ADMIN' ? '<span class="redup">Semua kelas</span>' : esc(u.kelas.join(', ') || '-')) + '</td>' +
              '<td>' + (!u.aktif ? '<span class="lencana">Nonaktif</span>' : u.terkunci ? '<span class="lencana l-merah">' + ikon('kunci') + 'Terkunci</span>' : '<span class="lencana l-aktif">Aktif</span>') + '</td><td class="redup ttb">' + esc(U.waktuRelatif(u.login_terakhir)) + '</td>' +
              '<td><div class="aksi-baris" style="flex-wrap:wrap"><button class="btn btn-ikon" title="Edit" data-ed="' + u.id + '">' + ikon('nilai') + '</button><button class="btn btn-kecil" data-reset="' + u.id + '">' + ikon('pin', 'k') + 'Reset PIN</button>' +
              (u.peran === 'WALI' ? '<button class="btn btn-kecil" data-serah="' + u.id + '">' + ikon('serah', 'k') + 'Serahkan</button>' : '') + '</div></td></tr>';
          }).join('') + '</tbody></table></div></div>' +
          '<div class="info">' + ikon('info') + '<span><b>Serahkan</b> dipakai bila wali kelas berganti: nama pemegang diganti dan PIN baru dibuat. Nilai & data kelas tetap utuh; raport yang sudah dikunci tetap mencetak nama wali lama.</span></div>';
        var cari = function (id) { return us.filter(function (u) { return u.id === id; })[0]; };
        ctx.on('click', '#tambahAkun', function () { modalAkun(null); });
        ctx.on('click', '[data-ed]', function (e, t) { modalAkun(cari(t.getAttribute('data-ed'))); });
        ctx.on('click', '[data-reset]', function (e, t) {
          var u = cari(t.getAttribute('data-reset'));
          U.konfirmasi({ judul: 'Reset PIN ' + u.nama + '?', pesan: 'PIN lama langsung tidak berlaku dan sesi yang sedang masuk akan keluar.', ya: 'Reset PIN', ikon: 'pin' }).then(function (ya) {
            if (!ya) return; U.sibuk(t, true);
            T('pengguna.resetPin', { id: u.id }).then(function (r) { U.sibuk(t, false); modalPin('Reset PIN', r.nama, r.pin); Router.muatUlang(); }).catch(gagal(t));
          });
        });
        ctx.on('click', '[data-serah]', function (e, t) { modalSerah(cari(t.getAttribute('data-serah'))); });
      });
    }
  });
  function modalAkun(u) {
    U.modal({ judul: u ? 'Edit Akun' : 'Tambah Akun', ikon: 'akun',
      isi: '<div class="isian"><label>Nama <span class="wajib">*</span></label><input id="maNama" value="' + esc(u ? u.nama : '') + '" placeholder="Contoh: Ust. Ahmad"></div>' +
        '<div class="isian"><label>Peran</label><div class="pilihan"><label><input type="radio" name="maPeran" value="WALI"' + (!u || u.peran === 'WALI' ? ' checked' : '') + '> Wali Kelas</label><label><input type="radio" name="maPeran" value="ADMIN"' + (u && u.peran === 'ADMIN' ? ' checked' : '') + '> Admin</label></div></div>' +
        (u ? '<label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" id="maAktif"' + (u.aktif ? ' checked' : '') + '> Akun aktif (bisa masuk)</label>' : '<div class="info">' + ikon('info') + '<span>PIN 6 angka dibuat otomatis dan ditampilkan sekali setelah disimpan.</span></div>'),
      kaki: '<button class="btn" data-tutup>Batal</button><button class="btn btn-primer" id="maSimpan">Simpan</button>',
      pasang: function (m) {
        $('#maSimpan', m.el).onclick = function () {
          var btn = this; U.sibuk(btn, true);
          T('pengguna.simpan', { id: u ? u.id : '', nama: $('#maNama', m.el).value, peran: $('input[name=maPeran]:checked', m.el).value, aktif: u ? $('#maAktif', m.el).checked : true }, { lengkap: true }).then(function (r) {
            m.tutup(); if (r.data.pin) modalPin('Akun dibuat', r.data.nama, r.data.pin, 'Tetapkan akun ini sebagai wali di menu Kelas & Tingkat.'); sesudahTulis(r.data.pin ? '' : r.pesan);
          }).catch(gagal(btn));
        };
      } });
  }
  function modalSerah(u) {
    U.modal({ judul: 'Serah Terima Akun', ikon: 'serah',
      isi: '<div class="kisi-2"><div class="isian"><label>Kelas</label><input readonly value="' + esc(u.kelas.join(', ') || '-') + '"></div><div class="isian"><label>Pemegang Lama</label><input readonly value="' + esc(u.nama) + '"></div></div>' +
        '<div class="isian"><label>Pemegang Baru <span class="wajib">*</span></label><input id="srNama" placeholder="Nama guru pengganti"></div>' +
        '<label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" id="srReset" checked> Reset PIN sekarang (disarankan)</label>' +
        '<div class="info kuning">' + ikon('peringatan') + '<span>PIN lama tidak berlaku lagi. Nilai dan data kelas tetap utuh; raport yang sudah dikunci tetap mencetak nama wali lama.</span></div>',
      kaki: '<button class="btn" data-tutup>Batal</button><button class="btn btn-primer" id="srYa">Serahkan</button>',
      pasang: function (m) {
        $('#srYa', m.el).onclick = function () {
          var btn = this; U.sibuk(btn, true);
          T('pengguna.serahkan', { id: u.id, nama_baru: $('#srNama', m.el).value, reset: $('#srReset', m.el).checked }, { lengkap: true }).then(function (r) {
            m.tutup(); if (r.data.pin) modalPin('Akun diserahkan', r.data.nama, r.data.pin); sesudahTulis(r.pesan);
          }).catch(gagal(btn));
        };
      } });
  }

  /* =================================================================== KENAIKAN KELAS (wizard) */
  Router.daftar('kenaikan', {
    judul: 'Kenaikan Kelas', peran: 'ADMIN', kerangka: 'tabel',
    render: function (ctx) {
      var b = Sesi.boot, h = HST.naik = HST.naik || { langkah: 1, ta_baru: taBerikut(b.ta), salinKelas: true, salinKur: true, kelas: '', hasil: {} };
      var asal = b.ta, baru = h.ta_baru;
      var kelasAsal = b.kelas.filter(function (k) { return k.ta === asal && k.aktif; }).sort(function (a, c) { return Number(App.tingkat(a.tingkat).urutan) - Number(App.tingkat(c.tingkat).urutan) || a.nama.localeCompare(c.nama); });
      var kelasBaru = b.kelas.filter(function (k) { return k.ta === baru; }).sort(function (a, c) { return Number(App.tingkat(a.tingkat).urutan) - Number(App.tingkat(c.tingkat).urutan) || a.nama.localeCompare(c.nama); });
      var langkah = ['Tahun Pelajaran Baru', 'Kelas & Wali Kelas', 'Proses Kenaikan', 'Konfirmasi'];
      var html = '<div class="kepala-hal"><div><h1>Kenaikan Kelas</h1><p>Dari TP ' + esc(asal) + ' ke TP ' + esc(baru || '…') + '. Biodata santri tidak disalin dan tidak perlu diisi ulang.</p></div></div>' +
        (b.smt !== '2' ? '<div class="info kuning">' + ikon('peringatan') + '<span>Semester aktif masih <b>Ganjil</b>. Kenaikan kelas biasanya dilakukan setelah raport semester genap selesai.</span></div>' : '') +
        '<div class="kartu"><div class="langkah-langkah">' + langkah.map(function (l, i) { var n = i + 1; return (i ? '<div class="langkah-garis"></div>' : '') + '<div class="langkah ' + (n < h.langkah ? 'selesai' : n === h.langkah ? 'aktif' : '') + '"><span class="no">' + (n < h.langkah ? '✓' : n) + '</span>' + l + '</div>'; }).join('') + '</div></div>';
      var isi = '';
      if (h.langkah === 1) {
        isi = '<div class="kartu kartu-isi" style="display:flex;flex-direction:column;gap:14px"><h3>Langkah 1 · Tahun Pelajaran Baru</h3><div class="kisi-2"><div class="isian"><label>Tahun Pelajaran Baru</label><input id="nTA" value="' + esc(baru) + '" placeholder="2026/2027"></div>' +
          '<div class="isian"><label>&nbsp;</label><label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" id="nSK"' + (h.salinKelas ? ' checked' : '') + '> Salin kelas & wali kelas dari ' + esc(asal) + '</label><label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" id="nSKu"' + (h.salinKur ? ' checked' : '') + '> Salin kurikulum dari ' + esc(asal) + '</label></div></div>' +
          '<div style="display:flex;justify-content:flex-end"><button class="btn btn-primer" id="n1">Lanjut ' + ikon('kanan', 'k') + '</button></div></div>';
      } else if (h.langkah === 2) {
        var walis = pengguna();
        isi = '<div class="kartu"><div class="kartu-kepala"><h3>Langkah 2 · Kelas & Wali Kelas ' + esc(baru) + '</h3><button class="btn btn-kecil" id="nTambahK">' + ikon('tambah', 'k') + 'Tambah Kelas</button></div>' +
          (kelasBaru.length ? '<div class="tabel-wrap"><table class="tabel susun"><thead><tr><th>Kelas Baru</th><th>Tingkat</th><th>Wali Kelas</th><th class="kanan">Aksi</th></tr></thead><tbody>' + kelasBaru.map(function (k) {
            return '<tr><td class="nama-kuat">' + esc(k.nama) + '</td><td>' + esc(App.tingkat(k.tingkat).nama) + '</td><td><select class="input" data-wali="' + k.id + '" style="max-width:260px"><option value="">— Belum ditetapkan —</option>' + walis.map(function (u) { return '<option value="' + u.id + '"' + (u.id === k.wali ? ' selected' : '') + '>' + esc(u.nama) + '</option>'; }).join('') + '</select></td><td><div class="aksi-baris"><button class="btn btn-ikon" data-edk="' + k.id + '" title="Edit">' + ikon('nilai') + '</button><a class="btn btn-hantu btn-kecil" href="#/akun">Serahkan ke guru lain</a></div></td></tr>';
          }).join('') + '</tbody></table></div>' : '<div class="kosong">Belum ada kelas di ' + esc(baru) + '. Kembali ke langkah 1 dan centang "Salin kelas", atau tambah kelas.</div>') +
          '<div class="kartu-isi" style="display:flex;justify-content:space-between;border-top:1px solid var(--garis)"><button class="btn" id="nKembali">' + ikon('kiri', 'k') + 'Kembali</button><button class="btn btn-primer" id="n2"' + (kelasBaru.length ? '' : ' disabled') + '>Lanjut ' + ikon('kanan', 'k') + '</button></div></div>';
      } else if (h.langkah === 3) {
        if (!h.kelas || !kelasAsal.some(function (k) { return k.id === h.kelas; })) h.kelas = (kelasAsal[0] || {}).id || '';
        isi = '<div class="kartu"><div class="kartu-kepala"><h3>Langkah 3 · Proses Kenaikan per Kelas</h3><span class="info" style="padding:6px 10px">' + ikon('info', 'k') + 'Keputusan diambil dari raport semester genap</span></div>' +
          '<div class="kartu-isi" style="display:flex;gap:8px;flex-wrap:wrap;border-bottom:1px solid var(--garis)">' + kelasAsal.map(function (k) { return '<button class="chip' + (k.id === h.kelas ? ' aktif' : h.hasil[k.id] ? ' selesai' : '') + '" data-pk="' + k.id + '">' + (h.hasil[k.id] && k.id !== h.kelas ? '✓ ' : '') + esc(k.nama) + '</button>'; }).join('') + '</div><div id="wadahNaik"><div class="kartu-isi">' + App.kerangka() + '</div></div>' +
          '<div class="kartu-isi" style="display:flex;justify-content:space-between;border-top:1px solid var(--garis)"><button class="btn" id="nKembali">' + ikon('kiri', 'k') + 'Kembali</button><button class="btn btn-primer" id="n3">Lanjut ke Konfirmasi ' + ikon('kanan', 'k') + '</button></div></div>';
      } else {
        var tot = { NAIK: 0, TINGGAL: 0, LULUS: 0 }; Object.keys(h.hasil).forEach(function (k) { ['NAIK', 'TINGGAL', 'LULUS'].forEach(function (x) { tot[x] += h.hasil[k][x] || 0; }); });
        var belum = kelasAsal.filter(function (k) { return !h.hasil[k.id]; });
        isi = '<div class="kartu kartu-isi" style="display:flex;flex-direction:column;gap:14px"><h3>Langkah 4 · Konfirmasi</h3><div class="kisi-stat" style="grid-template-columns:repeat(3,minmax(0,1fr))">' +
          '<div class="stat" style="background:var(--hijau-tipis)"><div><small>Naik</small><b>' + tot.NAIK + '</b></div></div><div class="stat" style="background:var(--kuning-tipis)"><div><small>Tinggal Kelas</small><b>' + tot.TINGGAL + '</b></div></div><div class="stat" style="background:var(--biru-tipis)"><div><small>Lulus</small><b>' + tot.LULUS + '</b></div></div></div>' +
          (belum.length ? '<div class="info kuning">' + ikon('peringatan') + '<span>Kelas belum diproses: <b>' + esc(belum.map(function (k) { return k.nama; }).join(', ')) + '</b>. Santrinya tidak akan terdaftar di ' + esc(baru) + '.</span></div>' : '<div class="info hijau">' + ikon('sukses') + '<span>Semua kelas sudah diproses.</span></div>') +
          '<div class="info">' + ikon('info') + '<span>Biodata santri tidak diubah dan tidak perlu diisi ulang. Data, nilai, dan raport ' + esc(asal) + ' tetap bisa dibuka & dicetak ulang lewat pilihan periode di kanan atas.</span></div>' +
          '<div style="display:flex;justify-content:space-between;gap:10px"><button class="btn" id="nKembali">' + ikon('kiri', 'k') + 'Kembali</button><button class="btn btn-primer" id="n4">' + ikon('sukses') + 'Aktifkan TP ' + esc(baru) + ' · Semester 1</button></div></div>';
      }
      ctx.el.innerHTML = html + isi;
      var ke = function (n) { h.langkah = n; Router.tampilkan({ diam: true }); };
      ctx.on('click', '#nKembali', function () { ke(h.langkah - 1); });
      ctx.on('click', '#n1', function (e, btn) {
        h.ta_baru = $('#nTA', ctx.el).value.trim(); h.salinKelas = $('#nSK', ctx.el).checked; h.salinKur = $('#nSKu', ctx.el).checked;
        if (h.ta_baru === asal) { U.toast('Tahun pelajaran baru harus berbeda dengan ' + asal + '.', 'warning'); return; }
        U.sibuk(btn, true);
        T('ta.baru', { ta_baru: h.ta_baru, dari: asal, salinKelas: h.salinKelas, salinKurikulum: h.salinKur }, { lengkap: true }).then(function (r) { U.toast(r.pesan + ' ' + r.data.kelas + ' kelas & ' + r.data.kurikulum + ' kurikulum disalin.'); return App.segarkanBoot(); }).then(function () { ke(2); }).catch(gagal(btn));
      });
      ctx.on('change', '[data-wali]', function (e, t) {
        var k = App.kelas(t.getAttribute('data-wali'));
        T('kelas.simpan', { id: k.id, ta: k.ta, tingkat: k.tingkat, nama: k.nama, wali: t.value, lanjutan: k.lanjutan, aktif: k.aktif }, { lengkap: true }).then(function () { U.toast('Wali ' + k.nama + ' tersimpan.'); App.segarkanBoot(); }).catch(function (er) { U.toast(er.message, 'error'); });
      });
      ctx.on('click', '#nTambahK', function () { modalKelas(null, baru, function (r) { U.toast(r.pesan); App.segarkanBoot().then(function () { Router.tampilkan({ diam: true }); }); }); });
      ctx.on('click', '[data-edk]', function (e, t) { modalKelas(App.kelas(t.getAttribute('data-edk')), baru, function (r) { U.toast(r.pesan); App.segarkanBoot().then(function () { Router.tampilkan({ diam: true }); }); }); });
      ctx.on('click', '#n2', function () { ke(3); });
      ctx.on('click', '#n3', function () { ke(4); });
      ctx.on('click', '[data-pk]', function (e, t) { h.kelas = t.getAttribute('data-pk'); Router.tampilkan({ diam: true }); });
      ctx.on('click', '#n4', function (e, btn) {
        U.konfirmasi({ judul: 'Aktifkan TP ' + baru + '?', pesan: 'Semua pengguna akan bekerja di TP ' + baru + ' Semester 1.', ya: 'Aktifkan', ikon: 'sukses', warna: '' }).then(function (ya) {
          if (!ya) return; U.sibuk(btn, true);
          T('kenaikan.selesai', { ta_baru: baru }, { lengkap: true }).then(function (r) { HST.naik = null; Pil.ta = ''; Pil.smt = ''; Pil.kelas = ''; U.toast(r.pesan); return App.segarkanBoot(); }).then(function () { App.perbaruiPeriode(); Router.ke('#/beranda'); }).catch(gagal(btn));
        });
      });
      if (h.langkah === 3 && h.kelas) {
        var tujuanOpsi = function (pilih) { return '<option value="">— Pilih —</option>' + kelasBaru.map(function (k) { return '<option' + (k.nama === pilih ? ' selected' : '') + '>' + esc(k.nama) + '</option>'; }).join(''); };
        return Q('kenaikan.data', { kelas: h.kelas, ta_baru: baru }, { paksa: true }).then(function (kd) {
          if (ctx.basi()) return;
          var w = $('#wadahNaik', ctx.el); if (!w) return;
          if (!kd.santri.length) { w.innerHTML = '<div class="kosong">Tidak ada santri aktif di kelas ini.</div>'; return; }
          var sudah = kd.santri.every(function (s) { return s.sudah; });
          w.innerHTML = '<div class="kartu-isi" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;border-bottom:1px solid var(--garis)"><span class="chip">Kelas asal: ' + esc(kd.kelas.nama) + ' (' + esc(asal) + ')</span>' + ikon('panah') + '<span>Kelas tujuan bawaan: <b>' + esc(kd.akhir ? 'LULUS' : kd.kelas.lanjutan || '-') + '</b></span>' + (sudah ? '<span class="lencana l-aktif">Sudah diproses — boleh diproses ulang</span>' : '') + '</div>' +
            '<div class="tabel-wrap"><table class="tabel susun"><thead><tr><th>NIS</th><th>Nama Santri</th><th class="kanan">Rank Smt 2</th><th>Keputusan Raport</th><th>Keputusan</th><th>Kelas Tujuan (' + esc(baru) + ')</th></tr></thead><tbody>' + kd.santri.map(function (s) {
              return '<tr data-nis="' + esc(s.nis) + '"><td class="ttb">' + esc(s.nis) + '</td><td class="nama-kuat">' + esc(s.nama) + '</td><td class="kanan ttb">' + s.ranking + '</td><td>' + (s.keputusan_raport ? '<span class="lencana l-' + s.keputusan_raport.toLowerCase() + '">' + esc(s.keputusan_raport) + '</span>' : '<span class="lencana l-merah">Belum diisi</span>') + '</td>' +
                '<td><select class="input" data-aksi style="min-width:130px">' + ['NAIK', 'TINGGAL', 'LULUS'].map(function (x) { return '<option value="' + x + '"' + (x === s.aksi ? ' selected' : '') + '>' + { NAIK: 'Naik', TINGGAL: 'Tinggal Kelas', LULUS: 'Lulus' }[x] + '</option>'; }).join('') + '</select></td>' +
                '<td><select class="input" data-tujuan style="min-width:160px"' + (s.aksi === 'LULUS' ? ' disabled' : '') + '>' + tujuanOpsi(s.tujuan) + '</select></td></tr>';
            }).join('') + '</tbody></table></div><div class="kartu-isi" style="display:flex;justify-content:flex-end"><button class="btn btn-primer" id="prosesKelas">' + ikon('naik') + 'Proses ' + esc(kd.kelas.nama) + '</button></div>';
          ctx.on('change', '[data-aksi]', function (e, t) { var tr = t.closest('tr'), tj = $('[data-tujuan]', tr); tj.disabled = t.value === 'LULUS'; if (t.value === 'TINGGAL') tj.value = kd.kelas.nama; else if (t.value === 'NAIK' && kd.kelas.lanjutan) tj.value = kd.kelas.lanjutan; });
          ctx.on('click', '#prosesKelas', function (e, btn) {
            var kep = $$('tbody tr', w).map(function (tr) { return { nis: tr.getAttribute('data-nis'), aksi: $('[data-aksi]', tr).value, tujuan: $('[data-tujuan]', tr).value }; });
            var kosongTj = kep.filter(function (x) { return x.aksi !== 'LULUS' && !x.tujuan; }).length;
            if (kosongTj) { U.toast(kosongTj + ' santri belum dipilih kelas tujuannya.', 'warning'); return; }
            U.sibuk(btn, true);
            T('kenaikan.proses', { kelas: h.kelas, ta_baru: baru, keputusan: kep }, { lengkap: true }).then(function (r) {
              h.hasil[h.kelas] = r.data; U.toast(r.pesan);
              var idx = kelasAsal.map(function (k) { return k.id; }).indexOf(h.kelas), lanjut = kelasAsal.filter(function (k, i) { return i > idx && !h.hasil[k.id]; })[0];
              if (lanjut) h.kelas = lanjut.id;
              Router.tampilkan({ diam: true });
            }).catch(gagal(btn));
          });
        });
      }
    }
  });

  /* =================================================================== PENGATURAN */
  Router.daftar('pengaturan', {
    judul: 'Pengaturan', peran: 'ADMIN', kerangka: 'tabel',
    render: function (ctx) {
      var b = Sesi.boot, s = b.pengaturan;
      var f = function (k, label, ph, kls) { return '<div class="isian ' + (kls || '') + '"><label for="p_' + k + '">' + label + '</label><input id="p_' + k + '" data-k="' + k + '" value="' + esc(s[k] || '') + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + (/_ar$|judul_/.test(k) ? ' class="arab" dir="rtl"' : '') + '></div>'; };
      ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Pengaturan Lembaga & Semester</h1><p>Kop raport, penandatangan, periode aktif, teks keterangan kenaikan, dan format cetak.</p></div></div>' +
        '<div class="atur-kisi"><div style="display:flex;flex-direction:column;gap:16px;min-width:0">' +
        '<div class="kartu"><div class="kartu-kepala"><h3>Kop Raport</h3></div><div class="kartu-isi kop-kisi"><div class="kop-logo"><div class="logo-kotak"><img src="' + esc(App.logoUrl()) + '" alt="Logo kop"></div><label class="btn btn-kecil" style="cursor:pointer">' + ikon('unggah', 'k') + 'Ganti Logo<input type="file" id="fileLogo" accept="image/png,image/jpeg,image/webp" hidden></label>' + (App.logoKustom() ? '<button class="btn btn-hantu btn-kecil" id="logoBawaan">Pakai logo bawaan</button>' : '<small class="redup kecil" style="text-align:center">Logo bawaan madrasah</small>') + '<small class="redup kecil" style="text-align:center">Dipakai di kop raport dan ikon aplikasi. PNG/JPG, latar putih/transparan.</small></div>' +
        '<div style="display:flex;flex-direction:column;gap:12px">' + f('nama_yayasan', 'Nama Yayasan') + '<div class="kisi-2 kisi-hp" style="grid-template-columns:2fr 1fr">' + f('nama_madrasah', 'Nama Madrasah') + f('status_madrasah', 'Status') + '</div>' + f('alamat', 'Alamat') + '</div></div></div>' +
        '<div class="kartu"><div class="kartu-kepala"><h3>Penandatangan & Tanggal</h3></div><div class="kartu-isi kisi-3">' + f('kepala_madrasah', 'Kepala Madrasah') + f('tempat_raport', 'Tempat Raport') + '<div class="isian"><label>Tanggal Raport</label><input type="date" data-k="tanggal_raport" value="' + esc(s.tanggal_raport || '') + '"><small class="redup kecil">Kosong = tanggal hari cetak</small></div></div></div>' +
        '<div class="kartu"><div class="kartu-kepala"><h3>Periode Aktif</h3></div><div class="kartu-isi" style="display:flex;flex-direction:column;gap:14px"><div style="display:flex;gap:14px;flex-wrap:wrap;align-items:flex-end"><div class="isian"><label>Tahun Pelajaran</label><input readonly value="' + esc(b.ta) + '" style="width:150px"></div><div class="isian"><label>Semester Aktif</label><span class="lencana l-aktif" style="height:40px;padding:0 14px">' + (b.smt === '2' ? '2 (Genap)' : '1 (Ganjil)') + '</span></div>' +
        (b.smt === '1' ? '<button class="btn btn-primer" id="pGenap">' + ikon('serah') + 'Pindah ke Semester Genap</button>' : '<button class="btn" id="pGanjil">Kembali ke Semester Ganjil</button>') + '<a class="btn btn-hantu" href="#/kenaikan">Tahun pelajaran baru → Kenaikan Kelas</a></div>' +
        '<div style="display:flex;flex-direction:column;gap:10px;border-top:1px solid var(--garis);padding-top:14px"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><b>Daftar Tahun Pelajaran</b><button class="btn btn-kecil" id="taTambah">' + ikon('tambah', 'k') + 'Tambah Tahun Pelajaran</button></div>' +
        '<div class="tabel-wrap"><table class="tabel susun" id="tabelTA"><thead><tr><th>Tahun Pelajaran</th><th class="kanan">Kelas</th><th>Status</th><th class="kanan">Aksi</th></tr></thead><tbody>' + b.daftarTA.map(function (t) { var n = b.kelas.filter(function (k) { return k.ta === t; }).length, aktif = t === b.ta; return '<tr><td class="nama-kuat">' + esc(t) + '</td><td class="kanan ttb">' + n + '</td><td>' + (aktif ? '<span class="lencana l-aktif">Aktif · Smt ' + b.smt + '</span>' : (t > b.ta ? '<span class="lencana">Disiapkan</span>' : '<span class="lencana">Arsip</span>')) + '</td><td class="kanan"><div class="aksi-baris" style="justify-content:flex-end">' + (aktif ? '' : '<button class="btn btn-kecil" data-ta-aktif="' + esc(t) + '">Jadikan Aktif</button>' + (n ? '' : '<button class="btn btn-ikon bahaya" title="Hapus" aria-label="Hapus ' + esc(t) + '" data-ta-hapus="' + esc(t) + '">' + ikon('tutup') + '</button>')) + '</div></td></tr>'; }).join('') + '</tbody></table></div></div>' +
        '<div class="kisi-2">' + f('judul_smt1', 'Judul Ujian Semester 1 (Arab)') + f('judul_smt2', 'Judul Ujian Semester 2 (Arab)') + '</div></div></div>' +
        '<div class="kartu"><div class="kartu-kepala"><h3>Teks Keterangan Kenaikan (Raport Genap)</h3></div><div class="kartu-isi kisi-2">' + f('teks_naik', 'Naik (Latin)') + f('teks_naik_ar', 'Naik (Arab)') + f('teks_tinggal', 'Tinggal (Latin)') + f('teks_tinggal_ar', 'Tinggal (Arab)') + f('teks_lulus', 'Lulus (Latin)') + f('teks_lulus_ar', 'Lulus (Arab)') + '</div></div>' +
        '<div class="kartu"><div class="kartu-kepala"><h3>Cetak</h3></div><div class="kartu-isi kisi-2"><div class="isian"><label>Ukuran kertas bawaan</label><div class="pilihan"><label><input type="radio" name="kertas" data-k="kertas" value="A4"' + (s.kertas !== 'F4' ? ' checked' : '') + '> A4 (210×297 mm)</label><label><input type="radio" name="kertas" data-k="kertas" value="F4"' + (s.kertas === 'F4' ? ' checked' : '') + '> F4 / Folio (215×330 mm)</label></div></div>' +
        '<div class="isian"><label>QR verifikasi di raport final</label><div class="pilihan"><label><input type="radio" name="qr" data-k="tampilkan_qr" value="ya"' + (s.tampilkan_qr !== 'tidak' ? ' checked' : '') + '> Tampilkan</label><label><input type="radio" name="qr" data-k="tampilkan_qr" value="tidak"' + (s.tampilkan_qr === 'tidak' ? ' checked' : '') + '> Sembunyikan</label></div></div></div></div>' +
        '<div class="kartu"><div class="kartu-kepala"><h3>Impor Data dari Aplikasi/Spreadsheet Lama</h3><span class="lencana">Hanya dibaca</span></div><div class="kartu-isi" style="display:flex;flex-direction:column;gap:12px"><p class="redup" style="margin:0">Pindahkan biodata santri dari spreadsheet lama (mis. Buku Induk atau rekap Excel di Google Drive). Kolom dikenali dari judulnya (NIS, Nama, L/P, Kelas, Nama Ayah, …). Aman diulang: NIS yang sudah ada dilewati.</p>' +
        '<div class="isian"><label>URL / ID spreadsheet lama</label><input id="migSumber" placeholder="https://docs.google.com/spreadsheets/d/…"></div><label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" id="migTimpa"> Timpa biodata santri yang NIS-nya sudah ada</label>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="migPindai">' + ikon('cari', 'k') + 'Pindai (tanpa menyimpan)</button><button class="btn btn-primer" id="migJalan" disabled>' + ikon('unduh', 'k') + 'Jalankan Impor</button></div><div id="migHasil"></div></div></div>' +
        '</div><div class="atur-samping"><div class="kartu"><div class="kartu-kepala"><h3>Pratinjau Kop Raport</h3><span class="lencana l-aktif">Langsung</span></div><div class="kartu-isi"><div id="pratKop" style="border:1px solid var(--garis);border-radius:8px;padding:12px;background:#fff;color:#000;font-family:\'Times New Roman\',serif;text-align:center"></div></div></div>' +
        '<div class="kartu kartu-isi" style="display:flex;flex-direction:column;gap:10px"><b>Pemeliharaan</b><span class="redup kecil">Versi server: ' + esc(API.versiServer || '-') + ' · respons terakhir ' + API.lastMs + ' ms</span><button class="btn" id="pSegar">' + ikon('segar', 'k') + 'Muat ulang semua data dari server</button><span class="redup kecil">Pakai bila Anda baru mengedit langsung di Google Sheets (jalankan juga <code>bersihkanCache</code> di Apps Script).</span></div>' +
        '<button class="btn btn-primer btn-lebar" id="pSimpan" disabled>' + ikon('simpan') + 'Simpan Pengaturan</button></div></div>';
      var kotor = false, nilai = function () { var o = {}; $$('[data-k]', ctx.el).forEach(function (x) { if (x.type === 'radio') { if (x.checked) o[x.getAttribute('data-k')] = x.value; } else o[x.getAttribute('data-k')] = x.value; }); return o; };
      var prat = function () { var v = nilai(); $('#pratKop', ctx.el).innerHTML = '<div style="display:grid;grid-template-columns:46px minmax(0,1fr) 46px;align-items:center;gap:6px;border-bottom:3px double #000;padding-bottom:6px"><img src="' + esc(App.logoUrl()) + '" alt="" style="width:46px;height:46px;object-fit:contain"><div><div style="font-weight:700;font-size:11px">' + esc(v.nama_yayasan) + '</div><div style="font-weight:700;font-size:14px">' + esc(v.nama_madrasah) + '</div><div style="font-weight:700;font-size:10px">STATUS : ' + esc(v.status_madrasah) + '</div><div style="font-size:9px;font-weight:700">' + esc(v.alamat) + '</div></div><span></span></div><div style="font-weight:700;margin-top:8px">LAPORAN HASIL BELAJAR</div><div class="arab" style="font-size:15px">' + esc(v.judul_smt1) + '</div><div style="font-size:10px;margin-top:6px;text-align:right">' + esc(v.tempat_raport) + ', ' + esc(U.tanggal(v.tanggal_raport || U.hariIni())) + '<br>Kepala Madrasah<br><br><b><u>' + esc(v.kepala_madrasah) + '</u></b></div>'; };
      prat();
      Router.penjaga = { kotor: function () { return kotor; } };
      ctx.on('input', '[data-k]', function () { kotor = true; $('#pSimpan', ctx.el).disabled = false; prat(); });
      ctx.on('change', '[data-k]', function () { kotor = true; $('#pSimpan', ctx.el).disabled = false; prat(); });
      ctx.on('click', '#pSimpan', function (e, btn) { U.sibuk(btn, true); T('pengaturan.simpan', { data: nilai() }, { lengkap: true }).then(function (r) { kotor = false; sesudahTulis(r.pesan); }).catch(gagal(btn)); });
      ctx.on('click', '#taTambah', function () { modalTambahTA(); });
      ctx.on('click', '#logoBawaan', function (e, t) { U.sibuk(t, true); T('pengaturan.logo', { hapus: true }, { lengkap: true }).then(function (r) { return sesudahTulis(r.pesan); }).catch(gagal(t)); });
      ctx.on('click', '[data-ta-aktif]', function (e, t) { aktifkanTA(t.getAttribute('data-ta-aktif'), t); });
      ctx.on('click', '[data-ta-hapus]', function (e, t) { hapusTA(t.getAttribute('data-ta-hapus'), t); });
      ctx.on('click', '#pGenap', function (e, t) { gantiSemester('2', t); });
      ctx.on('click', '#pGanjil', function (e, t) { gantiSemester('1', t); });
      ctx.on('click', '#pSegar', function (e, t) { U.sibuk(t, true); Data.hapusSemua(); App.segarkanBoot().then(function () { U.toast('Data dimuat ulang dari server.'); Router.muatUlang(); }).catch(gagal(t)); });
      ctx.on('change', '#fileLogo', function (e, inp) {
        var file = inp.files[0]; if (!file) return;
        var rd = new FileReader();
        rd.onload = function () {
          var img = new Image();
          img.onload = function () {
            /* berkas asli (≤ 600 px, PNG) untuk arsip Drive + salinan kop JPEG kecil (latar putih) untuk tampilan & cetak */
            var gambar = function (maks, tipe, mutu) {
              var sk = Math.min(1, maks / Math.max(img.width, img.height)), cv = document.createElement('canvas');
              cv.width = Math.max(1, Math.round(img.width * sk)); cv.height = Math.max(1, Math.round(img.height * sk));
              var c2 = cv.getContext('2d'); if (tipe === 'image/jpeg') { c2.fillStyle = '#fff'; c2.fillRect(0, 0, cv.width, cv.height); }
              c2.imageSmoothingQuality = 'high'; c2.drawImage(img, 0, 0, cv.width, cv.height); return cv.toDataURL(tipe, mutu);
            };
            var kop = '', ukuran = [360, 320, 280, 240, 200], mutu = [0.9, 0.85, 0.8];
            for (var a = 0; a < ukuran.length && !kop; a++) for (var q = 0; q < mutu.length && !kop; q++) { var d = gambar(ukuran[a], 'image/jpeg', mutu[q]); if (d.length <= 44000) kop = d; }
            if (!kop) { U.toast('Gambar logo terlalu rumit. Coba gambar lain.', 'error'); return; }
            var kotak = $('.logo-kotak img', ctx.el); if (kotak) kotak.src = kop;
            U.toast('Mengunggah logo…', 'info');
            T('pengaturan.logo', { dataUrl: gambar(600, 'image/png'), kop: kop }, { lengkap: true }).then(function (r) { return sesudahTulis(r.pesan); }).catch(function (er) { U.toast(er.message, 'error'); });
          };
          img.src = rd.result;
        };
        rd.readAsDataURL(file);
      });
      var mig = function (dry, btn) {
        var src = $('#migSumber', ctx.el).value.trim(); if (!src) { U.toast('Tempel URL spreadsheet lama.', 'warning'); return; }
        U.sibuk(btn, true);
        T('migrasi.impor', { sumber: src, dryRun: dry, timpa: $('#migTimpa', ctx.el).checked }).then(function (h) {
          U.sibuk(btn, false);
          $('#migHasil', ctx.el).innerHTML = '<div class="label">' + (dry ? 'Hasil pindai (belum disimpan)' : 'Impor selesai') + ' · ' + esc(h.sumber) + '</div><div class="redup kecil">Kolom dikenali: ' + esc(h.kolom.join(', ')) + '</div>' +
            '<table class="tabel" style="margin-top:6px"><thead><tr><th>Data</th><th class="kanan">Ditambah</th><th class="kanan">Diperbarui</th><th class="kanan">Dilewati</th></tr></thead><tbody><tr><td>Santri</td><td class="kanan ttb">' + h.tambah + '</td><td class="kanan ttb">' + h.ubah + '</td><td class="kanan ttb">' + h.lewati + '</td></tr></tbody></table>' +
            (h.peringatan.length ? '<div class="info kuning" style="margin-top:8px">' + ikon('peringatan') + '<span>' + h.peringatan.slice(0, 10).map(esc).join('<br>') + '</span></div>' : '');
          $('#migJalan', ctx.el).disabled = !dry || !(h.tambah + h.ubah);
          if (!dry) U.toast('Impor selesai: ' + h.tambah + ' ditambah.');
        }).catch(gagal(btn));
      };
      ctx.on('click', '#migPindai', function (e, t) { mig(true, t); });
      ctx.on('click', '#migJalan', function (e, t) { U.konfirmasi({ judul: 'Jalankan impor?', pesan: 'Biodata santri dari spreadsheet lama akan ditambahkan. Spreadsheet lama tidak diubah.', ya: 'Jalankan' }).then(function (ya) { if (ya) mig(false, t); }); });
    }
  });

  /* =================================================================== LOG AKTIVITAS */
  var WARNA_AKSI = { 'Serah Terima': 'l-ungu', 'Kunci Nilai': 'l-kunci', 'Buka Kunci': 'l-kunci', 'Simpan Nilai': 'l-aktif', 'Nonaktifkan Santri': '', 'Reset PIN': 'l-terbuka', 'Kenaikan Kelas': 'l-biru', 'Login Dikunci': 'l-merah' };
  Router.daftar('log', {
    judul: 'Log Aktivitas', peran: 'ADMIN', kerangka: 'tabel',
    muat: function () { var h = HST.log || {}; return [['log.list', { dari: h.dari || '', sampai: h.sampai || '', pengguna: h.pengguna || '', aksi: h.aksi || '' }]]; },
    render: function (ctx) {
      var h = HST.log = HST.log || { dari: '', sampai: '', pengguna: '', aksi: '', cari: '' };
      var p = { dari: h.dari, sampai: h.sampai, pengguna: h.pengguna, aksi: h.aksi };
      return Q('log.list', p).then(function (log) {
        if (ctx.basi()) return;
        var aksiList = Object.keys(WARNA_AKSI).concat(['Login', 'Simpan Nilai', 'Tambah Santri', 'Ubah Santri', 'Impor Santri', 'Aktifkan Santri', 'Ubah Kelas', 'Tambah Kelas', 'Ubah Kurikulum', 'Ubah Pengaturan', 'Ganti Semester', 'Tambah Akun', 'Ubah Akun', 'Ganti PIN', 'Tahun Pelajaran Baru', 'Impor Data Lama']).filter(function (x, i, a) { return a.indexOf(x) === i; }).sort();
        ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Log Aktivitas</h1><p>Menampilkan ' + log.length + ' aktivitas terbaru' + (log.length >= 300 ? ' (maks. 300)' : '') + '.</p></div></div>' +
          '<div class="kartu"><div class="saring"><div class="isian" style="flex:1 1 150px"><label>Dari</label><input type="date" id="lgDari" value="' + esc(h.dari) + '"></div><div class="isian" style="flex:1 1 150px"><label>Sampai</label><input type="date" id="lgSampai" value="' + esc(h.sampai) + '"></div>' +
          '<div class="isian"><label>Pengguna</label><select id="lgUser"><option value="">Semua pengguna</option>' + Sesi.boot.pengguna.map(function (u) { return '<option' + (u.nama === h.pengguna ? ' selected' : '') + '>' + esc(u.nama) + '</option>'; }).join('') + '</select></div>' +
          '<div class="isian"><label>Aksi</label><select id="lgAksi"><option value="">Semua aksi</option>' + aksiList.map(function (a) { return '<option' + (a === h.aksi ? ' selected' : '') + '>' + esc(a) + '</option>'; }).join('') + '</select></div></div></div>' +
          '<div class="kartu">' + (log.length ? '<div class="tabel-wrap"><table class="tabel susun ringkas"><thead><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th><th class="hp-judul">Keterangan</th></tr></thead><tbody>' + log.map(function (l) {
            return '<tr><td class="ttb" style="white-space:nowrap">' + esc(U.tanggal(l.waktu)) + ' ' + esc(String(l.waktu).slice(11, 16)) + '</td><td>' + esc(l.pengguna) + '</td><td><span class="lencana ' + (WARNA_AKSI[l.aksi] || '') + '">' + esc(l.aksi) + '</span></td><td>' + esc(l.keterangan) + '</td></tr>';
          }).join('') + '</tbody></table></div>' : UI.kosong('log', 'Belum ada aktivitas', 'Tidak ada aktivitas pada saringan ini.')) + '</div>';
        var ganti = function () { h.dari = $('#lgDari', ctx.el).value; h.sampai = $('#lgSampai', ctx.el).value; h.pengguna = $('#lgUser', ctx.el).value; h.aksi = $('#lgAksi', ctx.el).value; Router.tampilkan({ redup: true }); };
        ctx.on('change', '#lgDari, #lgSampai, #lgUser, #lgAksi', ganti);
      });
    }
  });
})();
