window.__F2B_RUN_SOL30 = function() {
/* FOOD2BIZ · sol30.js — công cụ giải pháp theo biên bản 16/12/2026
   - [data-th30]    phiếu theo dõi nhập thử (tạp hóa)
   - [data-shelf30] xếp một kệ nhiều nguồn hàng (siêu thị mini, cửa hàng nhập khẩu)
   - [data-nk30]    hai lối cửa hàng nhập khẩu (A: chuẩn hóa · B: gu riêng)
   - [data-cost30]  định lượng theo mẻ + giá vốn tự nhập giá (HORECA)
   Không có giá FOOD2BIZ trong file này. Số đo bao bì là kích thước tham khảo cho tới khi nhà cung cấp xác nhận. */
(function () {
  'use strict';
  var D = window.FUDII || { P: [] }, P = D.P || [], BY = {};
  P.forEach(function (p) { BY[p.id] = p; });
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return [].slice.call((el || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var nf = function (n, d) { if (n == null || isNaN(n)) return '—'; return Number(n).toLocaleString('vi-VN', { maximumFractionDigits: d == null ? 0 : d }); };
  var num = function (v) { if (v == null) return NaN; v = String(v).replace(/[^\d-]/g, ''); return v === '' ? NaN : Number(v); };
  var numd = function (v) { if (v == null) return NaN; v = String(v).trim().replace(/\s/g, '').replace(',', '.'); return v === '' ? NaN : Number(v); };
  var store = {
    get: function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };
  var ROOT = document.body.hasAttribute('data-root') ? document.body.getAttribute('data-root') : (String(window.__PATH || '').indexOf('/') > 0 ? '../' : '');
  var toast = function (m) { if (window.F && F.toast) F.toast(esc(m), 'check'); };
  var addQ = function (id, q) { if (window.F && F.addQ) F.addQ(id, q || 1); };
  var coName = function (co) { return co === 'PKG' ? 'Phát Kiến Gia' : co === 'DT' ? 'Đồng Thắng' : ''; };
  var img = function (p) { return p && p.img ? ROOT + p.img : ''; };
  var pic = function (p) { return p && p.img ? '<img src="' + ROOT + p.img + '" alt="" loading="lazy">' : '<span class="s30-noimg" aria-hidden="true"></span>'; };

  /* ---------- 1. Phiếu theo dõi nhập thử (tạp hóa) ---------- */
  function th30(root) {
    var K = 'f2b_th30', rows = store.get(K) || [{ n: '', in: '', s2: '', s4: '' }];
    var hi = Number(root.getAttribute('data-hi') || 70), lo = Number(root.getAttribute('data-lo') || 30);
    function verdict(r) {
      var a = num(r.in), s = num(r.s4); if (isNaN(s)) s = num(r.s2);
      if (!(a > 0) || isNaN(s)) return ['', 'Ghi số nhập và số đã bán để xem gợi ý'];
      var pct = Math.min(100, s / a * 100);
      if (pct >= hi) return ['ok', 'Đã bán ' + nf(pct) + '% · Nhập tiếp, giữ lượng tương tự lần thử'];
      if (pct >= lo) return ['mid', 'Đã bán ' + nf(pct) + '% · Theo dõi thêm, chưa nhập thêm'];
      return ['stop', 'Đã bán ' + nf(pct) + '% · Dừng nhập, đưa hàng còn lại ra gần quầy'];
    }
    function draw() {
      root.innerHTML = '<div class="s30-tw"><table class="s30-tt"><thead><tr><th>Món thử</th><th>Số nhập</th><th>Đã bán sau 2 tuần</th><th>Đã bán sau 4 tuần</th><th>Gợi ý</th><th></th></tr></thead><tbody>' +
        rows.map(function (r, i) {
          var v = verdict(r);
          return '<tr data-i="' + i + '"><td data-l="Món thử"><input data-k="n" value="' + esc(r.n) + '" placeholder="VD: cá mòi lon nhỏ"></td>' +
            '<td data-l="Số nhập"><input data-k="in" inputmode="numeric" value="' + esc(r.in) + '" placeholder="12"></td>' +
            '<td data-l="Bán sau 2 tuần"><input data-k="s2" inputmode="numeric" value="' + esc(r.s2) + '" placeholder="—"></td>' +
            '<td data-l="Bán sau 4 tuần"><input data-k="s4" inputmode="numeric" value="' + esc(r.s4) + '" placeholder="—"></td>' +
            '<td data-l="Gợi ý" class="s30-v ' + v[0] + '">' + esc(v[1]) + '</td>' +
            '<td><button type="button" class="s30-x" data-del aria-label="Xóa dòng">×</button></td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<div class="s30-ta"><button type="button" class="s30-b s30-b-o" data-addrow>+ Thêm món thử</button>' +
        '<p class="s30-note">Ngưỡng đang dùng: bán từ ' + hi + '% số nhập trở lên thì nhập tiếp, dưới ' + lo + '% thì dừng. Phiếu chỉ lưu trên máy này.</p></div>';
    }
    root.addEventListener('input', function (e) {
      var t = e.target, tr = t.closest('tr'); if (!tr || !t.dataset.k) return;
      rows[+tr.dataset.i][t.dataset.k] = t.value; store.set(K, rows);
      var v = verdict(rows[+tr.dataset.i]), c = $('.s30-v', tr); c.className = 's30-v ' + v[0]; c.textContent = v[1];
    });
    root.addEventListener('click', function (e) {
      if (e.target.closest('[data-addrow]')) { rows.push({ n: '', in: '', s2: '', s4: '' }); store.set(K, rows); draw(); }
      var d = e.target.closest('[data-del]'); if (d) { rows.splice(+d.closest('tr').dataset.i, 1); if (!rows.length) rows.push({ n: '', in: '', s2: '', s4: '' }); store.set(K, rows); draw(); }
    });
    draw();
  }

  /* ---------- 2. Xếp một kệ ---------- */
  var REP = {
    'lon-nho': ['Lon nhỏ 85–185 g (cá, pate)', 8.5, 8.5, 4.5],
    'lon-cn-nho': ['Lon chữ nhật nhỏ (thịt hộp 200 g)', 9.5, 5.5, 6],
    'lon-cn': ['Lon chữ nhật (thịt hộp 340 g)', 10.5, 6, 8.5],
    'lon-tron': ['Lon tròn 400–425 g (bắp, đậu, nước cốt)', 7.5, 7.5, 11],
    'lon-tron-lon': ['Lon tròn 565–850 g (trái cây ngâm)', 8.5, 8.5, 11.5],
    'lon-nuoc': ['Lon nước 330 ml', 6.6, 6.6, 12.2],
    'hop-giay-1l': ['Hộp giấy 1 L', 9.5, 6.5, 20],
    'hop-giay-nho': ['Hộp giấy 180–250 ml', 5, 4, 11],
    'chai-1l': ['Chai 1 L (dầu, nước chấm)', 8, 8, 29],
    'chai-500': ['Chai 250–750 ml', 6.5, 6.5, 22],
    'hu-nho': ['Hũ 250–460 g (mứt, bơ đậu, xốt)', 7.5, 7.5, 12],
    'hu-lon': ['Hũ, lon lớn từ 1 kg', 11, 11, 16],
    'goi-mi-y': ['Gói mì Ý 500 g (dựng đứng)', 7, 4, 27],
    'goi-banh': ['Bánh gói (dựng đứng)', 14, 5, 20],
    'hop-banh': ['Bánh hộp', 20, 7, 25],
    'keo-goi': ['Kẹo gói', 15, 5, 22],
    'keo-hop': ['Kẹo hộp', 10, 6, 14],
    'snack': ['Snack gói', 16, 7, 24],
    'sua-hop': ['Sữa hộp giấy 180 ml', 6.3, 4, 10.8],
    'sua-loc': ['Lốc 4 hộp sữa 180 ml', 12.6, 8, 10.8],
    'sua-1l': ['Sữa hộp giấy 1 L', 9.5, 6.5, 20],
    'sua-bot': ['Lon sữa bột 800–900 g', 12.7, 12.7, 17],
    'nuoc-500': ['Chai nước 330–500 ml', 6.5, 6.5, 21],
    'nuoc-15': ['Chai nước 1,5 L', 9, 9, 32],
    'mi-goi': ['Gói mì ăn liền (dựng đứng)', 13, 4, 18],
    'mi-ly': ['Ly, tô mì ăn liền', 9.5, 9.5, 10.5],
    'hat-nem': ['Gói hạt nêm, bột ngọt 400 g', 16, 5, 24],
    'nuoc-mam': ['Chai nước mắm, nước tương 500–750 ml', 7, 7, 27],
    'dau-an': ['Chai dầu ăn 1 L', 9, 6, 31],
    'duong': ['Túi đường, bột 1 kg', 13, 8, 22],
    'gao': ['Túi gạo 2 kg', 18, 9, 30],
    'pizza': ['Hộp pizza đông lạnh (cần tủ đông)', 27, 3.5, 27]
  };
  var GROUP_OF = { nuocep: 'nuoc', phache: 'nuoc', thit: 'dohop', haisan: 'dohop', rau: 'dohop', cotdua: 'dohop', traicay: 'dohop', pasta: 'kho', pizza: 'kho', spread: 'ngot', xot: 'giavi', xotmy: 'giavi', dau: 'dau' };
  var GROUPS_ALL = [['sua', 'Sữa', 'sua-hop'], ['nuoc', 'Nước giải khát', 'nuoc-500'], ['banh', 'Bánh', 'goi-banh'], ['keo', 'Kẹo', 'keo-goi'], ['snack', 'Snack', 'snack'], ['kho', 'Mì, thực phẩm khô', 'mi-goi'], ['dohop', 'Đồ hộp', 'lon-tron'], ['giavi', 'Gia vị, nước chấm, xốt', 'nuoc-mam'], ['dau', 'Dầu ăn', 'dau-an'], ['ngot', 'Bơ, mứt, đồ phết', 'hu-nho'], ['hangkho', 'Gạo, đường, bột', 'duong'], ['qua', 'Quà biếu, hộp quà', 'hop-banh']];
  var GA = {}; GROUPS_ALL.forEach(function (g) { GA[g[0]] = g; });
  var GROUPS0 = [];
  function repOf(p) {
    var n = p.n, q = p.qc || '';
    if (p.c === 'pizza') return 'pizza';
    if (/Nước Ép|Nước Dừa/i.test(n)) return /(180|200|250) ml/i.test(n) ? 'hop-giay-nho' : 'hop-giay-1l';
    if (/Dầu|Giấm/i.test(n)) return /1 L/.test(n) ? 'chai-1l' : 'chai-500';
    if (/Nước Cốt Dừa/i.test(n)) return /1 L/.test(n) ? 'hop-giay-1l' : /(165|250) ml/.test(n) ? 'lon-nho' : 'lon-tron';
    if (/Cá Ngừ|Pate/i.test(n)) return 'lon-nho';
    if (/Mì |Nui /i.test(n) && /Gói/i.test(q)) return 'goi-mi-y';
    if (/(1,13 kg|1,2 kg|2,95 kg|1 kg|5400 g|900 g)/.test(n)) return 'hu-lon';
    if (p.c === 'thit') return /(198|200) g/.test(n) ? 'lon-cn-nho' : /(340|300|454) g/.test(n) ? 'lon-cn' : 'lon-tron-lon';
    if (p.c === 'traicay') return 'lon-tron-lon';
    if (p.c === 'rau') return 'lon-tron';
    if (/Kẹo/i.test(n)) return 'keo-hop';
    if (/Túi/i.test(q)) return 'hop-giay-nho';
    if (/Chai/i.test(q)) return 'chai-500';
    return 'hu-nho';
  }
  function short(n, m) { n = String(n || ''); m = m || 34; return n.length > m ? n.slice(0, m - 1) + '…' : n; }
  function fb(id, f, t, g) { var p = BY[id]; if (!p) return null; var r = REP[repOf(p)]; return { src: 'fb', ref: id, n: p.n, g: g || GROUP_OF[p.c] || 'kho', t: t, f: f, w: r[1], d: r[2], h: r[3], ds: 'ref', rk: repOf(p) }; }
  function rp(k, n, f, t, g) { var r = REP[k]; return { src: 'rep', ref: k, n: n || r[0], g: g, t: t, f: f, w: r[1], d: r[2], h: r[3], ds: 'ref', rk: k }; }
  function own(n, w, d, h, f, t, g) { return { src: 'own', n: n, g: g, t: t, f: f, w: w, d: d, h: h, ds: 'own' }; }
  var PRESETS = {
    'ngot-tiem': function () {
      var it = [], bg = ['Bánh quy bơ', 'Bánh quy socola', 'Bánh xốp kem', 'Bánh gạo', 'Bánh quế', 'Bánh que', 'Bánh mì que', 'Bánh bông lan', 'Bánh trứng', 'Bánh cracker', 'Bánh quy dừa', 'Bánh quy mè', 'Bánh đậu xanh', 'Bánh pía'];
      var bh = ['Bánh quy bơ', 'Bánh xốp', 'Bánh cracker', 'Bánh nhân kem', 'Bánh quy thập cẩm', 'Bánh trứng'];
      ['Kẹo mềm trái cây', 'Kẹo dẻo', 'Kẹo cứng bạc hà', 'Kẹo sữa'].forEach(function (n) { it.push(rp('keo-goi', n + ' (gói)', 1, 0, 'ngot')); });
      ['Kẹo bạc hà', 'Kẹo socola', 'Kẹo trái cây'].forEach(function (n) { it.push(rp('keo-hop', n + ' (hộp)', 1, 0, 'ngot')); });
      it.push(own('Kẹo hộp quà Tết (hộp cao)', 12, 8, 30, 1, 0, 'qua'));
      bg.forEach(function (n, i) { it.push(rp('goi-banh', n + ' (gói)', i < 3 || (i > 6 && i < 9) ? 2 : 1, i < 7 ? 1 : 2, 'ngot')); });
      bh.forEach(function (n, i) { it.push(rp('hop-banh', n + ' (hộp)', i < 2 ? 2 : 1, 3, 'ngot')); });
      it.forEach(function (x) { x.g = /hộp quà/.test(x.n) ? 'qua' : /^Kẹo/.test(x.n) ? 'keo' : 'banh'; });
      return { name: 'Kệ đồ ngọt: 20 mã bánh, 7 mã kẹo · kệ 2 m × 4 tầng, sâu 0,5 m', W: 200, D: 50, T: [28, 28, 28, 32], G: [['banh', 'Bánh'], ['keo', 'Kẹo'], ['qua', 'Quà biếu, hộp quà']], items: it, note: 'Bộ thử 1: chỉ có hàng của tiệm, chưa có mã FOOD2BIZ; thêm một hộp quà cao để xem công cụ báo món không vừa. Số đo kệ là số ví dụ, hãy đo lại kệ của anh/chị.' };
    },
    'kho-pha': function () {
      var it = [fb('8852021210010', 3, 0), fb('5762385062022', 2, 0), fb('8852021707923', 2, 0), own('Mì ly của tiệm', 9.5, 9.5, 10.5, 4, 0, 'kho'), own('Nước tương chai 500 ml của tiệm', 6.5, 6.5, 22, 2, 0, 'giavi'),
        fb('5762385161237', 3, 1), fb('037600596626', 2, 1), fb('072810203308', 2, 1), own('Dầu ăn 1 L của tiệm', 9, 6, 31, 2, 1, 'giavi'),
        fb('016229001711', 2, 2), fb('9310155008433', 3, 2), fb('9556191070106', 2, 2), own('Bột mì 1 kg của tiệm', 12, 7, 22, 3, 2, 'kho'), own('Đường 1 kg của tiệm', 13, 8, 22, 3, 2, 'kho'),
        fb('80053835', 2, 3), own('Gạo túi 2 kg của tiệm', 18, 9, 30, 3, 3, 'kho')];
      return { name: 'Kệ hàng khô pha nguồn: mã FOOD2BIZ và hàng của tiệm', W: 120, D: 30, T: [24, 26, 30, 34], G: GROUPS0, items: it.filter(Boolean), note: 'Bộ thử 2: pha mã Phát Kiến Gia, Đồng Thắng với hàng tiệm đang có. Có sẵn một món quá cao và một tầng thiếu chiều ngang để xem cách công cụ báo.' };
    },
    'nk-chuan': function () {
      var it = [fb('5762385161237', 2, 1), fb('037600596626', 2, 1), fb('5762385061223', 2, 1), fb('8852021210010', 3, 0), fb('5762385062022', 2, 0),
        fb('9310155008433', 3, 2), fb('9556191070106', 2, 2), own('Xốt cà chua của tiệm', 7, 7, 16, 2, 2, 'giavi'),
        fb('80053835', 2, 3), fb('80357711', 1, 3), own('Nước tương Nhật của tiệm', 6.5, 6.5, 22, 2, 3, 'giavi'),
        fb('051500241912', 2, 0), fb('051500000953', 2, 0)];
      return { name: 'Lối A · Kệ đồ khô chia nhóm rõ ràng', W: 120, D: 30, T: [24, 26, 30, 34], G: GROUPS0, items: it.filter(Boolean), note: 'Hồ sơ minh họa: cửa hàng 45 m² muốn bán như siêu thị nhỏ. Mỗi tầng một nhóm, hàng hay mua đặt ở tầng giữa.' };
    },
    'nk-thai': function () {
      var it = [fb('016229001711', 3, 1, 'thai'), fb('016229906221', 2, 1, 'thai'), fb('8850813507010', 2, 3, 'thai'), fb('8852021330039', 2, 0, 'thai'), fb('8852021330053', 2, 0, 'thai'), fb('8852021330077', 2, 0, 'thai'),
        own('Sốt cà ri Thái của tiệm (gói)', 12, 3, 16, 3, 0, 'thai'), fb('016229000561', 2, 2, 'bo'), fb('016229000554', 2, 2, 'bo'), fb('8850035220339', 2, 2, 'bo'),
        own('Gạo thơm Thái túi 1 kg của tiệm', 14, 8, 26, 2, 3, 'bo'), own('Nước mắm Thái chai 700 ml của tiệm', 7, 7, 27, 2, 3, 'bo'), fb('016229904968', 2, 1, 'bo')];
      return { name: 'Lối B · Khu bếp Thái: nhóm tạo dấu ấn và nhóm bổ trợ', W: 120, D: 30, T: [24, 28, 30, 34], G: [['thai', 'Nhóm tạo dấu ấn: bếp Thái'], ['bo', 'Nhóm bổ trợ: đủ bữa']], items: it.filter(Boolean), note: 'Hồ sơ minh họa: cửa hàng 45 m² muốn khách nhớ là nơi có đồ bếp Thái. Nhóm tạo dấu ấn ở tầm mắt, nhóm bổ trợ giúp khách mua đủ bữa.' };
    }
  };

  function shelf30(root) {
    var KEY = 'f2b_shelf30_' + (root.getAttribute('data-key') || 'x');
    var S, sel = { tab: 'fb', rep: null, q: '' }, nid = 1;
    function load(p) {
      var x = PRESETS[p] ? PRESETS[p]() : PRESETS['kho-pha']();
      S = { name: x.name, note: x.note, W: x.W, D: x.D, T: x.T.slice(), G: x.G.map(function (g) { return { id: g[0], n: g[1] }; }), items: x.items.map(function (i) { i.k = nid++; return i; }), preset: p };
      ensureG();
    }
    function ensureG() {
      S.items.forEach(function (i) { if (!S.G.some(function (g) { return g.id === i.g; })) { var d = GA[i.g]; S.G.push({ id: i.g, n: d ? d[1] : 'Nhóm khác', r: d ? d[2] : 'hu-nho' }); } });
      S.G.forEach(function (g) { if (g.c == null) g.c = S.items.filter(function (i) { return i.g === g.id; }).length; if (!g.r) g.r = (GA[g.id] || [])[2] || (S.items.filter(function (i) { return i.g === g.id && i.rk; })[0] || {}).rk || 'hu-nho'; });
    }
    function autoLayout() {
      var items = [];
      S.G.forEach(function (g) {
        var keep = S.items.filter(function (i) { return i.g === g.id && !i.auto; }), need = Math.max(0, Math.round(+g.c || 0) - keep.length), add = [];
        var fbl = sel.fbOn === false ? [] : P.filter(function (p) { return GROUP_OF[p.c] === g.id && p.c !== 'pizza' && !keep.some(function (i) { return i.ref === p.id; }); }).sort(function (a, b) { return (b.img ? 1 : 0) - (a.img ? 1 : 0); });
        var nfb = Math.min(fbl.length, Math.ceil(need / 4));
        for (var k = 0; k < need; k++) {
          var it = k < nfb ? fb(fbl[k].id, 1, 0, g.id) : rp(g.r || 'hu-nho', g.n + ' · mã ' + (keep.length + k + 1), 1, 0, g.id);
          it.auto = 1; if (k < nfb) it.sug = 1; add.push(it);
        }
        items.push({ g: g, list: keep.concat(add) });
      });
      items.sort(function (a, b) { var ha = Math.max.apply(null, a.list.map(function (i) { return i.h; }).concat([0])), hb = Math.max.apply(null, b.list.map(function (i) { return i.h; }).concat([0])); return ha - hb; });
      var n = S.T.length, used = S.T.map(function () { return 0; }), t = 0, out = [];
      items.forEach(function (grp) { grp.list.forEach(function (it) {
        while (t < n - 1 && (it.h > S.T[t] || used[t] + it.w > S.W)) t++;
        it.t = t; it.f = 1; used[t] += it.w; it.k = nid++; out.push(it);
      }); });
      for (var ti = 0; ti < n; ti++) {
        var on = out.filter(function (i) { return i.t === ti && i.h <= S.T[ti]; }), grew = true;
        while (grew) { grew = false; on.forEach(function (i) { if (i.f < 4 && used[ti] + i.w <= S.W) { i.f++; used[ti] += i.w; grew = true; } }); }
      }
      S.items = out; S.name = 'Kệ tự xếp theo số mã: ' + S.G.map(function (g) { return (+g.c || 0) + ' ' + g.n.toLowerCase(); }).join(', '); S.note = 'Tự xếp theo quy tắc tham khảo. Anh/chị chỉnh tiếp từng mã ở bảng bên dưới.';
      toast('Đã tự xếp ' + out.length + ' mã lên kệ');
    }
    var saved = store.get(KEY);
    if (saved && saved.items) { S = saved; S.items.forEach(function (i) { i.k = nid++; }); ensureG(); } else load(root.getAttribute('data-preset') || 'kho-pha');

    function calc() {
      var tiers = S.T.map(function (h, ti) { return { h: h, used: 0, placed: [], bad: [] }; });
      S.items.forEach(function (it) {
        var ti = Math.min(Math.max(0, it.t), S.T.length - 1), T = tiers[ti];
        var deep = it.d > S.D ? 0 : Math.floor(S.D / it.d);
        var r = { it: it, deep: deep, pf: 0, cap: 0, st: 'ok', msg: '' };
        if (it.h > T.h) { r.st = 'bad'; r.msg = 'Quá cao: ' + nf(it.h, 1) + ' cm > tầng ' + nf(T.h, 1) + ' cm'; }
        else if (deep === 0) { r.st = 'bad'; r.msg = 'Quá sâu: ' + nf(it.d, 1) + ' cm > kệ ' + nf(S.D, 1) + ' cm'; }
        else {
          var free = S.W - T.used, fit = Math.min(it.f, Math.floor((free + 0.001) / it.w));
          if (fit <= 0) { r.st = 'bad'; r.msg = 'Hết chỗ ngang ở tầng này'; }
          else { r.pf = fit; r.x = T.used; T.used += fit * it.w; r.cap = fit * deep; if (fit < it.f) { r.st = 'part'; r.msg = 'Chỉ vừa ' + fit + '/' + it.f + ' mặt'; } }
        }
        (r.st === 'bad' ? T.bad : T.placed).push(r); it._r = r;
      });
      return tiers;
    }
    function srcLbl(it) { return it.src === 'fb' ? 'FOOD2BIZ · ' + coName((BY[it.ref] || {}).co) : it.src === 'own' ? 'Hàng của tiệm' : 'Hình đại diện'; }
    function dimLbl(it) { return it.ds === 'own' ? 'Số đo của anh/chị' : it.src === 'fb' ? 'Tham khảo · chờ nhà cung cấp xác nhận' : 'Kích thước tham khảo'; }
    function gName(id) { var g = S.G.filter(function (x) { return x.id === id; })[0]; return g ? g.n : 'Khác'; }

    function draw() {
      var tiers = calc(), tot = 0, bad = 0;
      S.items.forEach(function (i) { tot += i._r.cap; if (i._r.st !== 'ok') bad++; });
      var pxw = Math.max(260, Math.min(root.clientWidth - 40, 1100));
      var sc = pxw / S.W;
      var vis = tiers.map(function (T, ti) {
        var hpx = Math.max(46, T.h * sc);
        return '<div class="s30-tier" style="height:' + hpx.toFixed(0) + 'px"><span class="s30-tn">Tầng ' + (ti + 1) + '<small>' + nf(T.h, 1) + ' cm</small></span>' +
          T.placed.map(function (r) {
            var it = r.it, w = r.pf * it.w * sc, h = Math.max(14, Math.min(hpx - 4, it.h * sc));
            return '<span class="s30-blk s30-' + it.src + (r.st === 'part' ? ' s30-part' : '') + '" style="left:' + (r.x * sc).toFixed(1) + 'px;width:' + w.toFixed(1) + 'px;height:' + h.toFixed(0) + 'px;--fw:' + (it.w * sc).toFixed(1) + 'px" title="' + esc(it.n + ' · ' + r.pf + ' mặt × ' + r.deep + ' sâu') + '"><b>' + (S.items.indexOf(it) + 1) + '</b></span>';
          }).join('') +
          (T.used < S.W ? '<span class="s30-free" style="left:' + (T.used * sc).toFixed(1) + 'px;width:' + ((S.W - T.used) * sc).toFixed(1) + 'px">' + (S.W - T.used >= 6 ? 'trống ' + nf(S.W - T.used, 1) + ' cm' : '') + '</span>' : '') + '</div>';
      }).join('');
      var rows = S.items.map(function (it, i) {
        var r = it._r, tierOpts = S.T.map(function (_, t) { return '<option value="' + t + '"' + (t === it.t ? ' selected' : '') + '>Tầng ' + (t + 1) + '</option>'; }).join('');
        var gOpts = S.G.map(function (g) { return '<option value="' + g.id + '"' + (g.id === it.g ? ' selected' : '') + '>' + esc(g.n) + '</option>'; }).join('');
        return '<tr data-k="' + it.k + '" class="' + (r.st !== 'ok' ? 's30-rbad' : '') + '"><td class="s30-n">' + (i + 1) + '</td>' +
          '<td data-l="Hàng"><b>' + esc(short(it.n, 52)) + '</b><small class="s30-src s30-' + it.src + '">' + esc(srcLbl(it)) + (it.sug ? ' · gợi ý, bấm × để bỏ' : '') + '</small></td>' +
          '<td data-l="Nhóm"><select data-f="g">' + gOpts + '</select></td>' +
          '<td data-l="Tầng"><select data-f="t">' + tierOpts + '</select></td>' +
          '<td data-l="Mặt"><span class="s30-step"><button type="button" data-fm aria-label="Bớt một mặt">−</button><b>' + it.f + '</b><button type="button" data-fp aria-label="Thêm một mặt">+</button></span></td>' +
          '<td data-l="Kích thước (R×S×C)"><span class="s30-dim"><input data-f="w" value="' + nf(it.w, 1) + '" inputmode="decimal" aria-label="Rộng cm">×<input data-f="d" value="' + nf(it.d, 1) + '" inputmode="decimal" aria-label="Sâu cm">×<input data-f="h" value="' + nf(it.h, 1) + '" inputmode="decimal" aria-label="Cao cm"></span><small>' + esc(dimLbl(it)) + '</small></td>' +
          '<td data-l="Cần có để lấp đầy">' + (r.cap ? '<b>' + r.pf + ' × ' + r.deep + ' = ' + r.cap + '</b><small>mặt × sâu</small>' : '<b>0</b>') + (r.msg ? '<small class="s30-warn">' + esc(r.msg) + '</small>' : '') + '</td>' +
          '<td class="s30-act"><button type="button" data-up aria-label="Đưa lên trước">↑</button><button type="button" data-dn aria-label="Đưa xuống sau">↓</button><button type="button" data-swap aria-label="Thay mã khác">Thay</button><button type="button" data-rm aria-label="Bỏ khỏi kệ">×</button></td></tr>';
      }).join('');
      var sugg = suggest(tiers);
      root.innerHTML =
        '<div class="s30-sh-top"><div><p class="s30-k">Đang xếp</p><h3>' + esc(S.name) + '</h3>' + (S.note ? '<p class="s30-note">' + esc(S.note) + '</p>' : '') + '</div>' +
        '<div class="s30-pre"><label>Bộ dữ liệu thử <select data-preset>' + (root.getAttribute('data-presets') || 'kho-pha,ngot-tiem').split(',').map(function (k) { return '<option value="' + k + '"' + (k === S.preset ? ' selected' : '') + '>' + esc(PRESETS[k]().name) + '</option>'; }).join('') + '</select></label></div></div>' +
        '<ol class="s30-steps">' +
        '<li><span class="s30-sn">1</span><div><b>Tạo kệ</b><div class="s30-f"><label>Chiều ngang<input data-s="W" value="' + nf(S.W, 1) + '" inputmode="decimal"><i>cm</i></label><label>Chiều sâu hữu dụng<input data-s="D" value="' + nf(S.D, 1) + '" inputmode="decimal"><i>cm</i></label><label>Số tầng<input data-s="N" value="' + S.T.length + '" inputmode="numeric"></label></div>' +
        '<div class="s30-f s30-th">' + S.T.map(function (h, t) { return '<label>Tầng ' + (t + 1) + (t === 0 ? ' (trên cùng)' : '') + '<input data-th="' + t + '" value="' + nf(h, 1) + '" inputmode="decimal"><i>cm cao</i></label>'; }).join('') + '</div><p class="s30-note">Đo phần dùng được: chiều sâu tính từ mép kệ tới vách sau, chiều cao tính từ mặt tầng tới đáy tầng trên.</p></div></li>' +
        '<li><span class="s30-sn">2</span><div><b>Nhóm hàng và số mã dự kiến</b><p class="s30-note" style="margin:-4px 0 10px">Gồm cả nhóm FOOD2BIZ không bán (sữa, bánh kẹo, nước giải khát, thực phẩm khô, gia vị). Chưa có mã cụ thể thì dùng hình đại diện có kích thước phổ biến.</p>' +
        '<div class="s30-gt">' + S.G.map(function (g) { return '<div class="s30-gr"><input class="s30-g" data-gn="' + g.id + '" value="' + esc(g.n) + '" aria-label="Tên nhóm"><label>Số mã<input data-gc="' + g.id + '" value="' + (g.c == null ? '' : g.c) + '" inputmode="numeric"></label><label>Hình đại diện<select data-grp="' + g.id + '">' + Object.keys(REP).filter(function (k) { return k !== 'pizza'; }).map(function (k) { return '<option value="' + k + '"' + (k === g.r ? ' selected' : '') + '>' + esc(REP[k][0]) + '</option>'; }).join('') + '</select></label><button type="button" class="s30-x" data-gdel="' + g.id + '" aria-label="Bỏ nhóm">×</button></div>'; }).join('') + '</div>' +
        '<div class="s30-gl" style="margin-top:10px"><span class="s30-gadd"><select data-gpick><option value="">+ Thêm nhóm hàng…</option>' + GROUPS_ALL.filter(function (g) { return !S.G.some(function (x) { return x.id === g[0]; }); }).map(function (g) { return '<option value="' + g[0] + '">' + g[1] + '</option>'; }).join('') + '<option value="__new">Nhóm khác (tự đặt tên)</option></select></span>' +
        '<label class="s30-ck" style="margin-left:6px"><input type="checkbox" data-fbon' + (sel.fbOn === false ? '' : ' checked') + '><span>Đưa sẵn mã Phát Kiến Gia, Đồng Thắng phù hợp vào nhóm tương ứng</span></label>' +
        '<button type="button" class="s30-b" data-auto>Tự xếp kệ theo số mã</button></div>' +
        '<p class="s30-note">Quy tắc tự xếp (tham khảo, đang được chuyên gia setup siêu thị chuẩn hóa): mỗi nhóm đứng liền nhau; nhóm thấp, nhẹ ở tầng trên; nhóm cao, nặng ở tầng dưới; chỗ còn dư chia thêm mặt cho các mã. Hàng anh/chị thêm tay được giữ lại.</p></div></li>' +
        '<li><span class="s30-sn">3</span><div><b>Thêm hàng từ bất kỳ nguồn nào</b>' + addPanel() + '</div></li>' +
        '<li><span class="s30-sn">4</span><div><b>Sơ đồ, số mặt và lượng cần có</b><div class="s30-kpi"><span><b>' + S.items.length + '</b> mã trên kệ</span><span><b>' + nf(tot) + '</b> đơn vị cần có để lấp đầy kệ</span><span class="' + (bad ? 's30-kbad' : '') + '"><b>' + bad + '</b> mã chưa vừa</span></div>' +
        '<div class="s30-vis" style="width:' + pxw + 'px">' + vis + '</div>' +
        '<p class="s30-leg"><i class="s30-fb"></i>Mã FOOD2BIZ <i class="s30-own"></i>Hàng của tiệm <i class="s30-rep"></i>Hình đại diện <i class="s30-pt"></i>Không đủ số mặt</p>' +
        '<div class="s30-tw"><table class="s30-tb"><thead><tr><th>#</th><th>Hàng</th><th>Nhóm</th><th>Tầng</th><th>Mặt</th><th>Kích thước R×S×C (cm)</th><th>Cần có để lấp đầy</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
        '<p class="s30-note"><b>Cần có để lấp đầy</b> = số mặt (chân hàng) quay ra trước × số đơn vị xếp theo chiều sâu: lượng tồn tối thiểu để kệ đầy ở lần trưng bày đầu. Đây không phải lượng bán dự kiến và không tự đưa vào đơn.</p></div></li>' +
        '<li><span class="s30-sn">5</span><div><b>Việc tiếp theo</b>' + sugg +
        '<div class="s30-next"><button type="button" class="s30-b" data-save>Lưu sơ đồ trên máy này</button><a class="s30-b s30-b-o" href="' + ROOT + 'index.html#lien-he">Nhờ chuyên viên xem sơ đồ</a><button type="button" class="s30-l" data-reset>Bắt đầu lại từ bộ thử</button></div>' + lockPart() + '</div></li></ol>';
      $$('[data-code30]', root).forEach(codeBox);
    }
    function lockPart() {
      if (!hasAccess()) return '<div class="s30-lock"><span class="s30-lk">Mở khi xác minh B2B · không cần ký hợp đồng</span><ul><li>Xuất sơ đồ hoàn chỉnh để in hoặc lưu PDF</li><li>Bảng định lượng nhập hàng chi tiết: số đơn vị và số thùng cho từng mã</li><li>Chép tóm tắt gửi Zalo cho nhân viên, nhà cung cấp</li></ul><div class="s30-next"><a class="s30-b" href="' + ROOT + '/dang-ky">Đăng ký xác minh B2B</a></div><div data-code30></div></div>';
      var tot = 0, ctn = 0, rows = S.items.map(function (it, i) {
        var r = it._r || {}, cap = r.cap || 0, p = it.src === 'fb' ? BY[it.ref] : null, per = p ? parseInt((p.qc || '').replace(/\D.*$/, ''), 10) || 0 : 0, c = per && cap ? Math.ceil(cap / per) : 0;
        tot += cap; ctn += c;
        return '<tr><td class="s30-n">' + (i + 1) + '</td><td data-l="Hàng"><b>' + esc(short(it.n, 52)) + '</b><small>' + esc(srcLbl(it)) + '</small></td><td data-l="Cần có">' + cap + '</td><td data-l="Quy cách thùng">' + (p ? esc(p.qc) : 'Theo nhà cung cấp của anh/chị') + '</td><td data-l="Số thùng tối thiểu">' + (c ? '<b>' + c + '</b>' : '—') + '</td></tr>';
      }).join('');
      return '<div class="s30-unl"><p class="s30-ok">Đã mở bằng mã truy cập. <span data-code30></span></p><div class="s30-next"><button type="button" class="s30-b" data-print>Xuất sơ đồ hoàn chỉnh (in, lưu PDF)</button><button type="button" class="s30-b s30-b-o" data-copy>Chép tóm tắt để gửi Zalo</button><button type="button" class="s30-b s30-b-o" data-quoteall>Đưa mã FOOD2BIZ vào yêu cầu báo giá</button></div><textarea class="s30-out" hidden readonly></textarea>' +
        '<h4 style="margin:16px 0 6px;font:800 16px var(--fb)">Bảng định lượng nhập hàng chi tiết</h4><div class="s30-tw"><table class="s30-tb"><thead><tr><th>#</th><th>Hàng</th><th>Cần có để lấp đầy</th><th>Quy cách thùng</th><th>Số thùng tối thiểu</th></tr></thead><tbody>' + rows + '</tbody><tfoot><tr><td></td><td><b>Tổng</b></td><td><b>' + nf(tot) + ' đơn vị</b></td><td></td><td><b>' + ctn + ' thùng mã FOOD2BIZ</b></td></tr></tfoot></table></div>' +
        '<p class="s30-note">Số thùng làm tròn lên từ lượng cần có để lấp đầy. Mã của nhà cung cấp khác tính theo quy cách anh/chị đang nhập.</p></div>';
    }
    function addPanel() {
      var tabs = [['fb', 'Mã trên FOOD2BIZ'], ['own', 'Hàng của tiệm (tự đo)'], ['rep', 'Hình đại diện']];
      var h = '<div class="s30-add"><div class="s30-tabs" role="tablist">' + tabs.map(function (t) { return '<button type="button" role="tab" data-tab="' + t[0] + '" aria-selected="' + (sel.tab === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div>';
      var gsel = '<select data-ng>' + S.G.map(function (g) { return '<option value="' + g.id + '">' + esc(g.n) + '</option>'; }).join('') + '</select>';
      var tsel = '<select data-nt>' + S.T.map(function (_, t) { return '<option value="' + t + '">Tầng ' + (t + 1) + '</option>'; }).join('') + '</select>';
      if (sel.tab === 'fb') {
        var q = sel.q.toLowerCase(), list = P.filter(function (p) { return !q || (p.n + ' ' + p.b).toLowerCase().indexOf(q) >= 0; }).slice(0, 8);
        h += '<div class="s30-ap"><input data-q value="' + esc(sel.q) + '" placeholder="Tìm tên hoặc thương hiệu, VD: Tulip, cốt dừa"><div class="s30-af">Thêm vào ' + tsel + ' nhóm ' + gsel + '</div><ul class="s30-pl">' +
          list.map(function (p) { var r = REP[repOf(p)]; return '<li>' + pic(p) + '<span><b>' + esc(short(p.n, 48)) + '</b><small>' + esc(p.qc + ' · ' + coName(p.co) + ' · tham khảo ' + r[1] + '×' + r[2] + '×' + r[3] + ' cm') + '</small></span><button type="button" class="s30-b s30-b-s" data-addfb="' + p.id + '">Thêm</button></li>'; }).join('') +
          '</ul><p class="s30-note">Số đo bao bì của mã FOOD2BIZ đang là kích thước tham khảo theo loại bao bì, chờ Phát Kiến Gia và Đồng Thắng xác nhận. Anh/chị sửa trực tiếp trong bảng nếu đã đo.</p></div>';
      } else if (sel.tab === 'own') {
        h += '<div class="s30-ap s30-f"><label class="s30-wide">Tên hàng<input data-on placeholder="VD: Mì gói tiệm đang bán"></label><label>Rộng<input data-ow inputmode="decimal" placeholder="cm"></label><label>Sâu<input data-od inputmode="decimal" placeholder="cm"></label><label>Cao<input data-oh inputmode="decimal" placeholder="cm"></label><label>Tầng' + tsel + '</label><label>Nhóm' + gsel + '</label><button type="button" class="s30-b s30-b-s" data-addown>Thêm hàng của tiệm</button></div>';
      } else {
        h += '<div class="s30-ap"><p class="s30-note">Chưa biết mã hoặc chưa đo? Chọn hình đại diện, công cụ dùng kích thước tham khảo và ghi rõ trong bảng.</p><div class="s30-af">Thêm vào ' + tsel + ' nhóm ' + gsel + ' <input data-rn placeholder="Tên gọi (không bắt buộc)"></div><div class="s30-reps">' +
          Object.keys(REP).filter(function (k) { return k !== 'pizza'; }).map(function (k) { var r = REP[k]; return '<button type="button" data-addrep="' + k + '"><b>' + esc(r[0]) + '</b><small>' + r[1] + '×' + r[2] + '×' + r[3] + ' cm</small></button>'; }).join('') + '</div></div>';
      }
      return h + (sel.swap ? '<p class="s30-swapon">Đang chọn mã thay cho dòng ' + (S.items.findIndex(function (i) { return i.k === sel.swap; }) + 1) + '. <button type="button" class="s30-l" data-cancelswap>Hủy thay</button></p>' : '') + '</div>';
    }
    function suggest(tiers) {
      var used = {}; S.items.forEach(function (i) { if (i.src === 'fb') used[i.ref] = 1; });
      var out = [];
      tiers.forEach(function (T, ti) {
        var free = S.W - T.used; if (free < 6) return;
        var gs = {}; T.placed.forEach(function (r) { gs[r.it.g] = 1; });
        var c = P.filter(function (p) { var r = REP[repOf(p)]; return !used[p.id] && gs[GROUP_OF[p.c]] && p.c !== 'pizza' && r[1] <= free && r[3] <= T.h && r[2] <= S.D; }).slice(0, 3);
        if (c.length) out.push('<li><b>Tầng ' + (ti + 1) + ' còn ' + nf(free, 1) + ' cm</b>' + c.map(function (p) { return '<button type="button" class="s30-chip" data-try="' + p.id + '" data-tt="' + ti + '">+ ' + esc(short(p.n, 40)) + '</button>'; }).join('') + '</li>');
      });
      return out.length ? '<div class="s30-sug"><p>Mã FOOD2BIZ cùng nhóm, vừa khoảng trống theo kích thước tham khảo. Chỉ là gợi ý: công cụ không tự thay hàng anh/chị đã chọn.</p><ul>' + out.join('') + '</ul></div>' : '';
    }
    function item(k) { return S.items.filter(function (i) { return i.k === k; })[0]; }
    function put(it) { it.k = nid++; if (sel.swap) { var o = item(sel.swap), ix = S.items.indexOf(o); it.t = o.t; it.g = o.g; it.f = o.f; S.items.splice(ix, 1, it); sel.swap = null; toast('Đã thay mã'); } else { S.items.push(it); toast('Đã thêm lên kệ'); } draw(); }
    function tg() { return [+(($('[data-nt]', root) || {}).value || 0), ($('[data-ng]', root) || {}).value || (S.G[0] || {}).id]; }
    function summary() {
      var tiers = calc(), L = ['SƠ ĐỒ KỆ · ' + S.name, 'Kệ ngang ' + nf(S.W, 1) + ' cm, sâu ' + nf(S.D, 1) + ' cm, ' + S.T.length + ' tầng'];
      tiers.forEach(function (T, ti) {
        L.push('', 'Tầng ' + (ti + 1) + ' (cao ' + nf(T.h, 1) + ' cm) · dùng ' + nf(T.used, 1) + '/' + nf(S.W, 1) + ' cm');
        T.placed.concat(T.bad).forEach(function (r) { L.push('- ' + r.it.n + ' [' + srcLbl(r.it) + ']: ' + (r.cap ? r.pf + ' mặt × ' + r.deep + ' sâu = ' + r.cap + ' đơn vị' : 'chưa vừa') + (r.msg ? ' (' + r.msg + ')' : '') + (r.it.ds !== 'own' ? ' · kích thước tham khảo' : '')); });
      });
      L.push('', 'Sức chứa là số đơn vị lấp đầy vị trí, không phải lượng nhập.');
      return L.join('\n');
    }
    root.addEventListener('change', function (e) {
      var t = e.target, tr = t.closest('tr[data-k]');
      if (t.matches('[data-preset]')) { load(t.value); draw(); return; }
      if (t.matches('[data-gpick]')) {
        var v = t.value; if (!v) return;
        if (v === '__new') { v = 'g' + nid++; S.G.push({ id: v, n: 'Nhóm mới ' + (S.G.length + 1), c: 5, r: 'hu-nho' }); toast('Đã thêm nhóm, bấm vào tên để đổi'); }
        else { var g = GA[v]; S.G.push({ id: g[0], n: g[1], c: 5, r: g[2] }); }
        draw(); return;
      }
      if (t.matches('[data-gc]')) { var gc = S.G.filter(function (x) { return x.id === t.dataset.gc; })[0]; if (gc) gc.c = Math.max(0, Math.round(num(t.value) || 0)); return; }
      if (t.matches('[data-grp]')) { var gr = S.G.filter(function (x) { return x.id === t.dataset.grp; })[0]; if (gr) gr.r = t.value; return; }
      if (t.matches('[data-fbon]')) { sel.fbOn = t.checked; return; }
      if (tr) {
        var it = item(+tr.dataset.k), f = t.dataset.f;
        if (f === 't') it.t = +t.value; else if (f === 'g') it.g = t.value;
        else if (f === 'w' || f === 'd' || f === 'h') { var v2 = numd(t.value); if (v2 > 0) { it[f] = v2; it.ds = 'own'; } }
        draw(); return;
      }
      if (t.matches('[data-s]')) {
        var v3 = numd(t.value); if (!(v3 > 0)) return draw();
        if (t.dataset.s === 'N') { v3 = Math.max(1, Math.min(8, Math.round(v3))); while (S.T.length < v3) S.T.push(S.T[S.T.length - 1] || 30); S.T.length = v3; S.items.forEach(function (i) { if (i.t >= v3) i.t = v3 - 1; }); }
        else S[t.dataset.s] = v3;
        draw(); return;
      }
      if (t.matches('[data-gn]')) { var gg = S.G.filter(function (x) { return x.id === t.dataset.gn; })[0]; if (gg && t.value.trim()) gg.n = t.value.trim(); draw(); return; }
      if (t.matches('[data-th]')) { var v4 = numd(t.value); if (v4 > 0) S.T[+t.dataset.th] = v4; draw(); }
    });
    root.addEventListener('input', function (e) {
      if (e.target.matches('[data-q]')) { sel.q = e.target.value; var pos = e.target.selectionStart; var ap = $('.s30-add', root); ap.outerHTML = addPanel(); var q = $('[data-q]', root); q.focus(); try { q.setSelectionRange(pos, pos); } catch (x) {} }
    });
    root.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t) return; var tr = t.closest('tr[data-k]'), it = tr && item(+tr.dataset.k);
      if (t.dataset.tab) { sel.tab = t.dataset.tab; $('.s30-add', root).outerHTML = addPanel(); return; }
      if (t.dataset.addfb) { var a = tg(), x = fb(t.dataset.addfb, 1, a[0], a[1]); if (x) put(x); return; }
      if (t.dataset.addrep) { var b = tg(), nm = ($('[data-rn]', root) || {}).value; put(rp(t.dataset.addrep, nm ? nm + ' (đại diện)' : null, 1, b[0], b[1])); return; }
      if (t.hasAttribute('data-addown')) {
        var c = tg(), n = $('[data-on]', root).value.trim(), w = numd($('[data-ow]', root).value), d = numd($('[data-od]', root).value), h = numd($('[data-oh]', root).value);
        if (!n || !(w > 0) || !(d > 0) || !(h > 0)) { toast('Nhập tên và đủ ba số đo (cm)'); return; }
        put(own(n, w, d, h, 1, c[0], c[1])); return;
      }
      if (t.dataset.try) { var y = fb(t.dataset.try, 1, +t.dataset.tt); if (y) put(y); return; }
      if (t.hasAttribute('data-cancelswap')) { sel.swap = null; draw(); return; }
      if (t.hasAttribute('data-auto')) { autoLayout(); draw(); var v4 = $('.s30-vis', root); v4 && v4.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      if (t.dataset.gdel) { var gid = t.dataset.gdel; S.G = S.G.filter(function (x) { return x.id !== gid; }); S.items = S.items.filter(function (i) { return i.g !== gid; }); draw(); return; }
      if (t.hasAttribute('data-print')) { var sec = root.closest('section'); document.body.classList.add('s30-print'); sec && sec.classList.add('s30-pt'); try { window.print(); } catch (x) {} setTimeout(function () { document.body.classList.remove('s30-print'); sec && sec.classList.remove('s30-pt'); }, 500); return; }
      if (t.hasAttribute('data-quoteall')) { var nq = 0; S.items.forEach(function (i) { if (i.src === 'fb' && i._r && i._r.cap) { var p = BY[i.ref], per = parseInt((p.qc || '').replace(/\D.*$/, ''), 10) || 1; addQ(i.ref, Math.ceil(i._r.cap / per)); nq++; } }); toast(nq ? 'Đã đưa ' + nq + ' mã vào yêu cầu báo giá' : 'Kệ chưa có mã FOOD2BIZ'); return; }
      if (it) {
        var ix = S.items.indexOf(it);
        if (t.hasAttribute('data-fp')) it.f++;
        else if (t.hasAttribute('data-fm')) it.f = Math.max(1, it.f - 1);
        else if (t.hasAttribute('data-rm')) S.items.splice(ix, 1);
        else if (t.hasAttribute('data-up') && ix > 0) { S.items.splice(ix, 1); S.items.splice(ix - 1, 0, it); }
        else if (t.hasAttribute('data-dn') && ix < S.items.length - 1) { S.items.splice(ix, 1); S.items.splice(ix + 1, 0, it); }
        else if (t.hasAttribute('data-swap')) { sel.swap = it.k; sel.tab = 'fb'; draw(); var ap = $('.s30-add', root); ap && ap.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
        draw(); return;
      }
      if (t.hasAttribute('data-save')) { var ok = store.set(KEY, { name: S.name, note: S.note, W: S.W, D: S.D, T: S.T, G: S.G, items: S.items.map(function (i) { var o = {}; for (var k in i) if (k !== '_r') o[k] = i[k]; return o; }), preset: S.preset }); toast(ok ? 'Đã lưu sơ đồ trên máy này' : 'Trình duyệt không cho lưu, hãy dùng nút chép tóm tắt'); return; }
      if (t.hasAttribute('data-copy')) { var s = summary(), o = $('.s30-out', root); o.hidden = false; o.value = s; o.select(); try { navigator.clipboard.writeText(s).then(function () { toast('Đã chép tóm tắt sơ đồ'); }, function () {}); } catch (x) {} return; }
      if (t.hasAttribute('data-reset')) { load(S.preset || root.getAttribute('data-preset') || 'kho-pha'); draw(); }
    });
    window.addEventListener('s30:access', function () { draw(); });
    root.addEventListener('s30:preset', function (e) { load(e.detail); sel.swap = null; draw(); root.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(draw, 200); });
    draw();
  }

  /* ---------- 3. Hai lối cửa hàng nhập khẩu ---------- */
  var CORE = [['kho', 'Đồ hộp & đồ khô'], ['pasta', 'Mì Ý, nui & xốt'], ['giavi', 'Gia vị, dầu & giấm'], ['uong', 'Đồ uống & nước ép'], ['banh', 'Bánh kẹo & snack'], ['sang', 'Ăn sáng: bơ đậu, mứt, ngũ cốc'], ['lanh', 'Đông lạnh & tủ mát'], ['qua', 'Quà biếu & hộp quà']];
  var FBHAS = { kho: 1, pasta: 1, giavi: 1, uong: 1, sang: 1, lanh: 1, banh: 1, qua: 0 };
  var GU = {
    thai: ['Bếp Thái', 'Thái Lan', ['Nước cốt dừa và các món cà ri', 'Trái cây ngâm: vải, nhãn, chôm chôm, dừa nước', 'Xốt chấm Thái: ớt chua ngọt'], ['Gạo thơm, bún khô, nước mắm Thái (ngoài danh mục FOOD2BIZ)', 'Nước ép trái cây nhiệt đới'], ['cotdua', 'haisan', 'traicay', 'xot', 'xotmy']],
    my: ['Bữa sáng và đồ hộp kiểu Mỹ', 'Mỹ', ['Thịt hộp SPAM', 'Bơ đậu phộng và mứt', 'Xốt, gia vị kiểu Mỹ'], ['Ngũ cốc ăn sáng, bánh mì sandwich (ngoài danh mục)', 'Nước ép đóng hộp'], ['thit', 'spread', 'xot']],
    au: ['Bếp Âu, Địa Trung Hải', 'Ý', ['Dầu ô liu và giấm balsamic', 'Mì Ý, nui và xốt', 'Trái cây ngâm Hy Lạp'], ['Phô mai, thịt nguội (tủ mát, ngoài danh mục)', 'Thảo mộc khô'], ['dau', 'pasta', 'xotmy', 'traicay']],
    nhat: ['Bếp Nhật', '', ['Nước tương, mirin, mè rang', 'Mì udon, soba', 'Rong biển, matcha'], ['Gạo Nhật (ngoài danh mục)']],
    han: ['Bếp Hàn', '', ['Tương ớt, tương đậu', 'Mì Hàn', 'Rong biển, snack Hàn'], ['Kim chi (tủ mát, ngoài danh mục)']]
  };
  var WHO = { gd: 'Gia đình quanh khu', vp: 'Nhân viên văn phòng', sv: 'Học sinh, sinh viên', ex: 'Khách nước ngoài', qua: 'Khách mua quà' };
  function nk30(root) {
    var st = { lane: '', who: {}, has: {}, prob: {}, gu: 'thai', why: {} };
    var shelfEl = $(root.getAttribute('data-shelf') || '[data-shelf30]');
    function cb(name, map, obj) { return Object.keys(map).map(function (k) { return '<label class="s30-ck"><input type="checkbox" data-c="' + name + '" value="' + k + '"' + (obj[k] ? ' checked' : '') + '><span>' + esc(map[k]) + '</span></label>'; }).join(''); }
    var COREM = {}; CORE.forEach(function (c) { COREM[c[0]] = c[1]; });
    function outA() {
      var who = Object.keys(st.who), z = [];
      z.push(['Gần cửa', (st.who.qua ? 'Quà biếu, hàng mùa vụ (Tết đang tới). ' : 'Hàng mùa vụ, hàng mới về. ') + (st.who.sv || st.who.vp ? 'Đồ uống, snack gói nhỏ cho khách ghé nhanh.' : '')]);
      z.push(['Giữa cửa hàng', 'Nhóm khách mua lặp lại theo bữa: đồ hộp, đồ khô → mì Ý và xốt → gia vị, dầu. Hàng liên quan đứng cạnh nhau (mì cạnh xốt).' + (st.who.gd ? ' Gia đình: thêm cỡ lớn, đồ ăn sáng.' : '')]);
      z.push(['Cuối cửa hàng', 'Tủ mát, đồ uống thùng: khách đi qua các kệ khác trước khi tới.']);
      z.push(['Quầy thu ngân', 'Món nhỏ, giá thấp: kẹo, snack nhỏ, mẫu thử hàng mới.']);
      var miss = CORE.filter(function (c) { return !st.has[c[0]]; });
      var fix = [];
      if (st.prob.lon) fix.push('Lộn xộn: mỗi kệ một nhóm, gắn bảng tên nhóm, hàng cùng loại đứng liền nhau.');
      if (st.prob.thieu) fix.push('Thiếu nhóm: bổ sung nhóm còn trống trước khi thêm mã vào nhóm đã đủ.');
      if (st.prob.kho) fix.push('Khó tìm: biển nhóm nhìn được từ cửa, giữ vị trí cố định, hàng bán chậm không chiếm tầm mắt.');
      if (st.who.ex) fix.push('Khách nước ngoài: đặt nhãn nhóm song ngữ, xếp theo bữa hoặc theo xuất xứ.');
      return '<div class="s30-res"><h4>Bố cục nhóm hàng đề xuất' + (who.length ? ' cho ' + who.map(function (k) { return WHO[k].toLowerCase(); }).join(', ') : '') + '</h4><ol class="s30-zone">' + z.map(function (x) { return '<li><b>' + x[0] + '</b><span>' + esc(x[1]) + '</span></li>'; }).join('') + '</ol>' +
        (fix.length ? '<h4>Sửa theo vấn đề anh/chị chọn</h4><ul class="s30-ul">' + fix.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
        '<h4>Nhóm còn thiếu</h4>' + (miss.length ? '<ul class="s30-miss">' + miss.map(function (c) { return '<li>' + esc(c[1]) + '<small>' + (FBHAS[c[0]] ? 'Có mã trên FOOD2BIZ' : 'Tìm từ nhà cung cấp khác') + '</small></li>'; }).join('') + '</ul>' : '<p>Anh/chị đã có đủ các nhóm cơ bản.</p>') +
        '<h4>Nên đo lại trước khi xếp</h4><ul class="s30-ul"><li>Chiều sâu dùng được của từng kệ</li><li>Chiều cao từng tầng, nhất là tầng để chai cao</li><li>Lối đi giữa các kệ và vị trí ổ điện cho tủ mát</li></ul>' +
        '<p class="s30-note">Gợi ý tham khảo theo nguyên tắc trưng bày bán lẻ chung, quy tắc bố trí chi tiết đang chờ chuyên gia duyệt. Anh/chị có thể giữ hàng và nhà cung cấp hiện tại.</p>' +
        '<button type="button" class="s30-b" data-tryshelf="nk-chuan">Thử trên một kệ</button></div>';
    }
    function outB() {
      var g = GU[st.gu], origin = g[1], pri = g[4] || [], cand = origin ? P.filter(function (p) { return p.xx === origin; }).sort(function (a, b) { var x = pri.indexOf(a.c), y = pri.indexOf(b.c); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y); }) : [];
      var whyT = { que: 'Tìm hương vị quê nhà: giữ đủ dòng quen, ít đổi nhãn.', nau: 'Nấu món nước ngoài: bán theo bộ công thức, in công thức cạnh kệ.', qua: 'Mua quà: hộp quà, hàng bao bì đẹp ở khu gần cửa.', kham: 'Khám phá đồ mới: một kệ "hàng mới về" thay luân phiên.' };
      var why = Object.keys(st.why).map(function (k) { return whyT[k]; });
      return '<div class="s30-res"><h4>Hướng: ' + esc(g[0]) + '</h4><div class="s30-two"><div><b>Nhóm tạo dấu ấn</b><ul class="s30-ul">' + g[2].map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div><div><b>Nhóm bán bổ trợ</b><ul class="s30-ul">' + g[3].map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '<li>Đồ khô, gia vị thường ngày để khách mua đủ bữa</li></ul></div></div>' +
        '<h4>Cách trưng bày khác biệt</h4><ul class="s30-ul"><li>Kệ đầu tiên kể chuyện xuất xứ: vùng, cách dùng, một món gợi ý.</li><li>Xếp theo bữa hoặc theo món, không chỉ theo loại hàng.</li>' + why.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
        '<h4>Khám phá theo xuất xứ: ứng viên cho chỗ trống</h4>' + (cand.length ? '<p class="s30-note">' + cand.length + ' mã trên FOOD2BIZ có xuất xứ ' + esc(origin) + ' trong dữ liệu nhà cung cấp. Đây là ứng viên để lấp chỗ trống, không phải danh sách phải nhập đủ.</p><ul class="s30-cand">' + cand.slice(0, 8).map(function (p) { return '<li>' + pic(p) + '<span>' + esc(short(p.n, 44)) + '<small>' + esc(p.qc) + '</small></span></li>'; }).join('') + '</ul>' : '<p class="s30-note">FOOD2BIZ chưa có mã xác thực cho hướng này. Công cụ xếp kệ vẫn dùng được với hàng anh/chị tự nhập.</p>') +
        '<p class="s30-note">Gợi ý tham khảo, quy tắc bố trí chi tiết đang chờ chuyên gia duyệt.</p><button type="button" class="s30-b" data-tryshelf="nk-thai">Thử trên một khu kệ</button></div>';
    }
    function draw() {
      var A = st.lane === 'a', B = st.lane === 'b';
      root.innerHTML = '<div class="s30-lanes"><button type="button" class="s30-lane' + (A ? ' on' : '') + '" data-lane="a"><span class="s30-lk">Lối A</span><b>Sắp xếp lại để bán như một siêu thị nhỏ</b><small>Cửa hàng đang lộn xộn, thiếu nhóm hoặc khách khó tìm hàng.</small></button>' +
        '<button type="button" class="s30-lane' + (B ? ' on' : '') + '" data-lane="b"><span class="s30-lk">Lối B</span><b>Xây cửa hàng nhập khẩu có gu riêng</b><small>Muốn khách nhớ đây là nơi tìm một dòng hàng riêng.</small></button></div>' +
        '<p class="s30-prof">Xem nhanh hai hồ sơ minh họa cùng diện tích 45 m²: <button type="button" class="s30-l" data-prof="a">Shop muốn chuẩn hóa</button> · <button type="button" class="s30-l" data-prof="b">Shop muốn giữ ngách bếp Thái</button></p>' +
        (A ? '<div class="s30-q"><fieldset><legend>Nhóm khách anh/chị đang phục vụ</legend>' + cb('who', WHO, st.who) + '</fieldset><fieldset><legend>Nhóm hàng đang có</legend>' + cb('has', COREM, st.has) + '</fieldset><fieldset><legend>Vấn đề đang gặp</legend>' + cb('prob', { lon: 'Lộn xộn', thieu: 'Thiếu nhóm', kho: 'Khách khó tìm hàng' }, st.prob) + '</fieldset></div>' + outA() : '') +
        (B ? '<div class="s30-q"><fieldset><legend>Hướng anh/chị muốn đi</legend>' + Object.keys(GU).map(function (k) { return '<label class="s30-ck"><input type="radio" name="gu30" data-gu value="' + k + '"' + (st.gu === k ? ' checked' : '') + '><span>' + esc(GU[k][0]) + '</span></label>'; }).join('') + '</fieldset><fieldset><legend>Khách ghé vì</legend>' + cb('why', { que: 'Tìm hương vị quê nhà', nau: 'Nấu món nước ngoài', qua: 'Mua quà', kham: 'Khám phá đồ mới' }, st.why) + '</fieldset></div>' + outB() : '');
    }
    root.addEventListener('change', function (e) {
      var t = e.target;
      if (t.dataset.c) { if (t.checked) st[t.dataset.c][t.value] = 1; else delete st[t.dataset.c][t.value]; draw(); }
      if (t.hasAttribute('data-gu')) { st.gu = t.value; draw(); }
    });
    root.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t) return;
      if (t.dataset.lane) { st.lane = t.dataset.lane; draw(); }
      if (t.dataset.prof === 'a') { st = { lane: 'a', who: { gd: 1, vp: 1 }, has: { kho: 1, uong: 1, banh: 1 }, prob: { lon: 1, kho: 1 }, gu: 'thai', why: {} }; draw(); }
      if (t.dataset.prof === 'b') { st = { lane: 'b', who: {}, has: {}, prob: {}, gu: 'thai', why: { nau: 1, kham: 1 } }; draw(); }
      if (t.dataset.tryshelf && shelfEl) shelfEl.dispatchEvent(new CustomEvent('s30:preset', { detail: t.dataset.tryshelf }));
    });
    draw();
  }

  /* ---------- 4. Định lượng theo mẻ + giá vốn (HORECA) ---------- */
  function cost30(root) {
    var REC = ((window.FUDII_TOOLS || {}).REC || []), RM = {}; REC.forEach(function (r) { RM[r.id] = r; });
    var ids = (root.getAttribute('data-recipes') || '').split(',').filter(function (i) { return RM[i]; });
    if (!ids.length) { root.innerHTML = '<p class="s30-note">Chưa tải được dữ liệu công thức.</p>'; return; }
    var cur = root.getAttribute('data-default') || ids[0], K = 'f2b_cost30_', st;
    function init() { var r = RM[cur], sv = Number(root.getAttribute('data-servings') || r.sv); st = store.get(K + cur) || { n: sv, sold: sv, other: '', pr: {} }; }
    function unitBase(u) { return /^(g|ml)$/.test(u) ? 1000 : 1; }
    function alts(ean) {
      var p = BY[ean]; if (!p) return '';
      var same = P.filter(function (x) { return x.c === p.c && x.id !== p.id; }).slice(0, 4);
      return '<details class="s30-alt"><summary>Thay thế</summary><p>Mã đang dùng: <b>' + esc(p.n) + '</b> · ' + esc(p.qc) + ' · ' + coName(p.co) + '</p>' + (same.length ? '<p>Lựa chọn khác trên FOOD2BIZ:</p><ul>' + same.map(function (x) { return '<li>' + esc(x.n) + ' <button type="button" class="s30-l" data-q30="' + x.id + '">Hỏi giá</button></li>'; }).join('') + '</ul>' : '') + '<p>Hoặc dùng loại bếp đang mua: nhập giá của anh/chị vào bảng.</p><button type="button" class="s30-b s30-b-s s30-b-o" data-q30="' + p.id + '">Hỏi giá mã này</button></details>';
    }
    function draw() {
      var r = RM[cur], k = st.n / r.sv, total = 0, miss = 0;
      var rows = r.ing.map(function (g, i) {
        var q = g[1] * k, u = g[2], pr = st.pr[i] || {}, price = num(pr.p), per = numd(pr.per) || unitBase(u), c = price >= 0 && !isNaN(price) ? q / per * price : NaN;
        if (isNaN(c)) miss++; else total += c;
        return '<tr data-i="' + i + '"><td data-l="Nguyên liệu"><b>' + esc(g[0]) + '</b>' + (g[3] ? '<small class="s30-src s30-fb">Có trên FOOD2BIZ</small>' : '<small class="s30-src">Bếp tự mua</small>') + '</td>' +
          '<td data-l="Lượng cho ' + st.n + ' suất"><b>' + nf(q, u === 'g' || u === 'ml' ? 0 : 2) + ' ' + esc(u) + '</b></td>' +
          '<td data-l="Giá bếp đang mua"><span class="s30-pr"><input data-p value="' + esc(pr.p || '') + '" inputmode="numeric" placeholder="đ"><i>đ cho</i><input data-per value="' + esc(pr.per || unitBase(u)) + '" inputmode="decimal"><i>' + esc(u) + '</i></span></td>' +
          '<td data-l="Thành tiền">' + (isNaN(c) ? '<span class="s30-mut">chưa nhập giá</span>' : '<b>' + nf(c) + ' đ</b>') + '</td>' +
          '<td>' + (g[3] ? alts(g[3]) : '') + '</td></tr>';
      }).join('');
      var sold = num(st.sold) > 0 ? num(st.sold) : st.n, per = total / sold, other = num(st.other);
      root.innerHTML = '<div class="s30-cf"><label>Món<select data-rec>' + ids.map(function (i) { return '<option value="' + i + '"' + (i === cur ? ' selected' : '') + '>' + esc(RM[i].t) + '</option>'; }).join('') + '</select></label>' +
        '<label>Nấu cho<input data-n value="' + st.n + '" inputmode="numeric"><i>suất</i></label><label>Số suất thực bán được<input data-sold value="' + esc(st.sold) + '" inputmode="numeric"><i>suất</i></label><label>Chi phí khác mỗi suất (tùy chọn)<input data-other value="' + esc(st.other) + '" inputmode="numeric" placeholder="gas, bao bì, nhân công"><i>đ</i></label></div>' +
        '<div class="s30-tw"><table class="s30-tb s30-ct"><thead><tr><th>Nguyên liệu</th><th>Lượng cho ' + st.n + ' suất</th><th>Giá bếp đang mua</th><th>Thành tiền</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
        '<div class="s30-kpi s30-ck2"><span><small>Giá vốn nguyên liệu cả mẻ</small><b>' + (total ? nf(total) + ' đ' : '—') + '</b></span><span><small>Giá vốn nguyên liệu mỗi suất bán được</small><b>' + (total ? nf(per) + ' đ' : '—') + '</b></span><span><small>Chi phí phục vụ ước tính mỗi suất</small><b>' + (total && other >= 0 ? nf(per + other) + ' đ' : '—') + '</b></span></div>' +
        '<p class="s30-note">' + (miss ? 'Còn ' + miss + ' nguyên liệu chưa nhập giá nên tổng chưa đủ. ' : '') + 'Giá vốn nguyên liệu chỉ gồm nguyên liệu; chi phí phục vụ cộng thêm phần anh/chị nhập ở ô chi phí khác. Bảng không có giá FOOD2BIZ: giá sỉ của nhà cung cấp gửi riêng khi anh/chị yêu cầu báo giá. Dòng "phần" là gia vị tính gộp cho cả mẻ.</p>';
    }
    function save() { store.set(K + cur, st); }
    root.addEventListener('change', function (e) {
      var t = e.target;
      if (t.matches('[data-rec]')) { cur = t.value; init(); draw(); return; }
      if (t.matches('[data-n]')) { var v = Math.max(1, Math.round(num(t.value) || 1)); if (num(st.sold) === st.n || !st.sold) st.sold = v; st.n = v; save(); draw(); return; }
      if (t.matches('[data-sold]')) { st.sold = t.value; save(); draw(); return; }
      if (t.matches('[data-other]')) { st.other = t.value; save(); draw(); return; }
      var tr = t.closest('tr[data-i]'); if (tr) { var i = +tr.dataset.i; st.pr[i] = st.pr[i] || {}; if (t.matches('[data-p]')) st.pr[i].p = t.value; if (t.matches('[data-per]')) st.pr[i].per = t.value; save(); draw(); }
    });
    root.addEventListener('click', function (e) { var b = e.target.closest('[data-q30]'); if (b) addQ(b.dataset.q30, 1); });
    root.addEventListener('s30:rec', function (e) { var id = e.detail; if (!RM[id]) return; if (ids.indexOf(id) < 0) ids.push(id); cur = id; init(); draw(); });
    init(); draw();
  }

  /* ---------- 5. Hỏi giá theo số lượng ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-askq]'); if (!b) return;
    var box = b.closest('[data-qrow]'), q = box ? Math.max(1, Math.round(num(($('[data-qn]', box) || {}).value) || 1)) : 1;
    addQ(b.dataset.askq, q);
  });

  /* ---------- 6. Phiếu thử đồ uống (lưu trên máy) ---------- */
  function test30(root) {
    var K = 'f2b_test30_' + (root.getAttribute('data-key') || 'x'), v = store.get(K) || {};
    $$('[data-t]', root).forEach(function (el) { if (v[el.dataset.t] != null) { if (el.type === 'checkbox' || el.type === 'radio') el.checked = v[el.dataset.t] === el.value; else el.value = v[el.dataset.t]; } });
    root.addEventListener('input', function (e) { var t = e.target; if (!t.dataset.t) return; v[t.dataset.t] = (t.type === 'radio' || t.type === 'checkbox') ? (t.checked ? t.value : '') : t.value; store.set(K, v); });
    root.addEventListener('click', function (e) { if (e.target.closest('[data-tprint]')) { try { window.print(); } catch (x) {} } });
  }


  /* ---------- 7. Mã truy cập B2B (giai đoạn 2) ---------- */
  var CODE_RE = /^F2B-[A-Z0-9]{4,}$/i;
  function hasAccess() { var a = store.get('f2b_access'); return !!(a && CODE_RE.test(a.c || '')); }
  function codeBox(el) {
    var a = store.get('f2b_access');
    if (hasAccess()) { el.innerHTML = '<span class="s30-cok">Mã ' + esc(a.c.toUpperCase()) + ' · <button type="button" class="s30-l" data-cout>Thoát mã</button></span>'; return; }
    el.innerHTML = '<div class="s30-code"><label>Đã có mã truy cập?<input data-cin placeholder="F2B-XXXX" autocomplete="off" aria-label="Mã truy cập"></label><button type="button" class="s30-b s30-b-s" data-cgo>Mở khóa</button></div><p class="s30-note s30-cerr" hidden>Mã chưa đúng. Mã có dạng F2B-XXXX, chuyên viên gửi sau khi xác minh hồ sơ B2B.</p>';
  }
  function accessChanged() { $$('[data-code30]').forEach(codeBox); try { window.dispatchEvent(new Event('s30:access')); } catch (x) {} }
  document.addEventListener('click', function (e) {
    var go = e.target.closest('[data-cgo]'), out = e.target.closest('[data-cout]');
    if (go) { var box = go.closest('[data-code30]'), v = ($('[data-cin]', box) || {}).value || ''; v = v.trim();
      if (CODE_RE.test(v)) { store.set('f2b_access', { c: v, t: Date.now() }); toast('Đã mở khóa công cụ bằng mã truy cập'); accessChanged(); }
      else { var er = $('.s30-cerr', box); if (er) er.hidden = false; } }
    if (out) { try { localStorage.removeItem('f2b_access'); } catch (x) {} accessChanged(); }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.matches && e.target.matches('[data-cin]')) { e.preventDefault(); var b = $('[data-cgo]', e.target.closest('[data-code30]')); b && b.click(); } });

  /* ---------- 8. Gợi ý xác minh sau lần hỏi giá đầu (giai đoạn 1) ---------- */
  document.addEventListener('click', function (e) {
    if (!e.target.closest('[data-add],[data-askq],[data-q30],[data-addall]')) return;
    var seen = false; try { seen = sessionStorage.getItem('f2b_s1') === '1'; sessionStorage.setItem('f2b_s1', '1'); } catch (x) {}
    if (seen || hasAccess() || $('.s30-s1')) return;
    setTimeout(function () {
      var d = document.createElement('div'); d.className = 's30-s1'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Xem giá phân phối');
      d.innerHTML = '<button type="button" class="s30-s1x" aria-label="Đóng">×</button><b>Đã thêm vào yêu cầu báo giá</b><p>Yêu cầu báo giá nhanh nhận <b>giá niêm yết</b> (giá bán lẻ website), không cần ký hợp đồng. Nếu anh/chị là đơn vị kinh doanh, xác minh B2B để xem <b>giá phân phối</b> và mở toàn bộ công cụ, vẫn chưa cần ký hợp đồng.</p><div class="s30-next"><a class="s30-b s30-b-s" href="' + ROOT + '/dang-ky">Xác minh B2B</a><button type="button" class="s30-l s30-s1x">Để sau</button></div>';
      document.body.appendChild(d);
      d.addEventListener('click', function (ev) { if (ev.target.closest('.s30-s1x')) d.remove(); });
    }, 700);
  }, true);

  /* ---------- 9. Mặt bằng cả cửa hàng ---------- */
  function floor30(root) {
    var K = 'f2b_floor30_' + (root.getAttribute('data-key') || 'x');
    var st = store.get(K) || { W: 6, D: 12, door: 'giua', side: 'khong', who: { gd: 1, vp: 1 }, L: 2, sd: 0.5, tiers: 4, aisle: 1.2, ent: 2 };
    var COL = { mua: '#E9A23B', kho: '#3B6FD8', giavi: '#7A5AC8', ngot: '#D9719D', nuoc: '#1F9BB0', qua: '#C0392B', cash: '#2D2F36', nk: '#1D6B5C' };
    function zones() {
      var w = st.who, Z = { back: ['nuoc', 'Nước giải khát, sữa, tủ mát', 'Nhóm khách mua thường xuyên đặt cuối cửa hàng để khách đi qua các kệ khác'],
        left: ['kho', w.gd ? 'Gạo, đường, dầu ăn, gia vị' : 'Mì, thực phẩm khô, gia vị', w.gd ? 'Hàng nặng, mua theo tuần của gia đình: kệ áp tường, tầng dưới chịu lực' : 'Hàng thiết yếu mua lặp lại, dễ tìm theo tường'],
        right: ['ngot', w.sv ? 'Snack, bánh kẹo, đồ uống nhỏ' : w.vp ? 'Đồ ăn nhanh, mì ly, bánh, snack' : 'Bánh kẹo, đồ ăn vặt', w.sv || w.vp ? 'Khách ghé nhanh: đặt phía đường đi từ cửa vào' : 'Nhóm mua kèm, nhìn thấy khi đi dọc cửa hàng'],
        island: [['kho', 'Đồ hộp, mì, thực phẩm khô'], ['giavi', 'Gia vị, xốt, nước chấm'], ['ngot', 'Bánh, bơ, mứt, ăn sáng'], ['nk', 'Hàng nhập khẩu, hàng theo gu']],
        end: ['mua', 'Hàng mùa vụ, khuyến mãi, hàng mới', 'Đầu kệ hướng ra cửa là vị trí khách nhìn thấy đầu tiên'] };
      return Z;
    }
    function calc() {
      var W = st.W, D = st.D, L = st.L, sd = st.sd, a = st.aisle, e = st.ent, S = [], Z = zones(), warn = [];
      var nb = Math.floor((W - (st.side === 'sau' ? 1 : 0)) / L);
      for (var i = 0; i < nb; i++) S.push({ x: i * L, y: D - sd, w: L, h: sd, z: Z.back, pos: 'Tường sau' });
      var sideLen = D - e - sd;
      ['left', 'right'].forEach(function (k) {
        var n = Math.floor((sideLen - (st.side === (k === 'left' ? 'trai' : 'phai') ? 1 : 0)) / L);
        for (var j = 0; j < n; j++) S.push({ x: k === 'left' ? 0 : W - sd, y: e + j * L, w: sd, h: L, z: Z[k], pos: k === 'left' ? 'Tường trái' : 'Tường phải' });
      });
      var Wi = W - 2 * sd, gd = 2 * sd, runs = Math.max(0, Math.floor((Wi - a) / (gd + a))), Li = D - e - sd - a, u = Math.max(0, Math.floor(Li / L));
      if (runs < 1) warn.push('Mặt bằng hẹp: chỉ nên dùng kệ áp tường, chưa đặt kệ giữa.');
      if (u < 1 && runs >= 1) warn.push('Chiều sâu chưa đủ cho kệ giữa sau khi chừa khu cửa và lối đi.');
      var gap = runs ? (Wi - runs * gd) / (runs + 1) : 0;
      for (var r = 0; r < runs && u > 0; r++) {
        var iz = Z.island[r % Z.island.length], x0 = sd + gap + r * (gd + gap);
        for (var q = 0; q < u; q++) {
          var zz = q === 0 ? Z.end : [iz[0], iz[1], 'Kệ giữa hai mặt: mỗi dãy một nhóm, hàng liên quan đứng cạnh nhau'];
          S.push({ x: x0, y: e + a * 0.5 + q * L, w: gd, h: L, z: zz, pos: 'Kệ giữa dãy ' + (r + 1), two: 1 });
        }
      }
      var cx = st.door === 'trai' ? sd + 0.3 : st.door === 'phai' ? W - sd - 1.8 : Math.max(sd + 0.3, W - sd - 1.8);
      return { S: S, warn: warn, cash: { x: cx, y: 0.5, w: 1.5, h: 0.6 }, runs: runs, u: u };
    }
    function draw() {
      var R0 = calc(), S = R0.S, W = st.W, D = st.D, pxw = Math.min(root.clientWidth - 20, 560), sc = pxw / W, ph = D * sc;
      var faces = S.reduce(function (t, s) { return t + (s.two ? 2 : 1); }, 0), len = faces * st.L;
      var dx = st.door === 'trai' ? 0.8 : st.door === 'phai' ? W - 2.2 : W / 2 - 0.7;
      var svg = '<svg viewBox="-4 -4 ' + (pxw + 8) + ' ' + (ph + 26) + '" width="' + (pxw + 8) + '" height="' + (ph + 26) + '" role="img" aria-label="Sơ đồ mặt bằng">' +
        '<rect x="0" y="0" width="' + pxw + '" height="' + ph + '" fill="#FBFAF7" stroke="#2D2F36" stroke-width="3"/>' +
        '<rect x="0" y="0" width="' + pxw + '" height="' + (st.ent * sc) + '" fill="#F1EEE7"/>' +
        '<line x1="' + dx * sc + '" y1="0" x2="' + (dx + 1.4) * sc + '" y2="0" stroke="#FBFAF7" stroke-width="6"/><text x="' + (dx + 0.7) * sc + '" y="' + (ph + 18) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#2D2F36">▲ CỬA CHÍNH (mặt tiền)</text>' +
        (st.side === 'sau' ? '<line x1="' + (W - 1.2) * sc + '" y1="' + ph + '" x2="' + (W - 0.2) * sc + '" y2="' + ph + '" stroke="#FBFAF7" stroke-width="6"/>' : '') +
        (st.side === 'trai' ? '<line x1="0" y1="' + (D - 2) * sc + '" x2="0" y2="' + (D - 1) * sc + '" stroke="#FBFAF7" stroke-width="6"/>' : '') +
        (st.side === 'phai' ? '<line x1="' + pxw + '" y1="' + (D - 2) * sc + '" x2="' + pxw + '" y2="' + (D - 1) * sc + '" stroke="#FBFAF7" stroke-width="6"/>' : '') +
        S.map(function (s, i) { return '<g><rect x="' + s.x * sc + '" y="' + (ph - (s.y + s.h) * sc) + '" width="' + Math.max(2, s.w * sc - 1) + '" height="' + Math.max(2, s.h * sc - 1) + '" fill="' + COL[s.z[0]] + '" rx="2"/><text x="' + (s.x + s.w / 2) * sc + '" y="' + (ph - (s.y + s.h / 2) * sc + 4) + '" text-anchor="middle" font-size="10" font-weight="800" fill="#fff">' + (i + 1) + '</text></g>'; }).join('') +
        '<rect x="' + R0.cash.x * sc + '" y="' + (ph - (R0.cash.y + R0.cash.h) * sc) + '" width="' + R0.cash.w * sc + '" height="' + R0.cash.h * sc + '" fill="' + COL.cash + '" rx="2"/><text x="' + (R0.cash.x + R0.cash.w / 2) * sc + '" y="' + (ph - (R0.cash.y + R0.cash.h) * sc - 4) + '" text-anchor="middle" font-size="10" font-weight="700" fill="#2D2F36">Quầy thu ngân</text>' +
        '</svg>';
      var rows = S.map(function (s, i) { return '<tr><td class="s30-n">' + (i + 1) + '</td><td data-l="Vị trí">' + esc(s.pos) + '</td><td data-l="Kích thước">' + nf(s.h > s.w ? s.h : s.w, 1) + ' m × ' + nf(s.h > s.w ? s.w : s.h, 2) + ' m' + (s.two ? ' · hai mặt' : '') + '</td><td data-l="Nhóm hàng"><i class="s30-dot" style="background:' + COL[s.z[0]] + '"></i>' + esc(s.z[1]) + '</td><td data-l="Lý do"><small>' + esc(s.z[2]) + '</small></td></tr>'; }).join('');
      var who = { gd: 'Gia đình', vp: 'Văn phòng', sv: 'Học sinh, sinh viên' };
      root.innerHTML = '<div class="s30-fl"><div class="s30-fin"><div class="s30-f">' +
        '<label>Chiều ngang mặt tiền<input data-fl="W" value="' + nf(st.W, 1) + '" inputmode="decimal"><i>m</i></label><label>Chiều sâu<input data-fl="D" value="' + nf(st.D, 1) + '" inputmode="decimal"><i>m</i></label>' +
        '<label>Cửa chính<select data-fs="door"><option value="trai"' + (st.door === 'trai' ? ' selected' : '') + '>Bên trái mặt tiền</option><option value="giua"' + (st.door === 'giua' ? ' selected' : '') + '>Giữa mặt tiền</option><option value="phai"' + (st.door === 'phai' ? ' selected' : '') + '>Bên phải mặt tiền</option></select></label>' +
        '<label>Cửa phụ<select data-fs="side"><option value="khong"' + (st.side === 'khong' ? ' selected' : '') + '>Không có</option><option value="sau"' + (st.side === 'sau' ? ' selected' : '') + '>Tường sau</option><option value="trai"' + (st.side === 'trai' ? ' selected' : '') + '>Tường trái</option><option value="phai"' + (st.side === 'phai' ? ' selected' : '') + '>Tường phải</option></select></label></div>' +
        '<fieldset class="s30-fw"><legend>Tệp khách quanh điểm bán</legend>' + Object.keys(who).map(function (k) { return '<label class="s30-ck"><input type="checkbox" data-fw value="' + k + '"' + (st.who[k] ? ' checked' : '') + '><span>' + who[k] + '</span></label>'; }).join('') + '</fieldset>' +
        '<div class="s30-f"><label>Kệ dài<input data-fl="L" value="' + nf(st.L, 1) + '" inputmode="decimal"><i>m</i></label><label>Sâu mỗi mặt kệ<input data-fl="sd" value="' + nf(st.sd, 2) + '" inputmode="decimal"><i>m</i></label><label>Số tầng<input data-fl="tiers" value="' + st.tiers + '" inputmode="numeric"></label><label>Lối đi<input data-fl="aisle" value="' + nf(st.aisle, 1) + '" inputmode="decimal"><i>m</i></label></div></div>' +
        '<div class="s30-fout"><div class="s30-kpi"><span><b>' + S.length + '</b> kệ</span><span><b>' + faces + '</b> mặt kệ</span><span><b>' + nf(len, 1) + ' m</b> chiều dài trưng bày</span><span><b>' + faces * st.tiers + '</b> tầng kệ</span></div>' +
        (R0.warn.length ? '<p class="s30-warn">' + R0.warn.map(esc).join(' ') + '</p>' : '') + '<div class="s30-svg">' + svg + '</div></div></div>' +
        '<div class="s30-tw"><table class="s30-tb"><thead><tr><th>#</th><th>Vị trí</th><th>Kích thước</th><th>Nhóm hàng</th><th>Lý do</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
        '<p class="s30-note">Công thức tham khảo: chừa ' + nf(st.ent, 1) + ' m khu cửa và quầy thu ngân, lối đi ' + nf(st.aisle, 1) + ' m, kệ giữa hai mặt đặt dọc theo chiều sâu, đầu kệ hướng ra cửa dành cho hàng mùa vụ. Logic bố trí đang được chuyên gia setup siêu thị chuẩn hóa; không thay cho khảo sát tại chỗ (cột, ổ điện, tủ mát).</p>' +
        '<div class="s30-next"><a class="s30-b" href="#xep-ke">Xếp chi tiết từng kệ</a>' + (hasAccess() ? '<button type="button" class="s30-b s30-b-o" data-fprint>Xuất bản vẽ mặt bằng (in, lưu PDF)</button>' : '<span class="s30-note" style="margin:0">Xuất bản vẽ mặt bằng mở khi xác minh B2B.</span>') + '<a class="s30-l" href="' + ROOT + 'index.html#lien-he">Nhờ chuyên viên xem mặt bằng</a></div>';
    }
    root.addEventListener('change', function (e) {
      var t = e.target;
      if (t.dataset.fl) { var v = numd(t.value); if (v > 0) st[t.dataset.fl] = t.dataset.fl === 'tiers' ? Math.round(v) : v; }
      if (t.dataset.fs) st[t.dataset.fs] = t.value;
      if (t.hasAttribute('data-fw')) { if (t.checked) st.who[t.value] = 1; else delete st.who[t.value]; }
      store.set(K, st); draw();
    });
    root.addEventListener('click', function (e) { if (e.target.closest('[data-fprint]')) { var sec = root.closest('section'); document.body.classList.add('s30-print'); sec && sec.classList.add('s30-pt'); try { window.print(); } catch (x) {} setTimeout(function () { document.body.classList.remove('s30-print'); sec && sec.classList.remove('s30-pt'); }, 500); } });
    window.addEventListener('s30:access', draw);
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(draw, 200); });
    draw();
  }

  /* ---------- 10. Lãi và quay vòng vốn (tạp hóa) ---------- */
  function lai30(root) {
    var K = 'f2b_lai30', st = store.get(K) || [{ n: 'Món A (ví dụ)', gn: '240000', sl: '24', gb: '15000', bn: '2' }, { n: 'Món B (ví dụ)', gn: '300000', sl: '12', gb: '32000', bn: '0.5' }];
    function res(r) {
      var gn = num(r.gn), sl = numd(r.sl), gb = num(r.gb), bn = numd(r.bn);
      if (!(gn > 0 && sl > 0 && gb > 0)) return null;
      var cpu = gn / sl, lpu = gb - cpu, days = bn > 0 ? sl / bn : NaN;
      return { lpu: lpu, pct: lpu / gb * 100, lt: lpu * sl, days: days, lday: bn > 0 ? lpu * bn : NaN, turns: days > 0 ? 30 / days : NaN };
    }
    function draw() {
      var R = st.map(res), best = -1, bv = -Infinity;
      R.forEach(function (r, i) { if (r && r.lday > bv) { bv = r.lday; best = i; } });
      root.innerHTML = '<div class="s30-lai">' + st.map(function (r, i) {
        var x = R[i];
        return '<div class="s30-lc' + (i === best && R.filter(Boolean).length > 1 ? ' best' : '') + '"><input class="s30-ln" data-li="' + i + '" data-lk="n" value="' + esc(r.n) + '" aria-label="Tên món">' +
          '<div class="s30-f"><label>Giá nhập 1 thùng<input data-li="' + i + '" data-lk="gn" value="' + esc(r.gn) + '" inputmode="numeric"><i>đ</i></label><label>Số đơn vị/thùng<input data-li="' + i + '" data-lk="sl" value="' + esc(r.sl) + '" inputmode="decimal"></label><label>Giá bán lẻ 1 đơn vị<input data-li="' + i + '" data-lk="gb" value="' + esc(r.gb) + '" inputmode="numeric"><i>đ</i></label><label>Bán được mỗi ngày<input data-li="' + i + '" data-lk="bn" value="' + esc(r.bn) + '" inputmode="decimal"><i>đv</i></label></div>' +
          (x ? '<dl class="s30-lr"><div><dt>Lãi mỗi đơn vị</dt><dd>' + nf(x.lpu) + ' đ <small>(' + nf(x.pct, 1) + '% giá bán)</small></dd></div><div><dt>Lãi cả thùng</dt><dd>' + nf(x.lt) + ' đ</dd></div><div><dt>Bán hết 1 thùng</dt><dd>' + (isNaN(x.days) ? '—' : nf(x.days, 0) + ' ngày') + '</dd></div><div><dt>Vốn quay trong 30 ngày</dt><dd>' + (isNaN(x.turns) ? '—' : nf(x.turns, 1) + ' vòng') + '</dd></div><div class="s30-lhl"><dt>Lãi mang về mỗi ngày</dt><dd>' + (isNaN(x.lday) ? '—' : nf(x.lday) + ' đ') + '</dd></div></dl>' : '<p class="s30-note">Nhập giá nhập, số đơn vị và giá bán để xem lãi.</p>') +
          (i === best && R.filter(Boolean).length > 1 ? '<p class="s30-ok">Món này mang về nhiều lãi mỗi ngày hơn trên cùng chỗ kệ.</p>' : '') + '</div>';
      }).join('') + '</div><p class="s30-note">Món lãi cao mỗi đơn vị nhưng nằm kệ lâu có thể mang về ít hơn món lãi mỏng mà bán nhanh. Số "bán được mỗi ngày" lấy từ phiếu theo dõi nhập thử bên dưới. Hai món mẫu là số ví dụ, anh/chị gõ số của tiệm để thay.</p>';
    }
    root.addEventListener('change', function (e) { var t = e.target; if (t.dataset.li == null) return; st[+t.dataset.li][t.dataset.lk] = t.value; store.set(K, st); draw(); });
    draw();
  }

  /* ---------- 11. Form xác minh B2B (không ký hợp đồng) ---------- */
  function reg30(root) {
    root.addEventListener('click', function (e) {
      if (!e.target.closest('[data-regsend]')) return;
      var miss = $$('[required]', root).filter(function (i) { return i.type === 'checkbox' ? !i.checked : !i.value.trim(); });
      $$('.s30-bad', root).forEach(function (x) { x.classList.remove('s30-bad'); });
      if (miss.length) { miss.forEach(function (i) { i.classList.add('s30-bad'); }); miss[0].focus(); toast('Còn ' + miss.length + ' mục bắt buộc chưa điền'); return; }
      var name = ($('[name=ten]', root) || {}).value || '';
      root.classList.remove('p30-form');
      root.innerHTML = '<div class="s30-done"><span class="s30-lk">Giai đoạn 2 · đã nhận hồ sơ</span><h3>Cảm ơn ' + esc(name) + '. FOOD2BIZ đã nhận hồ sơ xác minh.</h3><ol><li>Chuyên viên kiểm tra thông tin đơn vị kinh doanh; hồ sơ cần làm rõ sẽ được gọi lại.</li><li>Khi xác minh xong, anh/chị nhận <b>mã truy cập</b> qua điện thoại hoặc Zalo đã đăng ký.</li><li>Nhập mã để xem <b>giá phân phối</b> và mở toàn bộ công cụ giải pháp. Chưa cần ký hợp đồng.</li></ol><p class="s30-note">Bản thử nghiệm: thông tin chưa được gửi đi đâu. Để xem trước phần mở khóa, nhập mã F2B-DEMO ở ô bên dưới.</p><div data-code30></div></div>';
      $$('[data-code30]', root).forEach(codeBox);
    });
  }

  /* ---------- 12. Chọn món cho bảng giá vốn từ thư viện công thức ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-setrec]'); if (!a) return;
    var c = $('[data-cost30]'); if (!c) return; e.preventDefault();
    c.dispatchEvent(new CustomEvent('s30:rec', { detail: a.dataset.setrec }));
    c.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  function boot() {
    $$('[data-th30]').forEach(th30);
    $$('[data-shelf30]').forEach(shelf30);
    $$('[data-nk30]').forEach(nk30);
    $$('[data-cost30]').forEach(cost30);
    $$('[data-test30]').forEach(test30);
    $$('[data-floor30]').forEach(floor30);
    $$('[data-lai30]').forEach(lai30);
    $$('[data-reg30]').forEach(reg30);
    $$('[data-code30]').forEach(codeBox);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

};
