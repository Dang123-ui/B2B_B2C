window.__F2B_RUN_X32 = function() {
/* FOOD2BIZ v32 — công cụ giải pháp
   [data-pg32]  xếp kệ (planogram) nhiều loại kệ, ảnh sản phẩm, cm, vị trí, bảng chỉnh
   [data-fl32]  sơ đồ cửa hàng, khu hàng tô màu
   [data-ai32]  trợ lý gợi ý mở quán (chạy trên máy, theo quy tắc ngành)
*/
(function () {
  'use strict';
  const FD = window.FUDII || {}, P = (FD.P || []).slice(), BY = {};
  P.forEach(p => { BY[p.id] = p; });
  const $ = (s, e) => (e || document).querySelector(s), $$ = (s, e) => Array.from((e || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nf = (n, d) => (n == null || isNaN(n)) ? '—' : Number(n).toLocaleString('vi-VN', { maximumFractionDigits: d == null ? 0 : d });
  const numd = v => { v = String(v == null ? '' : v).trim().replace(/\s/g, '').replace(',', '.'); return v === '' ? NaN : Number(v); };
  const ROOT = (() => { const r = document.body && document.body.getAttribute('data-root'); if (r != null) return r; const p = window.__PATH || location.pathname; return /\/(mo-hinh|giai-phap|danh-muc|san-pham|ban-tin|ecatalogue)\//.test(p) ? '../' : ''; })();
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } } };
  const toast = m => { if (window.F && F.toast) F.toast(esc(m), 'check'); };
  const addQ = (id, q) => { if (window.F && F.addQ) F.addQ(id, q || 1); };
  const coName = co => co === 'PKG' ? 'Phát Kiến Gia' : co === 'DT' ? 'Đồng Thắng' : '';
  const hasAccess = () => { try { return !!localStorage.getItem('f2b_access') || !!localStorage.getItem('f2b_dm29_auth') && localStorage.getItem('f2b_dm29_auth') !== 'null'; } catch (e) { return false; } };
  const short = (n, m) => { n = String(n || ''); m = m || 34; return n.length > m ? n.slice(0, m - 1) + '…' : n; };

  /* ====================== DỮ LIỆU KỆ & BAO BÌ ====================== */
  // Loại kệ: rộng, sâu, chiều cao từng tầng (trên → dưới), chân kệ (cm)
  const SHELF = {
    gondola: { n: 'Kệ giữa lối (gondola) hàng khô', W: 120, D: 40, T: [28, 30, 32, 36, 48], base: 12, tip: 'Kệ đơn, kệ đôi phổ biến dài 90–120 cm, sâu 35–45 cm, 5–6 tầng.' },
    tuong: { n: 'Kệ áp tường', W: 120, D: 45, T: [30, 30, 32, 35, 38, 42], base: 12, tip: 'Cao hơn kệ giữa lối, tận dụng tường; tầng dưới sâu cho hàng nặng.' },
    tumat: { n: 'Tủ mát cửa kính (đồ uống, sữa)', W: 120, D: 55, T: [26, 28, 28, 30, 34], base: 20, tip: 'Tủ 2 cánh rộng khoảng 120 cm; tầng dưới cùng cho chai 1,5 L.' },
    tudong: { n: 'Tủ đông nằm (kem, hàng đông lạnh)', W: 150, D: 60, T: [22, 36], base: 45, tip: 'Nhìn từ trên xuống: giỏ treo phía trên, đáy tủ phía dưới.' },
    banhkeo: { n: 'Kệ bánh kẹo, snack', W: 90, D: 35, T: [26, 26, 26, 28, 30, 32], base: 10, tip: 'Snack nhẹ, cồng kềnh để tầng trên; kẹo nhỏ ngang tầm mắt trẻ em.' },
    giavi: { n: 'Kệ gia vị, nước chấm, dầu ăn', W: 120, D: 40, T: [26, 30, 32, 34, 36], base: 12, tip: 'Chai cao (dầu 1 L, nước mắm) cần tầng từ 30 cm.' },
    hoapham: { n: 'Kệ hóa phẩm, giặt rửa', W: 120, D: 45, T: [32, 34, 36, 40, 46], base: 12, tip: 'Tách xa khu thực phẩm; can, túi lớn để tầng dưới.' },
    chamsoc: { n: 'Kệ chăm sóc cá nhân', W: 90, D: 35, T: [24, 24, 26, 28, 30, 30], base: 10, tip: 'Mã nhỏ, nhiều biến thể: dùng nhiều mặt hẹp.' },
    daucke: { n: 'Đầu kệ khuyến mãi (end-cap)', W: 90, D: 45, T: [34, 36, 40, 46], base: 12, tip: 'Đặt ở đầu dãy, hướng lối chính: hàng mới, hàng mùa vụ, khuyến mãi.' },
    thungan: { n: 'Kệ cạnh quầy thu ngân', W: 60, D: 25, T: [16, 16, 18, 18], base: 60, tip: 'Món nhỏ, giá thấp, dễ mua thêm khi xếp hàng thanh toán.' },
    hangnang: { n: 'Kệ hàng nặng (gạo, dầu can, thùng nước)', W: 120, D: 50, T: [40, 46, 50], base: 10, tip: 'Tầng thấp, chịu tải; không xếp quá tầm ngực.' },
    nhapkhau: { n: 'Kệ hàng nhập khẩu (đồ hộp, xốt, pasta)', W: 100, D: 40, T: [28, 30, 30, 32, 34], base: 12, tip: 'Nhóm theo quốc gia hoặc theo bữa ăn để khách dễ chọn.' }
  };
  const SH_ORDER = ['gondola', 'tuong', 'tumat', 'tudong', 'banhkeo', 'giavi', 'hoapham', 'chamsoc', 'daucke', 'thungan', 'hangnang', 'nhapkhau'];
  // Nhóm hàng: màu
  const GRP = {
    uong: ['Đồ uống', '#2F6FE4'], sua: ['Sữa, sữa chua', '#3FA9D6'], kho: ['Mì, thực phẩm khô', '#E58A2E'], giavi: ['Gia vị, nước chấm, dầu', '#D9483B'],
    banh: ['Bánh kẹo, snack', '#A05AD1'], dohop: ['Đồ hộp', '#2E9E5B'], hoapham: ['Hóa phẩm, giặt rửa', '#6C6FD8'], chamsoc: ['Chăm sóc cá nhân', '#D6A21E'],
    mebe: ['Mẹ và bé', '#E86A9A'], dong: ['Đông lạnh', '#13A8B8'], nhapkhau: ['Hàng nhập khẩu', '#0A3BA8'], qua: ['Quà Tết, khuyến mãi', '#C2410C']
  };
  // Bao bì chuẩn (kích thước tham khảo, cm): [id, nhóm, tên, rộng mặt, sâu, cao, chồng tầng?]
  const PK = [
    ['lon330', 'uong', 'Lon 330 ml (nước ngọt, bia)', 6.7, 6.7, 11.5, 0], ['lon330s', 'uong', 'Lon cao 330 ml', 5.8, 5.8, 14.6, 0], ['lon500', 'uong', 'Lon 500 ml', 6.6, 6.6, 16.8, 0],
    ['pet500', 'uong', 'Chai nhựa 330–500 ml', 6.5, 6.5, 21, 0], ['pet15', 'uong', 'Chai nhựa 1,5 L', 9, 9, 31, 0], ['hop1l', 'uong', 'Hộp giấy 1 L (nước ép, sữa)', 9.5, 6.3, 19.5, 0], ['thung24', 'uong', 'Thùng 24 lon', 40, 27, 12.5, 1],
    ['hop180', 'sua', 'Hộp sữa giấy 180 ml', 5.2, 4, 11, 0], ['loc4', 'sua', 'Lốc 4 hộp sữa 180 ml', 10.5, 8, 11, 0], ['suachua', 'sua', 'Lốc 4 hũ sữa chua', 13, 6.5, 6.5, 1], ['suabot', 'sua', 'Lon sữa bột 800–900 g', 12.7, 12.7, 17.5, 0],
    ['migoi', 'kho', 'Gói mì ăn liền (dựng đứng)', 13, 4, 18, 0], ['mily', 'kho', 'Ly, tô mì ăn liền', 9.5, 9.5, 10.5, 1], ['gao2', 'kho', 'Túi gạo 2 kg', 18, 9, 30, 0], ['gao5', 'kho', 'Túi gạo 5 kg', 30, 10, 45, 0], ['duong', 'kho', 'Túi đường, bột 1 kg', 13, 8, 22, 0], ['mivi', 'kho', 'Gói mì Ý, nui 500 g (dựng)', 7, 4, 27, 0],
    ['dau1l', 'giavi', 'Chai dầu ăn 1 L', 9, 6, 31, 0], ['dau5l', 'giavi', 'Can dầu ăn 5 L', 17, 11.5, 31, 0], ['nuocmam', 'giavi', 'Chai nước mắm, nước tương 500–750 ml', 7, 7, 27, 0], ['hatnem', 'giavi', 'Gói hạt nêm, bột ngọt 400 g', 16, 5, 24, 0], ['hu', 'giavi', 'Hũ xốt, tương 250–700 g', 8, 8, 13, 0], ['chaitc', 'giavi', 'Chai tương ớt, tương cà 250 g', 6, 5, 19, 0],
    ['snack', 'banh', 'Gói snack 40–70 g', 16, 7, 24, 0], ['banhgoi', 'banh', 'Gói bánh quy (dựng)', 14, 5, 20, 0], ['banhhop', 'banh', 'Hộp bánh 150–300 g', 20, 7, 13, 1], ['keogoi', 'banh', 'Gói kẹo 100–150 g', 15, 5, 22, 0], ['keohop', 'banh', 'Hộp kẹo, socola nhỏ', 10, 6, 14, 0],
    ['lonnho', 'dohop', 'Lon dẹt 85–185 g (cá, pate)', 8.5, 8.5, 4.5, 1], ['loncn', 'dohop', 'Hộp thịt chữ nhật 340 g', 10.5, 6, 8.5, 1], ['lontron', 'dohop', 'Lon tròn 400 g (bắp, đậu, sữa đặc)', 7.5, 7.5, 11, 1],
    ['giat3', 'hoapham', 'Túi bột giặt 3 kg', 30, 10, 42, 0], ['nuocgiat', 'hoapham', 'Can, túi nước giặt 3–4 kg', 22, 13, 28, 0], ['ruachen', 'hoapham', 'Chai nước rửa chén 750 ml', 10, 6, 24, 0], ['laysan', 'hoapham', 'Chai lau sàn 1 L', 10, 7, 27, 0],
    ['daugoi', 'chamsoc', 'Chai dầu gội, sữa tắm 650 ml', 9, 5.5, 25, 0], ['kemdr', 'chamsoc', 'Hộp kem đánh răng (dựng)', 5, 4.5, 20, 0], ['giayvs', 'chamsoc', 'Bịch giấy vệ sinh 10 cuộn', 42, 21, 11.5, 1], ['bvs', 'chamsoc', 'Gói băng vệ sinh', 14, 6, 19, 0],
    ['ta', 'mebe', 'Bịch tã giấy', 35, 15, 40, 0], ['khanuot', 'mebe', 'Gói khăn ướt', 20, 7, 11, 1],
    ['kem1l', 'dong', 'Hộp kem 1 L', 16, 10, 9, 1], ['donggoi', 'dong', 'Gói đông lạnh (xúc xích, viên)', 22, 30, 4, 1], ['pizza', 'dong', 'Hộp pizza đông lạnh', 27, 27, 4, 1],
    ['quatet', 'qua', 'Hộp quà Tết', 30, 10, 22, 0]
  ];
  const PKM = {}; PK.forEach(k => { PKM[k[0]] = k; });
  // kích thước tham khảo cho mã FOOD2BIZ
  const REP = {
    'lon-nho': ['lonnho', 8.5, 8.5, 4.5, 1], 'lon-cn-nho': ['loncn', 9.5, 5.5, 6, 1], 'lon-cn': ['loncn', 10.5, 6, 8.5, 1], 'lon-tron': ['lontron', 7.5, 7.5, 11, 1], 'lon-tron-lon': ['lontron', 8.5, 8.5, 11.5, 1],
    'hop-giay-1l': ['hop1l', 9.5, 6.5, 20, 0], 'hop-giay-nho': ['hop180', 5, 4, 11, 0], 'chai-1l': ['dau1l', 8, 8, 29, 0], 'chai-500': ['nuocmam', 6.5, 6.5, 22, 0],
    'hu-nho': ['hu', 7.5, 7.5, 12, 0], 'hu-lon': ['hu', 11, 11, 16, 0], 'goi-mi-y': ['mivi', 7, 4, 27, 0], 'keo-hop': ['keohop', 10, 6, 14, 0], 'pizza': ['pizza', 27, 27, 4, 1]
  };
  function repOf(p) {
    const n = p.n, q = p.qc || '';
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
  const CATN = {}; (FD.CATS || []).forEach(c => { if (c && c.id) CATN[c.id] = c.n || c.t || c.id; });
  const CATL = { thit: 'Thịt hộp', haisan: 'Cá, hải sản hộp', dau: 'Dầu ô liu, giấm', cotdua: 'Nước cốt dừa', xot: 'Mayonnaise, xốt chấm', xotmy: 'Xốt mì Ý, súp', pasta: 'Mì Ý, nui', rau: 'Bắp, rau củ hộp', traicay: 'Trái cây ngâm', nuocep: 'Nước ép, nước dừa', spread: 'Bơ đậu phộng, mứt', phache: 'Nguyên liệu pha chế', pizza: 'Pizza đông lạnh' };
  const catName = c => CATL[c] || CATN[c] || c;
  const GOF = { nuocep: 'uong', phache: 'uong', pizza: 'dong' };
  function fbItem(id, f, t) {
    const p = BY[id]; if (!p) return null; const r = REP[repOf(p)];
    return { src: 'fb', ref: id, n: p.n, g: GOF[p.c] || 'nhapkhau', pk: r[0], w: r[1], d: r[2], h: r[3], st: r[4], f: f || 1, t: t == null ? -1 : t, img: p.img ? ROOT + p.img : '' };
  }
  function ownItem(n, pk, f, t, dims) {
    const k = PKM[pk] || PKM.hu; dims = dims || [];
    return { src: 'own', n: n || k[2], g: k[1], pk: k[0], w: dims[0] || k[3], d: dims[1] || k[4], h: dims[2] || k[5], st: k[6], f: f || 1, t: t == null ? -1 : t };
  }
  const fbIds = cs => P.filter(p => cs.indexOf(p.c) >= 0).map(p => p.id);
  // Bộ mẫu theo loại kệ
  const PRESET = {
    gondola: () => [ownItem('Mì gói vị tôm', 'migoi', 3), ownItem('Mì gói vị bò', 'migoi', 2), ownItem('Mì ly', 'mily', 3), ownItem('Gói mì Ý 500 g', 'mivi', 2), ownItem('Đường cát 1 kg', 'duong', 2), ownItem('Bột chiên giòn', 'duong', 2), ownItem('Gạo thơm 2 kg', 'gao2', 3), ownItem('Gạo 5 kg', 'gao5', 2)].concat(fbIds(['rau', 'thit']).slice(0, 4).map(id => fbItem(id, 2))),
    tuong: () => [ownItem('Nước giặt 3,8 kg', 'nuocgiat', 2), ownItem('Bột giặt 3 kg', 'giat3', 2), ownItem('Nước rửa chén', 'ruachen', 3), ownItem('Nước lau sàn', 'laysan', 2), ownItem('Dầu gội', 'daugoi', 3), ownItem('Sữa tắm', 'daugoi', 3), ownItem('Kem đánh răng', 'kemdr', 4), ownItem('Giấy vệ sinh', 'giayvs', 2)],
    tumat: () => [ownItem('Nước ngọt lon', 'lon330', 6), ownItem('Bia lon', 'lon330s', 6), ownItem('Nước suối 500 ml', 'pet500', 6), ownItem('Trà xanh chai', 'pet500', 5), ownItem('Nước ngọt 1,5 L', 'pet15', 4), ownItem('Sữa hộp 180 ml', 'loc4', 4), ownItem('Sữa chua', 'suachua', 4)].concat(fbIds(['nuocep']).slice(0, 3).map(id => fbItem(id, 2))),
    tudong: () => [ownItem('Kem hộp 1 L', 'kem1l', 6), ownItem('Xúc xích đông lạnh', 'donggoi', 3), ownItem('Cá viên', 'donggoi', 2)].concat(fbIds(['pizza']).slice(0, 3).map(id => fbItem(id, 1))),
    banhkeo: () => [ownItem('Snack khoai tây', 'snack', 3), ownItem('Snack bắp', 'snack', 2), ownItem('Bánh quy bơ', 'banhgoi', 3), ownItem('Bánh xốp', 'banhgoi', 2), ownItem('Bánh hộp', 'banhhop', 2), ownItem('Kẹo dẻo', 'keogoi', 3), ownItem('Kẹo trái cây', 'keogoi', 2), ownItem('Socola hộp', 'keohop', 3)].concat(fbIds(['spread']).slice(0, 2).map(id => fbItem(id, 2))),
    giavi: () => [ownItem('Nước mắm 500 ml', 'nuocmam', 4), ownItem('Nước tương', 'nuocmam', 3), ownItem('Dầu ăn 1 L', 'dau1l', 4), ownItem('Hạt nêm', 'hatnem', 3), ownItem('Tương ớt', 'chaitc', 3)].concat(fbIds(['xot', 'xotmy', 'dau']).slice(0, 5).map(id => fbItem(id, 2))),
    hoapham: () => PRESET.tuong().slice(0, 4).concat([ownItem('Nước giặt túi', 'nuocgiat', 2), ownItem('Nước rửa tay', 'ruachen', 3)]),
    chamsoc: () => [ownItem('Dầu gội', 'daugoi', 4), ownItem('Sữa tắm', 'daugoi', 4), ownItem('Kem đánh răng', 'kemdr', 6), ownItem('Băng vệ sinh', 'bvs', 4), ownItem('Khăn ướt', 'khanuot', 3), ownItem('Giấy vệ sinh', 'giayvs', 2)],
    daucke: () => [ownItem('Hộp quà Tết', 'quatet', 3), ownItem('Bánh hộp Tết', 'banhhop', 3)].concat(fbIds(['traicay', 'nuocep', 'thit']).slice(0, 6).map(id => fbItem(id, 2))),
    thungan: () => [ownItem('Kẹo cao su', 'keohop', 4), ownItem('Socola thanh', 'keohop', 3), ownItem('Kẹo gói nhỏ', 'keogoi', 2), ownItem('Khăn giấy bỏ túi', 'khanuot', 2)],
    hangnang: () => [ownItem('Gạo 5 kg', 'gao5', 3), ownItem('Dầu ăn can 5 L', 'dau5l', 4), ownItem('Thùng nước ngọt 24 lon', 'thung24', 2), ownItem('Bột giặt 3 kg', 'giat3', 2)],
    nhapkhau: () => fbIds(['pasta']).slice(0, 3).map(id => fbItem(id, 2)).concat(fbIds(['xotmy']).slice(0, 3).map(id => fbItem(id, 2)), fbIds(['dau']).slice(0, 2).map(id => fbItem(id, 2)), fbIds(['thit', 'haisan']).slice(0, 5).map(id => fbItem(id, 2)), fbIds(['cotdua', 'spread']).slice(0, 4).map(id => fbItem(id, 2)))
  };

  /* ====================== 1. XẾP KỆ ====================== */
  function pg32(root) {
    const KEY = 'f2b_pg32_' + (root.getAttribute('data-key') || 'x');
    const types = (root.getAttribute('data-types') || SH_ORDER.join(',')).split(',').filter(k => SHELF[k]);
    let nid = 1, S, sel = { tab: 'fb', q: '', cat: '', page: 0, grp: '', pk: '', hi: null, addT: -1 };
    function fresh(type) {
      const s = SHELF[type];
      S = { type, W: s.W, D: s.D, T: s.T.slice(), base: s.base, items: [] };
      (PRESET[type] ? PRESET[type]() : []).filter(Boolean).forEach(i => { i.k = nid++; S.items.push(i); });
      auto(true);
    }
    const saved = store.get(KEY);
    if (saved && saved.items && SHELF[saved.type]) { S = saved; S.items.forEach(i => { i.k = nid++; }); } else fresh(root.getAttribute('data-type') || types[0]);

    /* tự xếp: nhỏ – nhẹ lên trên, cao – nặng xuống dưới, giãn mặt cho đủ chiều ngang */
    function auto(keepF) {
      const n = S.T.length, used = S.T.map(() => 0);
      // cao trước: mỗi món vào tầng còn trống nhiều nhất trong các tầng đủ cao (ưu tiên tầng thấp cho hàng nặng)
      const list = S.items.slice().sort((a, b) => b.h - a.h || (a.g > b.g ? 1 : -1));
      list.forEach(it => {
        if (!keepF) it.f = 1;
        const cand = []; for (let t = 0; t < n; t++) if (it.h <= S.T[t] && it.d <= S.D) cand.push(t);
        if (!cand.length) { it.t = n - 1; return; }
        cand.sort((a, b) => (S.W - used[b]) - (S.W - used[a]) || (it.h > 20 ? b - a : a - b));
        let t = cand[0];
        if (used[t] + it.f * it.w > S.W) it.f = Math.max(1, Math.floor((S.W - used[t]) / it.w));
        it.t = t; used[t] += it.f * it.w;
      });
      for (let t = 0; t < n; t++) {
        const on = list.filter(i => i.t === t && i.h <= S.T[t]); let grew = true;
        while (grew) { grew = false; on.forEach(i => { if (i.f < 8 && used[t] + i.w <= S.W) { i.f++; used[t] += i.w; grew = true; } }); }
      }
      S.items.sort((a, b) => a.t - b.t || (a.g > b.g ? 1 : a.g < b.g ? -1 : 0) || (a.src > b.src ? 1 : -1));
    }

    function calc() {
      const tiers = S.T.map(h => ({ h, used: 0, placed: [], bad: [] }));
      S.items.forEach(it => {
        const T = tiers[Math.max(0, Math.min(tiers.length - 1, it.t))]; it.t = tiers.indexOf(T);
        const r = { it, f: it.f, deep: 0, stack: 0, cap: 0, st: 'ok', msg: '' };
        if (it.h > T.h) { r.st = 'cao'; r.msg = 'Quá cao: cao ' + nf(it.h, 1) + ' cm, tầng ' + nf(T.h, 1) + ' cm'; }
        else if (it.d > S.D) { r.st = 'sau'; r.msg = 'Quá sâu: sâu ' + nf(it.d, 1) + ' cm, kệ ' + nf(S.D, 1) + ' cm'; }
        else {
          const fit = Math.floor((S.W - T.used + 1e-6) / it.w);
          if (fit < 1) { r.st = 'ngang'; r.msg = 'Hết chỗ ngang trên tầng này'; r.f = 0; }
          else {
            if (fit < it.f) { r.f = fit; r.st = 'bot'; r.msg = 'Chỉ đủ ' + fit + ' mặt'; }
            r.x = T.used; T.used += r.f * it.w;
            r.deep = Math.max(1, Math.floor(S.D / it.d)); r.stack = it.st ? Math.max(1, Math.floor(T.h / it.h)) : 1; r.cap = r.f * r.deep * r.stack;
          }
        }
        it._r = r; (r.cap ? T.placed : T.bad).push(r);
      });
      // vị trí đánh số theo tầng
      let pos = 0; tiers.forEach((T, ti) => { T.placed.forEach((r, i) => { r.pos = i + 1; r.code = 'T' + (ti + 1) + '-' + String(i + 1).padStart(2, '0'); pos++; }); T.bad.forEach(r => { r.pos = 0; r.code = 'T' + (ti + 1) + '-—'; }); });
      return tiers;
    }
    function heightFromFloor() { let y = S.base; const arr = []; for (let t = S.T.length - 1; t >= 0; t--) { arr[t] = [y, y + S.T[t]]; y += S.T[t] + 2; } return { arr, top: y }; }

    function drawShelf(tiers) {
      const HF = heightFromFloor();
      const sc = Math.max(3.2, Math.min(6.2, 640 / S.W)); // px/cm
      const Wpx = Math.round(S.W * sc);
      let ticks = ''; for (let c = 0; c <= S.W; c += 10) ticks += `<i style="left:${c * sc}px"><b>${c}</b></i>`;
      const rows = tiers.map((T, ti) => {
        const hpx = Math.round(Math.max(56, Math.min(150, T.h * sc * 0.9)));
        const eye = HF.arr[ti] && (HF.arr[ti][0] + HF.arr[ti][1]) / 2 >= 110 && (HF.arr[ti][0] + HF.arr[ti][1]) / 2 <= 165;
        const blocks = T.placed.map(r => {
          const it = r.it, c = (GRP[it.g] || GRP.kho)[1], w = r.f * it.w * sc, ih = Math.min(1, it.h / T.h) * (hpx - 8);
          const one = Math.max(10, it.w * sc - 2);
          const face = it.img ? `<img src="${esc(it.img)}" alt="" loading="lazy" style="width:${one}px;height:${ih}px">` : `<span class="pg-c" style="width:${one}px;height:${ih}px;background:${c}"><em>${esc(short(it.n, Math.max(6, Math.round(one / 6))))}</em></span>`;
          let faces = ''; for (let i = 0; i < r.f; i++) faces += face;
          return `<div class="pg-b${sel.hi === it.k ? ' on' : ''}${r.st !== 'ok' ? ' warn' : ''}" draggable="true" data-k="${it.k}" style="width:${w}px;--c:${c}" title="${esc(it.n)} · ${r.f} mặt × ${r.deep} sâu${r.stack > 1 ? ' × ' + r.stack + ' chồng' : ''} = ${r.cap} đv"><span class="pg-n">${r.pos}</span><div class="pg-fc">${faces}</div><small>${esc(short(it.n, Math.max(8, Math.round(w / 6.5))))}</small></div>`;
        }).join('');
        const free = S.W - T.used;
        const bad = T.bad.length ? `<div class="pg-bad">${T.bad.map(r => `<button type="button" data-hi="${r.it.k}">⚠ ${esc(short(r.it.n, 26))} · ${esc(r.msg)}</button>`).join('')}</div>` : '';
        return `<div class="pg-row"><div class="pg-lab"><b>Tầng ${ti + 1}</b><span>${nf(T.h, 1)} cm cao</span><small>cách sàn ${nf(HF.arr[ti][0])}–${nf(HF.arr[ti][1])} cm</small>${eye ? '<em>Tầm mắt</em>' : ''}</div>
          <div class="pg-tier" data-tier="${ti}" style="width:${Wpx}px;height:${hpx}px">${blocks}${free > 0.5 ? `<span class="pg-free" style="width:${free * sc}px">còn ${nf(free, 1)} cm</span>` : ''}</div></div>${bad}`;
      }).join('');
      const used = S.items.reduce((a, i) => a + (i._r ? i._r.cap : 0), 0);
      const fill = tiers.reduce((a, T) => a + T.used, 0) / (S.W * tiers.length) * 100;
      const gs = {}; S.items.forEach(i => { gs[i.g] = 1; });
      return `<div class="pg-board"><div class="pg-head"><div><b>${esc(SHELF[S.type].n)}</b><span>Rộng ${nf(S.W)} cm · sâu ${nf(S.D)} cm · ${S.T.length} tầng · cao khoảng ${nf(HF.top)} cm</span></div>
        <div class="pg-kpi"><span><b>${nf(used)}</b> đơn vị</span><span><b>${nf(fill, 0)}%</b> lấp ngang</span><span><b>${S.items.filter(i => i.src === 'fb').length}</b> mã FOOD2BIZ</span></div></div>
        <div class="pg-scroll"><div class="pg-frame" style="--w:${Wpx}px"><div class="pg-ruler" style="width:${Wpx}px">${ticks}<span class="pg-wl">${nf(S.W)} cm</span></div>${rows}<div class="pg-foot" style="width:${Wpx}px">Chân kệ ${nf(S.base)} cm</div></div></div>
        <div class="pg-leg">${Object.keys(gs).map(g => `<span><i style="background:${(GRP[g] || GRP.kho)[1]}"></i>${esc((GRP[g] || ['Khác'])[0])}</span>`).join('')}<span><i class="img"></i>Có ảnh: mã FOOD2BIZ</span></div>
        <p class="pg-tip">Kéo thả khối hàng sang tầng khác hoặc đổi chỗ. Bấm vào khối để xem dòng tương ứng trong bảng.</p></div>`;
    }

    function drawTable(tiers) {
      const rows = [];
      tiers.forEach((T, ti) => T.placed.concat(T.bad).forEach(r => {
        const it = r.it, p = it.src === 'fb' ? BY[it.ref] : null;
        rows.push(`<tr class="${sel.hi === it.k ? 'on' : ''}${r.st !== 'ok' ? ' warn' : ''}" data-row="${it.k}">
          <td class="mono">${r.code}</td>
          <td><select data-t="${it.k}" aria-label="Tầng">${S.T.map((_, t) => `<option value="${t}"${t === it.t ? ' selected' : ''}>Tầng ${t + 1}</option>`).join('')}</select></td>
          <td class="mono">${p ? esc(p.id) : '<span class="mut">Hàng tiệm</span>'}</td>
          <td><b>${esc(short(it.n, 46))}</b><small>${esc((GRP[it.g] || ['Khác'])[0])}${p ? ' · ' + coName(p.co) : ''}</small></td>
          <td class="mono">${nf(it.w, 1)}×${nf(it.d, 1)}×${nf(it.h, 1)}</td>
          <td><span class="pg-step"><button type="button" data-f="${it.k}" data-d="-1" aria-label="Bớt mặt">−</button><b>${it.f}</b><button type="button" data-f="${it.k}" data-d="1" aria-label="Thêm mặt">+</button></span></td>
          <td class="r">${r.cap ? r.deep + (r.stack > 1 ? ' × ' + r.stack : '') : '—'}</td>
          <td class="r"><b>${r.cap ? nf(r.cap) : '—'}</b></td>
          <td>${r.st === 'ok' ? '<span class="pg-ok">Vừa</span>' : `<span class="pg-no">${esc(r.msg)}</span>`}</td>
          <td class="act"><button type="button" data-mv="${it.k}" data-d="-1" aria-label="Lên trước">←</button><button type="button" data-mv="${it.k}" data-d="1" aria-label="Xuống sau">→</button><button type="button" data-del="${it.k}" aria-label="Bỏ khỏi kệ">×</button></td></tr>`);
      }));
      return `<div class="pg-tw"><table class="pg-t"><thead><tr><th>Vị trí</th><th>Tầng</th><th>Mã vạch</th><th>Sản phẩm</th><th>R×S×C (cm)</th><th>Số mặt</th><th class="r">Sâu</th><th class="r">Đầy kệ</th><th>Trạng thái</th><th></th></tr></thead><tbody>${rows.join('') || '<tr><td colspan="10" class="mut">Kệ trống. Thêm hàng ở cột bên trái.</td></tr>'}</tbody></table></div>`;
    }

    function panel() {
      const tabs = `<div class="pg-tabs" role="tablist"><button type="button" role="tab" data-tab="fb" aria-selected="${sel.tab === 'fb'}">Mã FOOD2BIZ <small>${P.length}</small></button><button type="button" role="tab" data-tab="own" aria-selected="${sel.tab === 'own'}">Hàng của tiệm</button></div>`;
      const tsel = `<label class="pg-at">Đặt vào <select data-addt><option value="-1">Tự chọn tầng vừa</option>${S.T.map((_, t) => `<option value="${t}"${sel.addT === t ? ' selected' : ''}>Tầng ${t + 1}</option>`).join('')}</select></label>`;
      if (sel.tab === 'fb') {
        const cats = Object.keys(CATL).filter(c => P.some(p => p.c === c));
        const q = sel.q.toLowerCase();
        const list = P.filter(p => (!sel.cat || p.c === sel.cat) && (!q || (p.n + ' ' + p.b + ' ' + p.id).toLowerCase().indexOf(q) >= 0));
        const per = 8, pages = Math.max(1, Math.ceil(list.length / per)); sel.page = Math.min(sel.page, pages - 1);
        const on = {}; S.items.forEach(i => { if (i.src === 'fb') on[i.ref] = 1; });
        return `<div class="pg-pan">${tabs}<input class="pg-q" data-q type="search" placeholder="Tìm tên, thương hiệu, mã vạch" value="${esc(sel.q)}" aria-label="Tìm mã FOOD2BIZ">
          <div class="pg-chips"><button type="button" data-cat="" aria-pressed="${!sel.cat}">Tất cả</button>${cats.map(c => `<button type="button" data-cat="${c}" aria-pressed="${sel.cat === c}">${esc(catName(c))}</button>`).join('')}</div>${tsel}
          <p class="pg-cnt">${list.length} mã${sel.cat ? ' · ' + esc(catName(sel.cat)) : ''}</p>
          <ul class="pg-list">${list.slice(sel.page * per, sel.page * per + per).map(p => { const r = REP[repOf(p)]; return `<li>${p.img ? `<img src="${ROOT + esc(p.img)}" alt="" loading="lazy">` : '<i class="noimg"></i>'}<span><b>${esc(short(p.n, 52))}</b><small>${esc(p.b)} · ${esc(p.qc)} · ${r[1]}×${r[2]}×${r[3]} cm</small></span><button type="button" data-addfb="${p.id}"${on[p.id] ? ' class="in"' : ''}>${on[p.id] ? 'Thêm mặt' : 'Thêm'}</button></li>`; }).join('') || '<li class="mut">Không có mã phù hợp.</li>'}</ul>
          <div class="pg-pg"><button type="button" data-pg="-1"${sel.page ? '' : ' disabled'}>‹ Trước</button><span>Trang ${sel.page + 1}/${pages}</span><button type="button" data-pg="1"${sel.page < pages - 1 ? '' : ' disabled'}>Sau ›</button></div></div>`;
      }
      const gsel = sel.grp || PK[0][1], pks = PK.filter(k => k[1] === gsel), pk = PKM[sel.pk] && PKM[sel.pk][1] === gsel ? PKM[sel.pk] : pks[0];
      return `<div class="pg-pan">${tabs}<div class="pg-own">
        <label>Nhóm hàng<select data-og>${Object.keys(GRP).filter(g => PK.some(k => k[1] === g)).map(g => `<option value="${g}"${g === gsel ? ' selected' : ''}>${esc(GRP[g][0])}</option>`).join('')}</select></label>
        <label>Loại bao bì<select data-opk>${pks.map(k => `<option value="${k[0]}"${k === pk ? ' selected' : ''}>${esc(k[2])}</option>`).join('')}</select></label>
        <label class="full">Tên hàng<input data-on placeholder="VD: ${esc(pk[2])}" value=""></label>
        <div class="pg-dim full"><span>Kích thước tiêu chuẩn (cm), sửa nếu hàng của anh/chị khác:</span>
          <label>Rộng mặt<input data-ow value="${nf(pk[3], 1)}" inputmode="decimal"></label><label>Sâu<input data-od value="${nf(pk[4], 1)}" inputmode="decimal"></label><label>Cao<input data-oh value="${nf(pk[5], 1)}" inputmode="decimal"></label></div>
        <label>Số mặt<input data-of value="2" inputmode="numeric"></label>${tsel}
        <button type="button" class="pg-btn full" data-addown>Thêm lên kệ</button>
        <p class="pg-note full">Kích thước là số đo phổ biến của loại bao bì. Đo hàng thật để sơ đồ chính xác nhất.</p></div></div>`;
    }

    function exportPart(tiers) {
      const fb = S.items.filter(i => i.src === 'fb' && i._r && i._r.cap);
      if (!hasAccess()) return `<div class="pg-lock"><b>Bảng nhập hàng theo thùng</b><p>Quy đổi số đơn vị trên kệ ra số thùng cần nhập cho từng mã FOOD2BIZ. Mở sau khi xác minh tài khoản B2B, không cần ký hợp đồng.</p><a class="pg-btn" href="${ROOT}dang-ky-doi-tac.html">Xác minh B2B</a></div>`;
      let ctn = 0; const rows = fb.map(i => { const p = BY[i.ref], per = parseInt((p.qc || '').replace(/\D.*$/, ''), 10) || 1, c = Math.ceil(i._r.cap / per); ctn += c; return `<tr><td>${esc(short(p.n, 50))}</td><td class="r">${nf(i._r.cap)}</td><td>${esc(p.qc)}</td><td class="r"><b>${c}</b></td></tr>`; }).join('');
      return `<div class="pg-imp"><b>Bảng nhập hàng theo thùng</b><table class="pg-t"><thead><tr><th>Mã FOOD2BIZ</th><th class="r">Đơn vị trên kệ</th><th>Quy cách</th><th class="r">Thùng</th></tr></thead><tbody>${rows || '<tr><td colspan="4" class="mut">Kệ chưa có mã FOOD2BIZ.</td></tr>'}</tbody><tfoot><tr><td colspan="3">Tổng</td><td class="r"><b>${ctn}</b></td></tr></tfoot></table></div>`;
    }

    function draw() {
      const tiers = calc();
      const cfg = `<div class="pg-cfg">
        <label class="w2">Loại kệ<select data-type>${types.map(k => `<option value="${k}"${k === S.type ? ' selected' : ''}>${esc(SHELF[k].n)}</option>`).join('')}</select></label>
        <label>Chiều rộng<span class="pg-u"><select data-wsel>${[60, 90, 100, 120, 150].map(w => `<option${w === S.W ? ' selected' : ''}>${w}</option>`).join('')}${[60, 90, 100, 120, 150].indexOf(S.W) < 0 ? `<option selected>${S.W}</option>` : ''}</select><i>cm</i></span></label>
        <label>Chiều sâu<span class="pg-u"><input data-D value="${nf(S.D, 1)}" inputmode="decimal"><i>cm</i></span></label>
        <label>Số tầng<span class="pg-u"><input data-N value="${S.T.length}" inputmode="numeric"><i>tầng</i></span></label>
        <div class="pg-th w4"><span>Chiều cao từng tầng (cm), tầng 1 trên cùng</span>${S.T.map((h, t) => `<input data-th="${t}" value="${nf(h, 1)}" inputmode="decimal" aria-label="Tầng ${t + 1} cao (cm)">`).join('')}</div>
        <p class="pg-tipb w4">${esc(SHELF[S.type].tip)}</p>
        <div class="pg-acts w4"><button type="button" class="pg-btn" data-auto>Tự xếp lại</button><button type="button" class="pg-btn o" data-reset>Dùng bộ mẫu của loại kệ này</button><button type="button" class="pg-btn o" data-clear>Làm trống kệ</button></div></div>`;
      root.innerHTML = `<div class="pg32">${cfg}<div class="pg-main"><aside>${panel()}</aside><div class="pg-right">${drawShelf(tiers)}</div></div>
        <h4 class="pg-h4">Bảng vị trí trên kệ</h4>${drawTable(tiers)}
        <div class="pg-out"><div class="pg-acts"><button type="button" class="pg-btn" data-quote>Đưa mã FOOD2BIZ vào yêu cầu báo giá</button><button type="button" class="pg-btn o" data-print>In sơ đồ</button><button type="button" class="pg-btn o" data-copy>Chép tóm tắt</button><button type="button" class="pg-btn o" data-save>Lưu trên máy này</button></div>${exportPart(tiers)}<textarea class="pg-sum" hidden readonly aria-label="Tóm tắt sơ đồ"></textarea></div></div>`;
    }
    function item(k) { return S.items.find(i => i.k === +k); }
    function summary() {
      const tiers = calc(), L = [SHELF[S.type].n + ' · ' + S.W + '×' + S.D + ' cm · ' + S.T.length + ' tầng'];
      tiers.forEach((T, ti) => { L.push('Tầng ' + (ti + 1) + ' (cao ' + T.h + ' cm, dùng ' + nf(T.used, 1) + '/' + S.W + ' cm)'); T.placed.concat(T.bad).forEach(r => L.push('  ' + r.code + ' ' + r.it.n + (r.it.src === 'fb' ? ' [' + r.it.ref + ']' : '') + ': ' + (r.cap ? r.f + ' mặt, đầy kệ ' + r.cap + ' đv' : r.msg))); });
      return L.join('\n');
    }
    function add(it) {
      if (!it) return; it.k = nid++;
      if (sel.addT >= 0) it.t = sel.addT; else {
        const tiers = calc(); let t = tiers.findIndex(T => it.h <= T.h && S.W - T.used >= it.w * it.f);
        if (t < 0) t = tiers.findIndex(T => it.h <= T.h && S.W - T.used >= it.w);
        if (t >= 0 && S.W - tiers[t].used < it.w * it.f) it.f = Math.max(1, Math.floor((S.W - tiers[t].used) / it.w));
        it.t = t < 0 ? S.T.length - 1 : t;
      }
      S.items.push(it); sel.hi = it.k;
      calc();
      if (!it._r.cap && it._r.st === 'ngang') {
        // tầng đã đầy: bớt mặt của món đang chiếm nhiều mặt nhất trên tầng đó
        let guard = 40;
        while (guard-- > 0) { const on = S.items.filter(i => i !== it && i.t === it.t && i.f > 1).sort((a, b) => b.f * b.w - a.f * a.w); if (!on.length) break; on[0].f--; calc(); if (it._r.cap) break; }
        if (!it._r.cap) { auto(false); calc(); }
      }
      draw();
      const r = it._r; toast(r && r.cap ? 'Đã thêm vào tầng ' + (it.t + 1) + ' · vị trí ' + r.code : 'Đã thêm, nhưng ' + (r ? r.msg.toLowerCase() : 'chưa vừa') + '. Chọn tầng khác ở bảng bên dưới.');
    }

    root.addEventListener('click', e => {
      const t = e.target.closest('button,[data-k]'); if (!t || !root.contains(t)) return;
      const d = t.dataset;
      if (d.tab) { sel.tab = d.tab; draw(); return; }
      if (d.cat != null && t.closest('.pg-chips')) { sel.cat = d.cat; sel.page = 0; draw(); return; }
      if (d.pg) { sel.page = Math.max(0, sel.page + (+d.pg)); draw(); return; }
      if (d.addfb) { const ex = S.items.find(i => i.src === 'fb' && i.ref === d.addfb); if (ex) { ex.f++; sel.hi = ex.k; draw(); toast('Đã thêm 1 mặt · ' + short(ex.n, 30)); } else add(fbItem(d.addfb, 2)); return; }
      if (t.hasAttribute('data-addown')) {
        const pk = $('[data-opk]', root).value, n = $('[data-on]', root).value.trim();
        const w = numd($('[data-ow]', root).value), dd = numd($('[data-od]', root).value), h = numd($('[data-oh]', root).value), f = Math.max(1, Math.min(12, Math.round(numd($('[data-of]', root).value) || 1)));
        if (!(w > 0 && dd > 0 && h > 0)) { toast('Nhập đủ rộng, sâu, cao (cm)'); return; }
        add(ownItem(n || PKM[pk][2], pk, f, -1, [w, dd, h])); return;
      }
      if (d.f) { const it = item(d.f); if (it) { it.f = Math.max(1, Math.min(12, it.f + (+d.d))); sel.hi = it.k; draw(); } return; }
      if (d.mv) { const it = item(d.mv), arr = S.items.filter(i => i.t === it.t), i0 = arr.indexOf(it), j = i0 + (+d.d); if (j >= 0 && j < arr.length) { const a = S.items.indexOf(it), b = S.items.indexOf(arr[j]); S.items[a] = arr[j]; S.items[b] = it; } sel.hi = it.k; draw(); return; }
      if (d.del) { S.items = S.items.filter(i => i.k !== +d.del); draw(); toast('Đã bỏ khỏi kệ'); return; }
      if (d.hi || d.k) { sel.hi = +(d.hi || d.k); draw(); const row = $('[data-row="' + sel.hi + '"]', root); if (row) row.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); return; }
      if (t.hasAttribute('data-auto')) { auto(false); draw(); toast('Đã xếp lại theo chiều cao và nhóm hàng'); return; }
      if (t.hasAttribute('data-reset')) { fresh(S.type); draw(); return; }
      if (t.hasAttribute('data-clear')) { S.items = []; draw(); return; }
      if (t.hasAttribute('data-quote')) { let n = 0; calc(); S.items.forEach(i => { if (i.src === 'fb' && i._r && i._r.cap) { const p = BY[i.ref], per = parseInt((p.qc || '').replace(/\D.*$/, ''), 10) || 1; addQ(i.ref, Math.ceil(i._r.cap / per)); n++; } }); toast(n ? 'Đã đưa ' + n + ' mã vào yêu cầu báo giá' : 'Kệ chưa có mã FOOD2BIZ'); return; }
      if (t.hasAttribute('data-save')) { const ok = store.set(KEY, { type: S.type, W: S.W, D: S.D, T: S.T, base: S.base, items: S.items.map(i => { const o = {}; for (const k in i) if (k !== '_r') o[k] = i[k]; return o; }) }); toast(ok ? 'Đã lưu sơ đồ trên máy này' : 'Trình duyệt không cho lưu'); return; }
      if (t.hasAttribute('data-copy')) { const s = summary(), o = $('.pg-sum', root); o.hidden = false; o.value = s; o.select(); try { navigator.clipboard.writeText(s); } catch (x) { } toast('Đã chép tóm tắt sơ đồ'); return; }
      if (t.hasAttribute('data-print')) { const sec = root.closest('section'); document.body.classList.add('x32-print'); sec && sec.classList.add('x32-pt'); try { window.print(); } catch (x) { } setTimeout(() => { document.body.classList.remove('x32-print'); sec && sec.classList.remove('x32-pt'); }, 600); return; }
    });
    let lt; const later = () => { clearTimeout(lt); lt = setTimeout(draw, 0); };
    root.addEventListener('change', e => {
      const t = e.target, d = t.dataset;
      if (t.matches('[data-type]')) { fresh(t.value); later(); return; }
      if (t.matches('[data-wsel]')) { S.W = +t.value; later(); return; }
      if (t.matches('[data-D]')) { const v = numd(t.value); if (v > 5) S.D = v; later(); return; }
      if (t.matches('[data-N]')) { let v = Math.round(numd(t.value)); v = Math.max(1, Math.min(8, v || 1)); while (S.T.length < v) S.T.push(S.T[S.T.length - 1] || 30); S.T.length = v; S.items.forEach(i => { if (i.t >= v) i.t = v - 1; }); later(); return; }
      if (d.th != null) { const v = numd(t.value); if (v > 3) S.T[+d.th] = v; later(); return; }
      if (d.t != null) { const it = item(d.t); if (it) { it.t = +t.value; sel.hi = it.k; } later(); return; }
      if (t.matches('[data-addt]')) { sel.addT = +t.value; return; }
      if (t.matches('[data-og]')) { sel.grp = t.value; sel.pk = ''; setTimeout(() => { draw(); const g = $('[data-og]', root); g && g.focus(); }, 0); return; }
      if (t.matches('[data-opk]')) { const k = PKM[t.value]; sel.pk = t.value; $('[data-ow]', root).value = nf(k[3], 1); $('[data-od]', root).value = nf(k[4], 1); $('[data-oh]', root).value = nf(k[5], 1); $('[data-on]', root).placeholder = 'VD: ' + k[2]; return; }
    });
    let qt; root.addEventListener('input', e => { if (e.target.matches('[data-q]')) { sel.q = e.target.value; sel.page = 0; clearTimeout(qt); qt = setTimeout(() => { const pos = e.target.selectionStart; draw(); const q = $('[data-q]', root); if (q) { q.focus(); try { q.setSelectionRange(pos, pos); } catch (x) { } } }, 180); } });
    // kéo thả
    let dragK = null;
    root.addEventListener('dragstart', e => { const b = e.target.closest('[data-k]'); if (!b) return; dragK = +b.dataset.k; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', String(dragK)); } catch (x) { } b.classList.add('drag'); });
    root.addEventListener('dragover', e => { const tr = e.target.closest('[data-tier]'); if (tr && dragK) { e.preventDefault(); $$('.pg-tier', root).forEach(x => x.classList.toggle('over', x === tr)); } });
    root.addEventListener('dragend', () => { dragK = null; $$('.pg-tier.over,.pg-b.drag', root).forEach(x => x.classList.remove('over', 'drag')); });
    root.addEventListener('drop', e => {
      const tr = e.target.closest('[data-tier]'); if (!tr || !dragK) return; e.preventDefault();
      const it = item(dragK); if (!it) return; const ti = +tr.dataset.tier;
      const bs = $$('.pg-b', tr).filter(b => +b.dataset.k !== it.k); let before = null;
      for (const b of bs) { const r = b.getBoundingClientRect(); if (e.clientX < r.left + r.width / 2) { before = item(b.dataset.k); break; } }
      S.items.splice(S.items.indexOf(it), 1); it.t = ti;
      if (before) S.items.splice(S.items.indexOf(before), 0, it); else { const last = S.items.map((x, i) => x.t === ti ? i : -1).filter(i => i >= 0).pop(); S.items.splice(last == null ? S.items.length : last + 1, 0, it); }
      sel.hi = it.k; dragK = null; draw(); toast('Đã chuyển sang tầng ' + (ti + 1));
    });
    window.addEventListener('s30:access', draw);
    root.addEventListener('pg32:type', e => { fresh(e.detail); draw(); root.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    root.addEventListener('s30:preset', e => { const m = { 'nk-chuan': 'nhapkhau', 'nk-thai': 'nhapkhau', 'kho-pha': 'gondola', 'ngot-tiem': 'banhkeo' }; fresh(m[e.detail] || 'nhapkhau'); if (e.detail === 'nk-thai') { S.items = fbIds(['cotdua', 'traicay', 'nuocep', 'haisan']).slice(0, 12).map(id => { const i = fbItem(id, 2); i.k = nid++; return i; }); auto(true); } draw(); root.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    draw();
  }

  /* ====================== 2. SƠ ĐỒ CỬA HÀNG ====================== */
  const ZONE = {
    uong: ['Đồ uống (tủ mát)', '#2F6FE4', 'tumat', 'Đồ uống'], sua: ['Sữa, sữa chua', '#3FA9D6', 'tumat', 'Sữa'], dong: ['Đông lạnh', '#13A8B8', 'tudong', 'Đông lạnh'], kho: ['Mì, gạo, thực phẩm khô', '#E58A2E', 'gondola', 'Mì, gạo'],
    giavi: ['Gia vị, dầu ăn', '#D9483B', 'giavi', 'Gia vị'], banh: ['Bánh kẹo, snack', '#A05AD1', 'banhkeo', 'Bánh kẹo'], dohop: ['Đồ hộp', '#2E9E5B', 'gondola', 'Đồ hộp'], nhapkhau: ['Hàng nhập khẩu', '#0A3BA8', 'nhapkhau', 'Nhập khẩu'],
    hoapham: ['Hóa phẩm', '#6C6FD8', 'hoapham', 'Hóa phẩm'], chamsoc: ['Chăm sóc cá nhân', '#D6A21E', 'chamsoc', 'Chăm sóc'], mebe: ['Mẹ và bé', '#E86A9A', 'chamsoc', 'Mẹ & bé'], km: ['Khuyến mãi, hàng mới', '#C2410C', 'daucke', 'K.mãi'], thungan: ['Mua thêm ở quầy', '#64748B', 'thungan', 'Quầy']
  };
  function fl32(root) {
    const KEY = 'f2b_fl32_' + (root.getAttribute('data-key') || 'x');
    let C = store.get(KEY) || { W: 8, L: 12, door: 'giua', style: root.getAttribute('data-style') || 'mini' }, SH = [], pick = null;
    function layout() {
      const W = C.W, L = C.L, wd = 0.45, gd = 0.9, ec = 0.45, area = W * L, A = area < 80 ? 0.75 : area <= 300 ? 1.0 : 1.2;
      SH = []; let id = 1;
      const front = Math.min(3, Math.max(2, L * 0.2)), back = A;
      const z = C.style === 'nk' ? { back: ['uong', 'sua'], left: ['nhapkhau', 'giavi'], right: ['hoapham', 'chamsoc'], g: ['nhapkhau', 'dohop', 'kho', 'banh', 'nhapkhau', 'giavi'] } : { back: ['uong', 'sua'], left: ['giavi', 'kho'], right: ['hoapham', 'chamsoc'], g: ['kho', 'dohop', 'banh', 'giavi', 'mebe', 'nhapkhau'] };
      // tường sau: tủ mát + tủ đông
      const bw = W - 2 * wd; const nb = Math.max(1, Math.floor(bw / 1.2));
      for (let i = 0; i < nb; i++) SH.push({ id: id++, x: wd + i * (bw / nb), y: 0, w: bw / nb - 0.05, h: 0.6, z: i < Math.ceil(nb * 0.6) ? z.back[0] : z.back[1], k: 'tumat', pos: 'Tường sau' });
      // tường trái/phải
      const sideL = L - front - 0.6; const ns = Math.max(1, Math.floor(sideL / 1.2));
      for (let i = 0; i < ns; i++) { const y = 0.6 + i * (sideL / ns); SH.push({ id: id++, x: 0, y, w: wd, h: sideL / ns - 0.05, z: i < ns / 2 ? z.left[0] : z.left[1], k: 'tuong', pos: 'Tường trái' }); SH.push({ id: id++, x: W - wd, y, w: wd, h: sideL / ns - 0.05, z: i < ns / 2 ? z.right[0] : z.right[1], k: 'tuong', pos: 'Tường phải' }); }
      // dãy giữa
      const inner = W - 2 * wd - 2 * A; const ng = Math.max(0, Math.floor((inner + A) / (gd + A)));
      const gl = L - front - back - 0.6 - ec; const used = ng * gd + (ng - 1) * A; const x0 = wd + A + (inner - used) / 2;
      for (let g = 0; g < ng; g++) {
        const x = x0 + g * (gd + A), y = 0.6 + back;
        SH.push({ id: id++, x, y, w: gd / 2 - 0.02, h: gl, z: z.g[(2 * g) % z.g.length], k: 'gondola', pos: 'Dãy ' + (g + 1) + ' mặt trái' });
        SH.push({ id: id++, x: x + gd / 2, y, w: gd / 2 - 0.02, h: gl, z: z.g[(2 * g + 1) % z.g.length], k: 'gondola', pos: 'Dãy ' + (g + 1) + ' mặt phải' });
        SH.push({ id: id++, x, y: y + gl + 0.02, w: gd, h: ec, z: 'km', k: 'daucke', pos: 'Đầu dãy ' + (g + 1) });
      }
      // quầy thu ngân + tủ đông gần cửa
      const doorX = C.door === 'trai' ? 1.2 : C.door === 'phai' ? W - 1.2 : W / 2;
      const cx = doorX < W / 2 ? W - wd - 2.2 : wd + 0.2;
      C.cash = { x: cx, y: L - 1.6, w: 2, h: 0.7 };
      SH.push({ id: id++, x: cx, y: L - 0.85, w: 0.8, h: 0.35, z: 'thungan', k: 'thungan', pos: 'Cạnh quầy thu ngân' });
      if (W >= 5) SH.push({ id: id++, x: doorX < W / 2 ? wd + 0.3 : W - wd - 1.8, y: L - front + 0.3, w: 1.5, h: 0.7, z: 'dong', k: 'tudong', pos: 'Gần lối vào' });
      C.doorX = doorX; C.A = A;
      const sv = store.get(KEY + '_z'); if (sv && sv.sig === sig()) SH.forEach(s => { if (sv.z[s.id]) s.z = sv.z[s.id]; });
    }
    const sig = () => [C.W, C.L, C.door, C.style].join('|');
    function svg() {
      const W = C.W, L = C.L, sc = Math.min(64, 620 / Math.max(W, L * 0.75)), pad = 26, w = W * sc + pad * 2, h = L * sc + pad * 2 + 18;
      let g = ''; for (let i = 0; i <= W; i++) g += `<line x1="${pad + i * sc}" y1="${pad}" x2="${pad + i * sc}" y2="${pad + L * sc}" class="gl"/>`; for (let j = 0; j <= L; j++) g += `<line x1="${pad}" y1="${pad + j * sc}" x2="${pad + W * sc}" y2="${pad + j * sc}" class="gl"/>`;
      const sh = SH.map(s => { const c = ZONE[s.z][1]; const vert = s.h > s.w; const fs = Math.max(8, Math.min(11, sc * 0.2)); const long = Math.max(s.w, s.h) * sc; const full = s.id + ' · ' + ZONE[s.z][3]; const lab = full.length * fs * 0.6 < long - 6 ? full : String(s.id); return `<g class="sh${pick === s.id ? ' on' : ''}" data-sh="${s.id}"><rect x="${pad + s.x * sc}" y="${pad + s.y * sc}" width="${Math.max(3, s.w * sc)}" height="${Math.max(3, s.h * sc)}" rx="3" fill="${c}" fill-opacity=".88"/><text x="${pad + (s.x + s.w / 2) * sc}" y="${pad + (s.y + s.h / 2) * sc}" font-size="${fs}" ${vert ? `transform="rotate(-90 ${pad + (s.x + s.w / 2) * sc} ${pad + (s.y + s.h / 2) * sc})"` : ''}>${esc(lab)}</text></g>`; }).join('');
      const ca = C.cash; const dx = pad + C.doorX * sc;
      return `<svg viewBox="0 0 ${w} ${h}" class="fl-svg" role="img" aria-label="Sơ đồ mặt bằng cửa hàng ${W} × ${L} m"><rect x="${pad}" y="${pad}" width="${W * sc}" height="${L * sc}" class="fl-room"/>${g}${sh}
        <rect x="${pad + ca.x * sc}" y="${pad + ca.y * sc}" width="${ca.w * sc}" height="${ca.h * sc}" rx="4" class="fl-cash"/><text x="${pad + (ca.x + ca.w / 2) * sc}" y="${pad + (ca.y + ca.h / 2) * sc}" class="fl-ct">Thu ngân</text>
        <rect x="${dx - 0.75 * sc}" y="${pad + L * sc - 3}" width="${1.5 * sc}" height="6" class="fl-door"/><text x="${dx}" y="${pad + L * sc + 18}" class="fl-dt">Cửa ra vào</text>
        <text x="${pad}" y="${pad - 8}" class="fl-dim">${W} m</text><text x="${pad - 8}" y="${pad + L * sc / 2}" class="fl-dim" transform="rotate(-90 ${pad - 8} ${pad + L * sc / 2})">${L} m</text></svg>`;
    }
    function draw() {
      layout();
      const zs = {}; SH.forEach(s => { zs[s.z] = (zs[s.z] || 0) + 1; });
      const m = SH.reduce((a, s) => a + Math.max(s.w, s.h), 0);
      const p = SH.find(s => s.id === pick);
      root.innerHTML = `<div class="fl32"><div class="fl-cfg">
        <label>Chiều ngang mặt tiền<span class="pg-u"><input data-fw value="${C.W}" inputmode="decimal"><i>m</i></span></label>
        <label>Chiều sâu<span class="pg-u"><input data-fl value="${C.L}" inputmode="decimal"><i>m</i></span></label>
        <label>Vị trí cửa<select data-fd><option value="trai"${C.door === 'trai' ? ' selected' : ''}>Bên trái</option><option value="giua"${C.door === 'giua' ? ' selected' : ''}>Ở giữa</option><option value="phai"${C.door === 'phai' ? ' selected' : ''}>Bên phải</option></select></label>
        <label>Kiểu cửa hàng<select data-fs><option value="mini"${C.style === 'mini' ? ' selected' : ''}>Siêu thị mini, tiện lợi</option><option value="nk"${C.style === 'nk' ? ' selected' : ''}>Cửa hàng nhập khẩu</option></select></label></div>
        <div class="fl-main"><div class="fl-map">${svg()}</div><aside class="fl-side">
          <div class="fl-kpi"><span><b>${nf(C.W * C.L, 1)}</b> m²</span><span><b>${SH.length}</b> kệ, tủ</span><span><b>${nf(m, 1)}</b> m dài kệ</span><span><b>${nf(C.A * 100)}</b> cm lối đi</span></div>
          ${p ? `<div class="fl-pick"><b>Kệ ${p.id} · ${esc(p.pos)}</b><span>${nf(Math.max(p.w, p.h), 1)} m · ${esc(SHELF[p.k].n)}</span><label>Nhóm hàng<select data-fz="${p.id}">${Object.keys(ZONE).map(k => `<option value="${k}"${k === p.z ? ' selected' : ''}>${esc(ZONE[k][0])}</option>`).join('')}</select></label><button type="button" class="pg-btn" data-open="${p.k}">Xếp chi tiết kệ này</button></div>` : '<p class="fl-hint">Bấm vào một kệ trên sơ đồ để đổi nhóm hàng hoặc mở công cụ xếp kệ.</p>'}
          <ul class="fl-leg">${Object.keys(zs).map(k => `<li><i style="background:${ZONE[k][1]}"></i>${esc(ZONE[k][0])}<b>${zs[k]}</b></li>`).join('')}</ul></aside></div>
        <div class="fl-why"><b>Vì sao xếp như vậy</b><ul>
          <li><b>Đồ uống, sữa ở tường sau:</b> nhóm khách mua thường xuyên nhất, đặt cuối cửa hàng để khách đi qua các dãy khác.</li>
          <li><b>Đầu dãy hướng lối chính:</b> nơi khách nhìn thấy đầu tiên, dành cho hàng mới, hàng mùa vụ, khuyến mãi.</li>
          <li><b>Hóa phẩm tách khỏi thực phẩm:</b> đặt ở tường riêng để tránh lẫn mùi, dễ vệ sinh.</li>
          <li><b>Lối đi ${nf(C.A * 100)} cm:</b> cửa hàng dưới 80 m² thường để 60–80 cm, 80–300 m² để 90–110 cm theo tư vấn của các đơn vị lắp kệ.</li>
          <li><b>Món nhỏ cạnh quầy thu ngân:</b> kẹo, khăn giấy, pin là hàng mua thêm khi chờ thanh toán.</li></ul></div>
        <div class="pg-tw"><table class="pg-t"><thead><tr><th>Kệ</th><th>Vị trí</th><th>Loại kệ</th><th>Nhóm hàng</th><th class="r">Dài (m)</th><th></th></tr></thead><tbody>${SH.map(s => `<tr class="${pick === s.id ? 'on' : ''}"><td class="mono">${s.id}</td><td>${esc(s.pos)}</td><td>${esc(SHELF[s.k].n)}</td><td><span class="fl-dot" style="background:${ZONE[s.z][1]}"></span>${esc(ZONE[s.z][0])}</td><td class="r">${nf(Math.max(s.w, s.h), 1)}</td><td><button type="button" class="pg-l" data-pickrow="${s.id}">Chọn</button></td></tr>`).join('')}</tbody></table></div></div>`;
    }
    root.addEventListener('change', e => {
      const t = e.target;
      if (t.matches('[data-fw]')) { const v = numd(t.value); if (v >= 3 && v <= 40) C.W = Math.round(v * 2) / 2; }
      else if (t.matches('[data-fl]')) { const v = numd(t.value); if (v >= 4 && v <= 60) C.L = Math.round(v * 2) / 2; }
      else if (t.matches('[data-fd]')) C.door = t.value;
      else if (t.matches('[data-fs]')) C.style = t.value;
      else if (t.matches('[data-fz]')) { const s = SH.find(x => x.id === +t.dataset.fz); if (s) { const zz = (store.get(KEY + '_z') || {}); const z = zz.sig === sig() ? zz.z : {}; z[s.id] = t.value; store.set(KEY + '_z', { sig: sig(), z }); } }
      store.set(KEY, { W: C.W, L: C.L, door: C.door, style: C.style }); setTimeout(draw, 0);
    });
    root.addEventListener('click', e => {
      const g = e.target.closest('[data-sh]'), r = e.target.closest('[data-pickrow]'), o = e.target.closest('[data-open]');
      if (o) { const pg = $('[data-pg32]'); if (pg) pg.dispatchEvent(new CustomEvent('pg32:type', { detail: o.dataset.open })); return; }
      if (g || r) { pick = +(g ? g.dataset.sh : r.dataset.pickrow); draw(); return; }
    });
    draw();
  }

  /* ====================== 3. TRỢ LÝ GỢI Ý MỞ QUÁN ====================== */
  const KIND = {
    com: { n: 'Cơm văn phòng, cơm phần', fc: [0.32, 0.38], turn: 2.2, menu: ['6–8 món mặn xoay vòng theo ngày', '2 món canh', 'Rau xào, dưa chua', 'Trà đá, nước sâm'], hero: 'Cơm chiên thịt hộp, gà kho gừng, cá kho', cats: ['thit', 'haisan', 'rau'], peak: '11:00–13:00', staff: 0.12 },
    nuoc: { n: 'Bún, phở, món nước', fc: [0.33, 0.38], turn: 2.5, menu: ['3–5 món nước chủ lực', 'Topping thêm', 'Món ăn kèm (quẩy, chả)', 'Nước giải khát'], hero: 'Một món nước làm thật đều, nước dùng cố định công thức', cats: ['rau', 'cotdua'], peak: '6:00–9:00 và 17:00–20:00', staff: 0.1 },
    anvat: { n: 'Ăn vặt, đồ ăn nhanh', fc: [0.28, 0.35], turn: 3, menu: ['5–7 món chiên, nướng nhỏ', '2–3 món trộn', 'Combo cho nhóm bạn', 'Trà trái cây, nước ép'], hero: 'Combo nhỏ giá dễ chọn, bán tốt qua app', cats: ['xot', 'thit', 'nuocep'], peak: '15:00–21:00', staff: 0.1 },
    au: { n: 'Món Âu, pasta, pizza', fc: [0.28, 0.33], turn: 1.6, menu: ['3–4 món pasta', '2 món pizza', '2 món salad', 'Đồ uống không cồn'], hero: 'Spaghetti bolognese, mì Ý kem nấm, salad cá ngừ', cats: ['pasta', 'xotmy', 'dau', 'pizza', 'haisan'], peak: '11:30–13:30 và 18:00–21:00', staff: 0.14 },
    thai: { n: 'Món Thái, món Á fusion', fc: [0.3, 0.35], turn: 1.8, menu: ['2 món cà ri', '2 món xào', '1 món gỏi', 'Xôi xoài, trà Thái'], hero: 'Cà ri gà cốt dừa, xôi xoài cốt dừa', cats: ['cotdua', 'traicay', 'haisan'], peak: '11:30–13:30 và 18:00–21:00', staff: 0.13 },
    nhau: { n: 'Quán nhậu, nướng', fc: [0.33, 0.4], turn: 1.4, menu: ['8–12 món nhắm', '3 món nướng chủ lực', 'Lẩu nhỏ', 'Bia, nước ngọt'], hero: 'Món nướng ướp sẵn, khoai tây chiên, xúc xích', cats: ['thit', 'xot', 'rau'], peak: '17:00–22:00', staff: 0.12 },
    cafe: { n: 'Café, trà, đồ uống', fc: [0.22, 0.28], turn: 2, menu: ['3–4 món cà phê', '3 món trà trái cây', '2 món không cà phê (dừa, sữa chua)', 'Bánh ăn kèm'], hero: 'Cà phê cốt dừa, trà vải, nước ép cam', cats: ['cotdua', 'nuocep', 'phache', 'traicay'], peak: '7:00–10:00 và 14:00–17:00', staff: 0.1 },
    giadinh: { n: 'Nhà hàng gia đình', fc: [0.3, 0.36], turn: 1.3, menu: ['10–15 món theo nhóm: khai vị, chính, rau, canh', 'Set cho 2–4 người', 'Món trẻ em', 'Tráng miệng'], hero: 'Set gia đình, món chủ lực theo mùa', cats: ['thit', 'haisan', 'dau', 'xot'], peak: 'Tối và cuối tuần', staff: 0.15 }
  };
  const AREA = { vp: ['Khu văn phòng', 1.15, 'Trưa đông, tối vắng; cần lên món nhanh dưới 5 phút.'], dc: ['Khu dân cư', 1.0, 'Khách quen, đều cả tuần; giữ giá ổn định và món quen.'], truong: ['Gần trường học', 0.9, 'Nhạy giá; món nhỏ, combo rẻ, giờ tan học là cao điểm.'], dulich: ['Khu du lịch, phố đi bộ', 1.3, 'Khách vãng lai; ảnh món và biển hiệu quan trọng, giá có thể cao hơn.'] };
  function ai32(root) {
    const k0 = root.getAttribute('data-kind') || 'com';
    let V = { kind: KIND[k0] ? k0 : 'com', area: 'dc', price: KIND[k0] && k0 === 'cafe' ? 35000 : k0 === 'au' || k0 === 'giadinh' ? 89000 : 45000, seats: 30, rent: 15, cap: 300, app: 1, ppl: 0 };
    function form() {
      return `<div class="ai-f">
        <label class="w2">Mô hình quán<select data-v="kind">${Object.keys(KIND).map(k => `<option value="${k}"${k === V.kind ? ' selected' : ''}>${KIND[k].n}</option>`).join('')}</select></label>
        <label class="w2">Khu vực<select data-v="area">${Object.keys(AREA).map(k => `<option value="${k}"${k === V.area ? ' selected' : ''}>${AREA[k][0]}</option>`).join('')}</select></label>
        <label>Giá bán trung bình<span class="pg-u"><input data-v="price" value="${nf(V.price)}" inputmode="numeric"><i>đ/món</i></span></label>
        <label>Số chỗ ngồi<span class="pg-u"><input data-v="seats" value="${V.seats}" inputmode="numeric"><i>chỗ</i></span></label>
        <label>Tiền thuê mặt bằng<span class="pg-u"><input data-v="rent" value="${V.rent}" inputmode="decimal"><i>triệu/tháng</i></span></label>
        <label>Vốn dự kiến<span class="pg-u"><input data-v="cap" value="${V.cap}" inputmode="decimal"><i>triệu đồng</i></span></label>
        <label class="w2 ck"><input type="checkbox" data-v="app"${V.app ? ' checked' : ''}> Bán qua ứng dụng giao đồ ăn</label>
        <button type="button" class="pg-btn w2" data-aigo>Nhờ trợ lý gợi ý</button></div>`;
    }
    function plan() {
      const K = KIND[V.kind], Ar = AREA[V.area], price = V.price, seats = V.seats, rent = V.rent * 1e6;
      const fc = (K.fc[0] + K.fc[1]) / 2, maxCost = price * K.fc[1], tgtCost = price * fc;
      const ppl = Math.max(2, Math.round(seats * K.staff) + 1), wage = 7.5e6, labor = ppl * wage;
      const util = Math.max(2.5e6, seats * 0.18e6), other = 2.5e6;
      const fixed = rent + labor + util + other;
      const appShare = V.app ? 0.3 : 0, comm = 0.25;
      const margin = price * (1 - fc) - price * appShare * comm;
      const be = fixed / margin / 30;
      const capDay = seats * K.turn * Ar[1];
      const rev = be * price * 30;
      const rentPct = rent / Math.max(1, rev) * 100;
      const startup = { 'Sửa chữa, trang trí': [0.25, 0.32], 'Bếp và thiết bị': [0.22, 0.28], 'Đặt cọc mặt bằng (thường 2–3 tháng)': null, 'Nguyên liệu, vật dụng ban đầu': [0.05, 0.07], 'Dự phòng 3 tháng chi phí cố định': null };
      const cap = V.cap * 1e6, dep = rent * 3, res = fixed * 3, rest = Math.max(0, cap - dep - res);
      const warn = [];
      if (be > capDay * 0.7) warn.push(`Cần khoảng <b>${nf(be)}</b> suất/ngày để hòa vốn, gần sức chứa ước tính <b>${nf(capDay)}</b> suất/ngày. Cân nhắc tăng giá bán, giảm tiền thuê hoặc bán thêm qua app.`);
      if (rentPct > 15) warn.push(`Tiền thuê chiếm khoảng <b>${nf(rentPct)}%</b> doanh thu hòa vốn. Mức phổ biến là dưới 10–15%.`);
      if (rest < cap * 0.35) warn.push(`Sau khi trừ cọc mặt bằng và 3 tháng dự phòng, còn khoảng <b>${nf(rest / 1e6)}</b> triệu cho sửa chữa và thiết bị. Vốn đang mỏng.`);
      const fbList = P.filter(p => K.cats.indexOf(p.c) >= 0 && p.img).slice(0, 6);
      const tips = {
        com: 'Nấu theo mẻ 20–30 suất, chuẩn hóa định lượng từng phần để giá vốn không trượt.', nuoc: 'Ghi công thức nước dùng theo lít; một người khác nấu vẫn ra cùng vị.', anvat: 'Chọn 2–3 loại xốt dùng chung cho nhiều món để giảm tồn kho.', au: 'Pasta nấu sẵn 70% và làm lạnh, ra món dưới 8 phút.', thai: 'Cốt dừa, xốt cà ri đóng sẵn giúp vị ổn định giữa các ca.', nhau: 'Ướp sẵn theo mẻ, cân từng phần; món nướng dễ hao hụt nhất.', cafe: 'Định lượng bằng ml, dùng ca đong; tính giá vốn từng ly kể cả ly, ống hút.', giadinh: 'Set món giúp tăng giá trị mỗi bàn và dễ chuẩn bị trước.'
      }[V.kind];
      return `<div class="ai-out" aria-live="polite">
        <div class="ai-msg"><span class="ai-av">AI</span><div><p>Với quán <b>${esc(K.n.toLowerCase())}</b> ở <b>${esc(Ar[0].toLowerCase())}</b>, giá bán trung bình <b>${nf(price)} đ</b>, ${seats} chỗ ngồi, em gợi ý như sau.</p><p class="ai-s">${esc(Ar[2])} Giờ cao điểm thường là ${esc(K.peak)}.</p></div></div>
        <div class="ai-g">
          <div class="ai-c"><h4>1. Thực đơn khởi đầu</h4><ul>${K.menu.map(m => `<li>${esc(m)}</li>`).join('')}</ul><p class="ai-s">Món chủ lực gợi ý: ${esc(K.hero)}. Bắt đầu gọn rồi mở rộng sau 1–2 tháng theo món bán chạy.</p></div>
          <div class="ai-c"><h4>2. Giá vốn mục tiêu</h4><div class="ai-big">${nf(tgtCost)} đ<small>/món · khoảng ${nf(fc * 100)}% giá bán</small></div><p class="ai-s">Không nên vượt <b>${nf(maxCost)} đ</b> (${nf(K.fc[1] * 100)}%). ${esc(tips)}</p></div>
          <div class="ai-c"><h4>3. Chi phí cố định mỗi tháng</h4><table class="ai-t"><tr><td>Mặt bằng</td><td>${nf(rent / 1e6, 1)} tr</td></tr><tr><td>Nhân sự (${ppl} người)</td><td>${nf(labor / 1e6, 1)} tr</td></tr><tr><td>Điện, nước, gas</td><td>${nf(util / 1e6, 1)} tr</td></tr><tr><td>Khác (phần mềm, vệ sinh)</td><td>${nf(other / 1e6, 1)} tr</td></tr><tr class="t"><td>Tổng</td><td>${nf(fixed / 1e6, 1)} tr</td></tr></table></div>
          <div class="ai-c hi"><h4>4. Điểm hòa vốn</h4><div class="ai-big">${nf(Math.ceil(be))} suất/ngày<small>doanh thu khoảng ${nf(rev / 1e6, 0)} triệu/tháng</small></div><div class="ai-bar"><i style="width:${Math.min(100, be / capDay * 100)}%"></i></div><p class="ai-s">Sức chứa ước tính ${nf(capDay)} suất/ngày (${nf(K.turn * Ar[1], 1)} lượt khách mỗi chỗ).${V.app ? ' Đã tính 30% đơn qua app, phí nền tảng khoảng 25%.' : ''}</p></div>
          <div class="ai-c"><h4>5. Phân bổ vốn ${nf(V.cap)} triệu</h4><table class="ai-t"><tr><td>Đặt cọc mặt bằng (3 tháng)</td><td>${nf(dep / 1e6)} tr</td></tr><tr><td>Dự phòng 3 tháng chi phí cố định</td><td>${nf(res / 1e6)} tr</td></tr><tr><td>Sửa chữa, trang trí</td><td>${nf(rest * 0.45 / 1e6)} tr</td></tr><tr><td>Bếp và thiết bị</td><td>${nf(rest * 0.4 / 1e6)} tr</td></tr><tr><td>Nguyên liệu, vật dụng ban đầu</td><td>${nf(rest * 0.15 / 1e6)} tr</td></tr>${cap < dep + res ? `<tr class="t"><td>Vốn còn thiếu</td><td>${nf((dep + res - cap) / 1e6)} tr</td></tr>` : ''}</table></div>
          <div class="ai-c"><h4>6. Việc cần làm trước khai trương</h4><ul><li>Đăng ký hộ kinh doanh tại nơi đặt quán.</li><li>Giấy chứng nhận cơ sở đủ điều kiện an toàn thực phẩm hoặc bản cam kết, tùy quy mô; nhân viên khám sức khỏe, tập huấn.</li><li>Từ 2026 hộ kinh doanh tự kê khai thuế theo doanh thu: ghi sổ bán hàng từ ngày đầu.</li>${V.app ? '<li>Đăng ký bán trên ứng dụng giao đồ ăn, chụp ảnh món đẹp, đặt giá app tính cả phí nền tảng.</li>' : ''}</ul></div>
        </div>
        ${warn.length ? `<div class="ai-warn"><b>Điểm cần cân nhắc</b><ul>${warn.map(w => `<li>${w}</li>`).join('')}</ul></div>` : '<div class="ai-okb"><b>Phương án khả thi.</b> Số suất hòa vốn thấp hơn nhiều so với sức chứa ước tính. Bước tiếp theo: tính giá vốn từng món bằng bảng giá vốn bên dưới.</div>'}
        <div class="ai-fb"><h4>Nguyên liệu đóng gói nên có sẵn trong bếp</h4><p class="ai-s">Kết hợp với rau, thịt tươi mua hằng ngày. Hàng đóng gói giúp vị ổn định và dự trữ được lâu.</p><div class="ai-pl">${fbList.map(p => `<a href="${ROOT}san-pham/${esc(p.slug)}.html"><img src="${ROOT + esc(p.img)}" alt="" loading="lazy"><span>${esc(short(p.n, 40))}</span></a>`).join('')}</div></div>
        <p class="ai-note">Trợ lý dùng các tỷ lệ tham khảo phổ biến trong ngành ăn uống (giá vốn, lượt khách, phí ứng dụng). Thay bằng số thực tế của quán để kết quả sát hơn.</p></div>`;
    }
    function read() { $$('[data-v]', root).forEach(i => { const k = i.dataset.v; V[k] = i.type === 'checkbox' ? (i.checked ? 1 : 0) : (k === 'kind' || k === 'area') ? i.value : Math.max(0, numd(String(i.value).replace(/\./g, '')) || 0); }); if (V.price < 5000) V.price = 5000; if (V.seats < 4) V.seats = 4; }
    function draw(out) { root.innerHTML = `<div class="ai32">${form()}${out ? '<div class="ai-typing"><i></i><i></i><i></i><span>Trợ lý đang tính…</span></div>' : ''}</div>`; if (out) setTimeout(() => { const ty = $('.ai-typing', root); if (ty) ty.outerHTML = plan(); }, 650); }
    root.addEventListener('click', e => { if (e.target.closest('[data-aigo]')) { read(); draw(1); } });
    root.addEventListener('change', e => { if (e.target.matches('[data-v="kind"]')) { const k = e.target.value; read(); V.kind = k; V.price = k === 'cafe' ? 35000 : (k === 'au' || k === 'giadinh') ? 89000 : k === 'anvat' ? 30000 : 45000; draw(0); } });
    draw(0);
  }

  function init() {
    $$('[data-pg32]').forEach(pg32); $$('[data-fl32]').forEach(fl32); $$('[data-ai32]').forEach(ai32);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

};
