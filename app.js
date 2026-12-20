/* ==========================================================================
   GOOGLE FIREBASE REALTIME DATABASE CANLI BULUT SENKRONİZASYON MOTORU
   ========================================================================== */
(function initFirebaseCloudBridge() {
  const DB_URL = "https://" + "otomatik-kapi-db-default-rtdb.europe-west1.firebasedatabase.app";
  const SYNC_PREFIXES = ["kapi_items", "cms_admins", "cms_nav_list", "cms_hero_slides", "site_cfg", "site_wa", "html_"];

  function shouldSync(key) {
    return SYNC_PREFIXES.some(p => key === p || key.startsWith(p));
  }

  // 1. localStorage.setItem çağrıldığı an veriyi otomatik Firebase bulutuna gönder
  const origSetItem = localStorage.setItem.bind(localStorage);
  localStorage.setItem = function(key, value) {
    origSetItem(key, value);
    if (shouldSync(key)) {
      const safeKey = encodeURIComponent(key.replace(/\./g, "_"));
      fetch(`${DB_URL}/siteData/${safeKey}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(value)
      }).catch(err => console.warn("Bulut kayıt uyarısı:", err));
    }
  };

  // 2. Sayfa açıldığında Firebase bulutundaki güncel verileri çek ve yerel hafızayı güncelle
  async function pullFromCloud() {
    try {
      const res = await fetch(`${DB_URL}/siteData.json`);
      if (!res.ok) return;
      const cloudData = await res.json();
      if (!cloudData) return;

      let changed = false;
      Object.keys(cloudData).forEach(safeKey => {
        const realKey = decodeURIComponent(safeKey);
        const val = cloudData[safeKey];
        if (val !== null && localStorage.getItem(realKey) !== val) {
          origSetItem(realKey, val);
          changed = true;
        }
      });

      if (changed) {
        if (typeof renderItems === "function") {
          items = JSON.parse(localStorage.getItem("kapi_items")) || items;
          renderItems();
        }
      if (typeof initHeroSlider === "function" && cloudData.cms_hero_slides) initHeroSlider();
        if (typeof renderAdminList === "function") renderAdminList();
        if (typeof renderAdminAccounts === "function") {
          admins = JSON.parse(localStorage.getItem("cms_admins")) || admins;
          renderAdminAccounts();
        }
        if (typeof renderAdminHeroSlides === "function") renderAdminHeroSlides();
      }
    } catch (e) {
      console.warn("Bulut okuma uyarısı:", e);
    }
  }

  pullFromCloud();
  setInterval(pullFromCloud, 8000); // Her 8 saniyede bir yeni yorum/beğeni/iş kontrolü
})();
/* ==========================================================================
   ÖZELLEŞTİRİLEBİLİR HERO SLIDER & DETAY PENCERESİ MOTORU
   ========================================================================== */
const defaultHeroSlides = [
  { id: 901, tag: '01 / FOTOSELLİ KAPI', title: 'Fotoselli ve Otomatik Kapı Sistemleri', desc: 'Yoğun giriş-çıkış trafiğine uygun, sessiz, güvenli ve estetik sensörlü kapı çözümleri.', img: 'bg1.jpg' },
  { id: 902, tag: '02 / BAHÇE KAPISI', title: 'Otomatik Bahçe ve Villa Kapıları', desc: 'Yana kayar ve kanatlı motorlu sistemlerle konforlu ve güvenli giriş çözümleri.', img: 'bg2.jpg' },
  { id: 903, tag: '03 / KOLLU BARİYER', title: 'Site ve Otopark Kollu Bariyer Sistemleri', desc: 'Hızlı açılıp kapanan, HGS/OGS ve uzaktan kumanda uyumlu geçiş kontrolü.', img: 'bg3.jpg' },
  { id: 904, tag: '04 / OTOMATİK KEPENK', title: 'Mağaza ve İş Yeri Otomatik Kepenk', desc: 'Galvanizli ve alüminyum profillerle yüksek güvenlikli, uzun ömürlü kepenk sistemleri.', img: 'bg4.jpg' },
  { id: 905, tag: '05 / GARAJ KAPISI', title: 'Modern Seksiyonel Garaj Kapıları', desc: 'Isı ve ses yalıtımlı paneller, sessiz motor teknolojisi ve uzaktan kumanda konforu.', img: 'bg5.jpg' },
  { id: 906, tag: '06 / DÖNER KAPI', title: 'Kurumsal Döner Cam Kapı Sistemleri', desc: 'Otel, plaza ve iş merkezleri için prestijli ve enerji tasarruflu giriş çözümleri.', img: 'bg6.jpg' },
  { id: 907, tag: '07 / ENDÜSTRİYEL KAPI', title: 'Fabrika ve Depo Endüstriyel Kapılar', desc: 'Yoğun lojistik trafiğine dayanıklı, yüksek hızlı ve güvenli endüstriyel kapı sistemleri.', img: 'bg7.jpg' }
];

let currentSlide = 0;
let heroSlidesData = [];

function resolveSlideImg(el, basePath) {
  if (!basePath || basePath.startsWith('data:')) { el.style.backgroundImage = `url('${basePath}')`; return; }
  const clean = basePath.replace(/\.(jpg|jpeg|png|webp)$/i, '');
  const tryJpg = new Image();
  tryJpg.onload = () => { el.style.backgroundImage = `url('${clean}.jpg')`; };
  tryJpg.onerror = () => { el.style.backgroundImage = `url('${clean}.png')`; };
  tryJpg.src = `${clean}.jpg`;
}

function initHeroSlider() {
  const container = document.getElementById('heroSlidesContainer');
  if (!container) return;

  const savedHero = JSON.parse(localStorage.getItem('cms_hero_slides'));
  heroSlidesData = (savedHero && savedHero.length) ? savedHero : defaultHeroSlides;

  container.innerHTML = heroSlidesData.map((s, idx) => `
    <div id="hSlideBox_${idx}" class="slide ${idx === 0 ? 'active' : ''}" onclick="openHeroDetail(${idx})" style="cursor:pointer;">
      <span class="slide-tag">${s.tag}</span>
      <h1>${s.title}</h1>
      <p>${s.desc}</p>
      <div style="margin-top:16px; display:flex; gap:10px; flex-wrap:wrap;">
        <button class="btn-cta" onclick="event.stopPropagation(); openHeroDetail(${idx})">Detayları İncele ↗</button>
        <button class="btn-ghost" onclick="event.stopPropagation(); openQuoteModal('${s.title}')">Hızlı Teklif Al</button>
      </div>
    </div>
  `).join('');

  heroSlidesData.forEach((s, idx) => {
    const el = document.getElementById('hSlideBox_' + idx);
    if (el) resolveSlideImg(el, s.img);
  });

  const c = document.getElementById('slideCounter');
  if (c) c.innerText = `01 / ${String(heroSlidesData.length).padStart(2, '0')}`;
}

initHeroSlider();
function changeSlide(dir) {
  const slides = document.querySelectorAll('#heroSlidesContainer .slide');
  if (!slides.length) return;
  slides[currentSlide].classList.remove('active');
  currentSlide = (currentSlide + dir + slides.length) % slides.length;
  slides[currentSlide].classList.add('active');
  const c = document.getElementById('slideCounter');
  if (c) c.innerText = `${String(currentSlide + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
}

function openHeroDetail(idx) {
  const s = heroSlidesData[idx];
  if (!s) return;
  document.getElementById('hdImg').src = s.img;
  document.getElementById('hdTag').innerText = s.tag;
  document.getElementById('hdTitle').innerText = s.title;
  document.getElementById('hdDesc').innerText = s.desc;
  document.getElementById('hdQuoteBtn').onclick = () => { closeModal('heroDetailModal'); openQuoteModal(s.title); };
  document.getElementById('heroDetailModal')?.classList.add('open');
}

if (window.heroSlideTimer) clearInterval(window.heroSlideTimer);
window.heroSlideTimer = setInterval(() => changeSlide(1), 6000);

setInterval(() => changeSlide(1), 7000);

const defaultItems = [
  { id: 1, title: 'Mağaza Otomatik Kepenk Sistemi', targetPage: 'all', category: 'Otomatik Kepenk', desc: 'Galvanizli çelik lamelli, uzaktan kumandalı yüksek güvenlikli kepenk.', img: 'https://basgrup.com.tr', likes: 12, comments: [] },
  { id: 2, title: 'Plaza Girişi Fotoselli Kapı', targetPage: 'all', category: 'Fotoselli Kapı', desc: 'Radar sensörlü, sessiz motorlu ve temperli camlı kurumsal giriş sistemi.', img: 'https://basgrup.com.tr', likes: 18, comments: [] },
  { id: 3, title: 'Site Otopark Kollu Bariyer', targetPage: 'all', category: 'Kollu Bariyer', desc: 'Hızlı açılır, HGS ve kumanda uyumlu yoğun kullanıma uygun bariyer.', img: 'https://basgrup.com.tr', likes: 9, comments: [] },
  { id: 4, title: 'Villa Yana Kayar Bahçe Kapısı', targetPage: 'all', category: 'Bahçe & Garaj Kapısı', desc: 'Emniyet fotoselli, sessiz kremayer dişli sistemli motorlu bahçe kapısı.', img: 'https://basgrup.com.tr', likes: 15, comments: [] }
];

let items = JSON.parse(localStorage.getItem('kapi_items'));
if (!items || !items.length) { items = defaultItems; localStorage.setItem('kapi_items', JSON.stringify(items)); }
let currentCat = 'Tümü';

function renderItems() {
  const grid = document.getElementById('itemsGrid');
  if (!grid) return;
  const page = location.pathname.split('/').pop().replace('.html', '') || 'index';
  const pageFiltered = items.filter(i => !i.targetPage || i.targetPage === 'all' || i.targetPage === page);
  const filtered = currentCat === 'Tümü' ? pageFiltered : pageFiltered.filter(i => i.category === currentCat);
  grid.innerHTML = filtered.map(item => {
    const imgs = (item.images && item.images.length) ? item.images : [item.img];
    return `
    <div class="card">
      <div style="position:relative;">
        <img src="${imgs[0]}" id="cardImg_${item.id}" data-idx="0" class="card-img" alt="${item.title}">
        ${imgs.length > 1 ? `
          <button onclick="stepCardImg(${item.id}, -1)" style="position:absolute;left:8px;top:50%;transform:translateY(-50%);background:rgba(0,0,0,0.6);color:#fff;border:none;border-radius:50%;width:28px;height:28px;cursor:pointer;">‹</button>
          <button onclick="stepCardImg(${item.id}, 1)" style="position:absolute;right:8px;top:50%;transform:translateY(-50%);background:rgba(0,0,0,0.6);color:#fff;border:none;border-radius:50%;width:28px;height:28px;cursor:pointer;">›</button>
          <span id="cardCnt_${item.id}" style="position:absolute;bottom:8px;right:8px;background:rgba(0,0,0,0.65);color:#fff;font-size:0.72rem;padding:2px 8px;border-radius:10px;">1 / ${imgs.length}</span>
        ` : ''}
      </div>
      <div class="card-body">
        <span class="card-cat">${item.category}</span>
        <h3 class="card-title">${item.title}</h3>
        <p class="card-desc">${item.desc || 'Profesyonel montaj ve teknik servis garantili uygulama.'}</p>
        <div class="card-actions">
          <div><button class="action-btn" onclick="likeItem(${item.id})">❤️ ${item.likes || 0}</button><button class="action-btn" style="margin-left:10px;" onclick="addComment(${item.id})">💬 ${(item.comments || []).length}</button></div>
          <button class="action-btn" style="color:#0066cc;" onclick="openQuoteModal('${item.title}')">Teklif Al ↗</button>
        </div>
      </div>
    </div>`;
  }).join('');
}
function stepCardImg(id, dir) {
  const item = items.find(i => i.id === id); if (!item || !item.images) return;
  const el = document.getElementById('cardImg_' + id);
  const next = (Number(el.dataset.idx) + dir + item.images.length) % item.images.length;
  el.src = item.images[next]; el.dataset.idx = next;
  const cnt = document.getElementById('cardCnt_' + id);
  if (cnt) cnt.innerText = `${next + 1} / ${item.images.length}`;
}
renderItems();
function filterItems(cat, btn) {
  currentCat = cat;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active'); renderItems();
}
function likeItem(id) { const it = items.find(i => i.id === id); if (it) { it.likes = (it.likes || 0) + 1; localStorage.setItem('kapi_items', JSON.stringify(items)); renderItems(); } }
function addComment(id) { const t = prompt('Yorumunuz:'); if (t && t.trim()) { items.find(i => i.id === id).comments.push(t.trim()); localStorage.setItem('kapi_items', JSON.stringify(items)); renderItems(); } }
function toggleAdminModal() { location.href = 'admin.html'; }
function openQuoteModal(p = '') { if (p && document.getElementById('qNote')) document.getElementById('qNote').value = p + ' hakkında teklif almak istiyorum.'; document.getElementById('quoteModal')?.classList.add('open'); }
function closeModal(id) { document.getElementById(id)?.classList.remove('open'); }
function sendWhatsAppQuote() {
  const wa = localStorage.getItem('site_wa') || '905000000000';
  const msg = `Merhaba, ben ${document.getElementById('qName')?.value || ''}. Tel: ${document.getElementById('qPhone')?.value || ''}. Talebim: ${document.getElementById('qNote')?.value || ''}`;
  window.open(`https://wa.me{wa}?text=${encodeURIComponent(msg)}`, '_blank');
}

(function syncAllPages() {
  const navList = JSON.parse(localStorage.getItem('cms_nav_list'));
  const navBox = document.getElementById('navLinks');
  if (navList && navBox) {
    const cur = location.pathname.split('/').pop() || 'index.html';
    navBox.innerHTML = `<a href="index.html" class="${cur === 'index.html' ? 'active' : ''}">Ana Sayfa</a>` +
      navList.map(m => {
        const href = ['kurumsal','urunler','hizmetlerimiz','haberler','belgelerimiz','referanslar','iletisim'].includes(m.slug) ? `${m.slug}.html` : `kurumsal.html?custom=${m.slug}`;
        return `<a href="${href}" class="${cur === href ? 'active' : ''}">${m.label}</a>`;
      }).join('');
  }
  const cfg = JSON.parse(localStorage.getItem('site_cfg'));
  if (cfg && cfg.brand) document.querySelectorAll('.logo').forEach(el => el.innerHTML = cfg.logo ? `<img src="${cfg.logo}" style="height:34px;vertical-align:middle;margin-right:8px;">${cfg.brand}` : cfg.brand);

  const params = new URLSearchParams(location.search);
  const page = params.get('custom') || location.pathname.split('/').pop().replace('.html', '') || 'index';
  const main = document.querySelector('main.container');
  const savedHtml = localStorage.getItem('html_' + page);
  if (savedHtml && main) main.innerHTML = savedHtml;

  if (params.get('cmsEdit') === '1') {
    const st = document.createElement('style');
    st.innerHTML = '.navbar, .footer, .hero-slider { display: none !important; } .page-header { padding-top: 28px !important; } img { cursor: pointer !important; outline: 2px dashed #16a34a !important; }';
    document.head.appendChild(st);
    const imgPicker = document.createElement('input');
    imgPicker.type = 'file'; imgPicker.accept = 'image/*'; imgPicker.setAttribute('capture', 'environment');
    let activeImg = null;
    imgPicker.onchange = () => { if (imgPicker.files[0] && activeImg) { const r = new FileReader(); r.onload = ev => activeImg.src = ev.target.result; r.readAsDataURL(imgPicker.files[0]); } };

    function bindEditables(root) {
      root.querySelectorAll('h1, h2, h3, p, span.card-cat').forEach(el => { el.contentEditable = 'true'; el.style.outline = '1px dashed #0066cc'; el.style.cursor = 'text'; });
      root.querySelectorAll('img').forEach(img => { img.onclick = e => { e.preventDefault(); activeImg = img; imgPicker.click(); }; });
      root.querySelectorAll('.grid > div').forEach(card => {
        card.style.position = 'relative';
        if (!card.querySelector('.del-card-btn')) {
          const del = document.createElement('button'); del.className = 'del-card-btn'; del.innerText = '✕';
          del.style.cssText = 'position:absolute;top:8px;right:8px;background:#ef4444;color:#fff;border:none;border-radius:50%;width:24px;height:24px;cursor:pointer;z-index:10;';
          del.onclick = () => card.remove(); card.appendChild(del);
        }
      });
    }
    bindEditables(document);

    window.addEventListener('message', e => {
      const grid = document.querySelector('main.container .grid');
      if (e.data === 'ADD_CARD' && grid) {
        const div = document.createElement('div'); div.className = 'info-box';
        div.innerHTML = '<span class="card-cat">YENİ BÖLÜM</span><h3 class="card-title">Yeni Kart Başlığı</h3><p class="card-desc">Buraya tıklayarak kart açıklamasını yazabilirsiniz.</p>';
        grid.appendChild(div); bindEditables(div);
      }
      if (e.data === 'SAVE_PAGE' && main) {
        main.querySelectorAll('.del-card-btn').forEach(b => b.remove());
        main.querySelectorAll('[contenteditable]').forEach(el => { el.removeAttribute('contenteditable'); el.style.outline = ''; });
        localStorage.setItem('html_' + page, main.innerHTML);
        bindEditables(main);
        window.parent.postMessage({ type: 'SAVED_OK', code: main.innerHTML }, '*');
      }
    });
  }
})();
/* ==========================================================================
   SAYFA GEÇİŞLERİNDE SIFIRLANMAYAN KESİNTİSİZ ARKA PLAN MOTORU
   ========================================================================== */
(function initPersistentBackground() {
    // Klasöründeki görsel sayısı (bg1'den bg11'e kadar otomatik tarar)
    const TOTAL_BG_IMAGES = 11;
    const SLIDE_DURATION_MS = 6000; // Her görsel 6 saniyede bir değişir

    const wrap = document.createElement("div");
    wrap.id = "persistent-bg-wrap";
    wrap.innerHTML = `
        <div id="pBgSlideA" class="persistent-bg-slide"></div>
        <div id="pBgSlideB" class="persistent-bg-slide"></div>
        <div id="persistent-bg-overlay"></div>
    `;
    document.body.prepend(wrap);

    const slideA = document.getElementById("pBgSlideA");
    const slideB = document.getElementById("pBgSlideB");
    let useSlideA = true;
    let lastIndex = -1;

    // Hem .jpg hem .png dosyalarını otomatik tanıyan yardımcı
    function setSlideImage(slideEl, indexNumber) {
        const jpgPath = `bg${indexNumber}.jpg`;
        const pngPath = `bg${indexNumber}.png`;
        const tester = new Image();
        tester.onload = () => { slideEl.style.backgroundImage = `url('${jpgPath}')`; };
        tester.onerror = () => { slideEl.style.backgroundImage = `url('${pngPath}')`; };
        tester.src = jpgPath;
    }

    // Evrensel saat üzerinden o an hangi görselin gösterileceğini hesaplar
    // Böylece sayfa değişse bile slayt kaldığı yerden kesintisiz devam eder
    function syncBackgroundSlide() {
        const currentIndex = (Math.floor(Date.now() / SLIDE_DURATION_MS) % TOTAL_BG_IMAGES) + 1;
        if (currentIndex === lastIndex) return;
        lastIndex = currentIndex;

        const incoming = useSlideA ? slideA : slideB;
        const outgoing = useSlideA ? slideB : slideA;
        useSlideA = !useSlideA;

        setSlideImage(incoming, currentIndex);
        incoming.classList.add("active");
        outgoing.classList.remove("active");
    }

    syncBackgroundSlide();
    setInterval(syncBackgroundSlide, 1000);
})();/* ==========================================================================
   OTOMATİK DİNAMİK SEO & ARAMA MOTORU OPTİMİZASYON MOTORU (TÜM SAYFALAR)
   ========================================================================== */
(function initDynamicSEO() {
  const cfg = JSON.parse(localStorage.getItem('site_cfg')) || {};
  const brand = cfg.brand || 'Otomatik Kapı Sistemleri';
  const phone = cfg.phone || '05XX XXX XX XX';
  const address = cfg.address || 'Ankara, Türkiye';

  // 1. Sayfa Başlığı ve Açıklamasını İçeriğe Göre Otomatik Ayarla
  const pageH1 = document.querySelector('h1')?.innerText?.trim() || document.title;
  const pageDesc = document.querySelector('main p, .hero-slider p, .page-header p')?.innerText?.trim()
    || `${brand} - Otomatik kepenk, fotoselli kapı, bahçe kapısı ve kollu bariyer sistemleri montaj ve 7/24 teknik servis.`;

  document.title = `${pageH1} | ${brand}`;

  function setMeta(attrName, attrVal, content) {
    let tag = document.querySelector(`meta[${attrName}="${attrVal}"]`);
    if (!tag) {
      tag = document.createElement('meta');
      tag.setAttribute(attrName, attrVal);
      document.head.appendChild(tag);
    }
    tag.setAttribute('content', content.slice(0, 160));
  }

  setMeta('name', 'description', pageDesc);
  setMeta('name', 'robots', 'index, follow, max-image-preview:large');
  setMeta('property', 'og:title', `${pageH1} | ${brand}`);
  setMeta('property', 'og:description', pageDesc);
  setMeta('property', 'og:type', 'website');
  setMeta('property', 'og:url', location.href);

  // 2. Yeni Eklenen Projeleri ve İşletme Bilgilerini Google Schema (JSON-LD) Olarak Göm
  const currentItems = JSON.parse(localStorage.getItem('kapi_items')) || [];
  const schemaData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "LocalBusiness",
        "name": brand,
        "telephone": phone,
        "address": { "@type": "PostalAddress", "addressLocality": "Ankara", "addressCountry": "TR", "streetAddress": address },
        "url": location.origin
      },
      {
        "@type": "ItemList",
        "name": `${brand} Projeler ve Sistemler`,
        "numberOfItems": currentItems.length,
        "itemListElement": currentItems.slice(0, 20).map((it, i) => ({
          "@type": "ListItem",
          "position": i + 1,
          "name": it.title,
          "description": it.desc || it.category
        }))
      }
    ]
  };

  let ldScript = document.getElementById('dynamic-seo-schema');
  if (!ldScript) {
    ldScript = document.createElement('script');
    ldScript.id = 'dynamic-seo-schema';
    ldScript.type = 'application/ld+json';
    document.head.appendChild(ldScript);
  }
  ldScript.textContent = JSON.stringify(schemaData);
})();

/* ==========================================================================
   TÜM SAYFALARDA ALT BİLGİ (FOOTER) TELİF VE TASARIMCI İMZASI GÜNCELLEMESİ
   ========================================================================== */
(function updateFooterCopyright() {
  const footerBottom = document.querySelector('.footer-bottom');
  if (footerBottom) {
    footerBottom.innerHTML = '© 2026 Zeysen Otomatik Kapı Sistemleri. Tüm Hakları Saklıdır. | <strong>Sertan ALVER</strong> tarafından tasarlanmıştır.';
  }
})();
/* ==========================================================================
   TÜM SAYFALARDA SAĞ TIK, KAYNAK KODU VE GELİŞTİRİCİ KISAYOLU KORUMASI
   ========================================================================== */
(function protectSiteContent() {
  // 1. Sağ tık menüsünü tüm sayfalarda kapat (yönetici paneli hariç)
  if (location.pathname.includes('admin.html')) return;

  document.addEventListener('contextmenu', function(e) {
    e.preventDefault();
  });

  // 2. F12, Ctrl+Shift+I/J/C, Ctrl+U ve Ctrl+S kısayollarını engelle
  document.addEventListener('keydown', function(e) {
    const k = e.key ? e.key.toUpperCase() : '';
    if (
      e.keyCode === 123 || // F12
      (e.ctrlKey && e.shiftKey && (k === 'I' || k === 'J' || k === 'C')) || // İncele / Konsol
      (e.ctrlKey && (k === 'U' || k === 'S')) || // Kaynağı Görüntüle / Farklı Kaydet
      (e.metaKey && e.altKey && (k === 'I' || k === 'J' || k === 'U')) // Mac kısayolları
    ) {
      e.preventDefault();
      return false;
    }
  });

  // 3. Resimlerin sürüklenip masaüstüne kopyalanmasını engelle
  document.addEventListener('dragstart', function(e) {
    if (e.target.tagName === 'IMG') e.preventDefault();
  });
})();
/* ==========================================================================
   YAPILAN İŞLER FOTOĞRAF İNCELEME PENCERESİ (SADECE O İŞİN RESİMLERİ)
   ========================================================================== */
(function initItemGalleryLightbox() {
  let activeImgs = [];
  let activeIdx = 0;

  // 1. İnceleme penceresini (Modal) sayfaya otomatik ekle
  const modal = document.createElement('div');
  modal.id = 'itemLightboxModal';
  modal.style.cssText = 'display:none; position:fixed; inset:0; background:rgba(9,13,22,0.92); z-index:9999; justify-content:center; align-items:center; padding:16px;';
  modal.innerHTML =
    '<div style="position:relative; max-width:860px; width:100%; background:#0f172a; border:1px solid #334155; border-radius:12px; overflow:hidden; color:#fff; text-align:center;">' +
      '<div style="display:flex; justify-content:space-between; align-items:center; padding:12px 16px; background:#1e293b;">' +
        '<strong id="lbTitle" style="font-size:0.95rem;"></strong>' +
        '<div style="display:flex; align-items:center; gap:12px;">' +
          '<span id="lbCounter" style="font-size:0.82rem; color:#94a3b8;"></span>' +
          '<button id="lbCloseBtn" style="background:#ef4444; color:#fff; border:none; border-radius:6px; padding:4px 10px; font-weight:700; cursor:pointer;">✕ Kapat</button>' +
        '</div>' +
      '</div>' +
      '<div style="position:relative; background:#000; display:flex; align-items:center; justify-content:center; min-height:280px;">' +
        '<img id="lbImage" src="" alt="" style="max-width:100%; max-height:70vh; object-fit:contain;">' +
        '<button id="lbPrevBtn" style="position:absolute; left:12px; top:50%; transform:translateY(-50%); background:rgba(15,23,42,0.8); color:#fff; border:1px solid #475569; border-radius:50%; width:42px; height:42px; font-size:1.4rem; cursor:pointer;">‹</button>' +
        '<button id="lbNextBtn" style="position:absolute; right:12px; top:50%; transform:translateY(-50%); background:rgba(15,23,42,0.8); color:#fff; border:1px solid #475569; border-radius:50%; width:42px; height:42px; font-size:1.4rem; cursor:pointer;">›</button>' +
      '</div>' +
      '<div style="padding:12px 16px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">' +
        '<small id="lbDesc" style="color:#cbd5e1; text-align:left; flex:1;"></small>' +
        '<button id="lbQuoteBtn" class="btn-cta" style="padding:8px 14px; font-size:0.82rem;">Bu İş İçin Teklif Al ↗</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(modal);

  function renderLightboxSlide() {
    document.getElementById('lbImage').src = activeImgs[activeIdx];
    document.getElementById('lbCounter').textContent = (activeIdx + 1) + ' / ' + activeImgs.length;
    const showArrows = activeImgs.length > 1 ? 'block' : 'none';
    document.getElementById('lbPrevBtn').style.display = showArrows;
    document.getElementById('lbNextBtn').style.display = showArrows;
  }

  // 2. Kart resmine tıklandığında sadece o işin resimlerini yükle ve aç
  document.addEventListener('click', function(e) {
    const imgEl = e.target.closest('.card-img');
    if (!imgEl) return;
    const itemId = Number(imgEl.id.replace('cardImg_', ''));
    const allItems = JSON.parse(localStorage.getItem('kapi_items')) || (typeof items !== 'undefined' ? items : []);
    const found = allItems.find(x => x.id === itemId);
    if (!found) return;

    activeImgs = (found.images && found.images.length) ? found.images : [found.img];
    activeIdx = Number(imgEl.dataset.idx) || 0;

    document.getElementById('lbTitle').textContent = found.title;
    document.getElementById('lbDesc').textContent = found.desc || '';
    document.getElementById('lbQuoteBtn').onclick = function() {
      modal.style.display = 'none';
      if (typeof openQuoteModal === 'function') openQuoteModal(found.title);
    };
    renderLightboxSlide();
    modal.style.display = 'flex';
  });

  // 3. Ok tuşları, kapatma ve klavye yön tuşları
  document.getElementById('lbPrevBtn').onclick = function() {
    activeIdx = (activeIdx - 1 + activeImgs.length) % activeImgs.length;
    renderLightboxSlide();
  };
  document.getElementById('lbNextBtn').onclick = function() {
    activeIdx = (activeIdx + 1) % activeImgs.length;
    renderLightboxSlide();
  };
  document.getElementById('lbCloseBtn').onclick = function() { modal.style.display = 'none'; };
  modal.onclick = function(e) { if (e.target === modal) modal.style.display = 'none'; };
  document.addEventListener('keydown', function(e) {
    if (modal.style.display !== 'flex') return;
    if (e.key === 'ArrowLeft') document.getElementById('lbPrevBtn').click();
    if (e.key === 'ArrowRight') document.getElementById('lbNextBtn').click();
    if (e.key === 'Escape') modal.style.display = 'none';
  });
})();
/* ==========================================================================
   KART İÇİ ÇOKLU FOTOĞRAF OTOMATİK GEÇİŞ MOTORU (1 -> 2 -> 3)
   ========================================================================== */
(function initAutoCardSlideshow() {
  setInterval(function() {
    if (typeof items === 'undefined' || !Array.isArray(items)) return;
    items.forEach(function(item) {
      if (item.images && item.images.length > 1) {
        const imgEl = document.getElementById('cardImg_' + item.id);
        if (imgEl && typeof stepCardImg === 'function') {
          stepCardImg(item.id, 1);
        }
      }
    });
  }, 3500);
})();

