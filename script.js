// ============================================================================
// 1. KONFIGURASI SISTEM
// ============================================================================
const CONFIG = {
  extent: {
    barat: 122.64803388462475,
    timur: 123.33915863800279,
    utara: -8.063381703742317,
    selatan: -8.646170985328775
  },
  raster: {
    elevationUrl: 'data/flores_timur_raw.tif',
    elevationOverlayUrl: 'data/flores_timur_rendered.png',
    hazardUrl: 'data/longsor_indeks_4326.tif',
    width: 2488,
    height: 2098,
    elevationNoData: 32767,
    hazardNoDataThreshold: -1e30
  },
  basemaps: {
    jalan: {
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      attribution: '© OpenStreetMap contributors'
    },
    satelit: {
      tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
      attribution: 'Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics'
    }
  },
  elevationClasses: [
    { kelas: 1, max: 50, label: '0–50 mdpl', kategori: 'Pesisir', warna: '#ffffd4' },
    { kelas: 2, max: 200, label: '51–200 mdpl', kategori: 'Dataran rendah', warna: '#fed98e' },
    { kelas: 3, max: 500, label: '201–500 mdpl', kategori: 'Dataran sedang', warna: '#fe9929' },
    { kelas: 4, max: 1000, label: '501–1000 mdpl', kategori: 'Dataran tinggi', warna: '#d95f0e' },
    { kelas: 5, max: Infinity, label: '>1000 mdpl', kategori: 'Pegunungan', warna: '#993404' }
  ],
  hazardClasses: [
    {
      kelas: 1,
      max: 0.2,
      label: '0.0–0.2',
      kategori: 'Sangat Rendah',
      warna: '#fee5d9',
      rgb: [254, 229, 217],
      prioritas: 'Pantau rutin',
      rekomendasi: 'Bahaya longsor di lokasi ini sangat rendah. Cukup dipantau secara rutin, terutama kalau ada perubahan lahan atau hujan sangat deras.'
    },
    {
      kelas: 2,
      max: 0.4,
      label: '>0.2–0.4',
      kategori: 'Rendah',
      warna: '#fcae91',
      rgb: [252, 174, 145],
      prioritas: 'Pantau berkala',
      rekomendasi: 'Bahaya longsor di lokasi ini rendah. Tetap dipantau secara berkala dan waspada saat musim hujan.'
    },
    {
      kelas: 3,
      max: 0.6,
      label: '>0.4–0.6',
      kategori: 'Sedang',
      warna: '#fb6a4a',
      rgb: [251, 106, 74],
      prioritas: 'Perlu perhatian',
      rekomendasi: 'Bahaya longsor di lokasi ini sedang. Perlu perhatian dan pengecekan lebih lanjut, terutama sebelum ada pembangunan atau perubahan lahan.'
    },
    {
      kelas: 4,
      max: 0.8,
      label: '>0.6–0.8',
      kategori: 'Tinggi',
      warna: '#de2d26',
      rgb: [222, 45, 38],
      prioritas: 'Prioritas tinggi',
      rekomendasi: 'Bahaya longsor di lokasi ini tinggi. Lokasi sebaiknya ditinjau dan dicek langsung di lapangan, lalu dipertimbangkan perlu tidaknya langkah pengurangan bahaya.'
    },
    {
      kelas: 5,
      max: 1.0,
      label: '>0.8–1.0',
      kategori: 'Sangat Tinggi',
      warna: '#a50f15',
      rgb: [165, 15, 21],
      prioritas: 'Prioritas utama',
      rekomendasi: 'Bahaya longsor di lokasi ini sangat tinggi. Lokasi perlu segera dicek langsung di lapangan. Hindari pembangunan baru sebelum ada kajian, lalu susun rencana pengurangan bahaya (misalnya perkuatan lereng, pengaturan drainase, dan pemberitahuan ke warga).'
    }
  ]
};

let elevationArray = null;
let hazardArray = null;
let hazardDataUrl = null;
let activePopup = null;
let crossChart = null;

// Elemen DOM
const statusBanner = document.getElementById('status-banner');
const cursorCoordsEl = document.getElementById('cursor-coords');
const activeLayersStatusEl = document.getElementById('active-layers-status');
const leftPanel = document.getElementById('left-panel');
const rightPanel = document.getElementById('right-panel');
const btnCollapseLeft = document.getElementById('btn-collapse-left');
const btnCollapseRight = document.getElementById('btn-collapse-right');
const btnMobileControls = document.getElementById('btn-mobile-controls');
const toggleHazard = document.getElementById('toggle-hazard');
const sliderHazardOpacity = document.getElementById('slider-hazard-opacity');
const hazardOpacityValue = document.getElementById('hazard-opacity-value');
const toggleElevation = document.getElementById('toggle-elevation');
const sliderElevationOpacity = document.getElementById('slider-elevation-opacity');
const elevationOpacityValue = document.getElementById('elevation-opacity-value');
const modalCaraBaca = document.getElementById('modal-cara-baca');

// ============================================================================
// 2. INISIALISASI PETA
// ============================================================================
const map = new maplibregl.Map({
  container: 'map',
  attributionControl: false,
  style: {
    version: 8,
    sources: {
      basemap: {
        type: 'raster',
        tiles: CONFIG.basemaps.jalan.tiles,
        tileSize: 256,
        attribution: CONFIG.basemaps.jalan.attribution
      }
    },
    layers: [{ id: 'basemap-layer', type: 'raster', source: 'basemap' }]
  },
  center: [
    (CONFIG.extent.barat + CONFIG.extent.timur) / 2,
    (CONFIG.extent.utara + CONFIG.extent.selatan) / 2
  ],
  zoom: 9
});

map.addControl(new maplibregl.ScaleControl({ maxWidth: 100, unit: 'metric' }), 'bottom-right');
map.addControl(new maplibregl.AttributionControl({ compact: false }), 'bottom-right');

function resetMapView() {
  const { barat, timur, utara, selatan } = CONFIG.extent;
  map.fitBounds(
    [
      [barat, selatan],
      [timur, utara]
    ],
    { padding: 30, duration: 700 }
  );
}

// ============================================================================
// 3. PEMUATAN DATA RASTER
// ============================================================================
async function loadElevation() {
  const res = await fetch(CONFIG.raster.elevationUrl);
  if (!res.ok) throw new Error(`HTTP ${res.status} pada ${CONFIG.raster.elevationUrl}`);
  const buffer = await res.arrayBuffer();
  const tiff = await GeoTIFF.fromArrayBuffer(buffer);
  const image = await tiff.getImage();
  const rasters = await image.readRasters({ interleave: false });
  elevationArray = rasters[0];
}

async function loadLandslideHazard() {
  const res = await fetch(CONFIG.raster.hazardUrl);
  if (!res.ok) throw new Error(`HTTP ${res.status} pada ${CONFIG.raster.hazardUrl}`);
  const buffer = await res.arrayBuffer();
  const tiff = await GeoTIFF.fromArrayBuffer(buffer);
  const image = await tiff.getImage();
  const rasters = await image.readRasters({ interleave: false });
  hazardArray = rasters[0];
  hazardDataUrl = buildHazardOverlayDataUrl(hazardArray);
}

function buildHazardOverlayDataUrl(arr) {
  const { width, height } = CONFIG.raster;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const imgData = ctx.createImageData(width, height);
  const data = imgData.data;

  for (let i = 0; i < arr.length; i++) {
    const val = arr[i];
    const idx = i * 4;
    if (!isValidHazard(val)) {
      data[idx + 3] = 0;
      continue;
    }
    const cls = classifyHazard(val);
    data[idx] = cls.rgb[0];
    data[idx + 1] = cls.rgb[1];
    data[idx + 2] = cls.rgb[2];
    data[idx + 3] = 255;
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL('image/png');
}

// ============================================================================
// 4. PENGOLAHAN DAN PENYELARASAN DATA
// ============================================================================
function isValidElevation(val) {
  return val !== undefined && val !== CONFIG.raster.elevationNoData;
}

function isValidHazard(val) {
  return (
    val !== undefined &&
    !Number.isNaN(val) &&
    val > CONFIG.raster.hazardNoDataThreshold &&
    val >= 0 &&
    val <= 1.0001
  );
}

function getPixelIndex(lng, lat) {
  const { barat, timur, utara, selatan } = CONFIG.extent;
  const { width, height } = CONFIG.raster;
  if (lng < barat || lng > timur || lat > utara || lat < selatan) return -1;

  const col = Math.floor(((lng - barat) / (timur - barat)) * width);
  const row = Math.floor(((utara - lat) / (utara - selatan)) * height);
  if (col < 0 || col >= width || row < 0 || row >= height) return -1;

  return row * width + col;
}

function getValuesAt(lng, lat) {
  const idx = getPixelIndex(lng, lat);
  if (idx < 0) return { elevasi: null, bahaya: null };

  const rawElev = elevationArray ? elevationArray[idx] : undefined;
  const rawHaz = hazardArray ? hazardArray[idx] : undefined;

  return {
    elevasi: isValidElevation(rawElev) ? rawElev : null,
    bahaya: isValidHazard(rawHaz) ? Math.min(1, Math.max(0, rawHaz)) : null
  };
}

// ============================================================================
// 5. KLASIFIKASI
// ============================================================================
function classifyElevation(m) {
  for (const item of CONFIG.elevationClasses) {
    if (m <= item.max) return item;
  }
  return CONFIG.elevationClasses[CONFIG.elevationClasses.length - 1];
}

function classifyHazard(val) {
  for (const item of CONFIG.hazardClasses) {
    if (val <= item.max) return item;
  }
  return CONFIG.hazardClasses[CONFIG.hazardClasses.length - 1];
}

function getPriorityCategory(hazardClass) {
  return hazardClass ? hazardClass.prioritas : 'Tidak ada data';
}

function getRecommendation(hazardClass) {
  return hazardClass
    ? hazardClass.rekomendasi
    : 'Data indeks bahaya tidak tersedia pada lokasi ini. Tidak dapat diasumsikan aman dari tanah longsor.';
}

// ============================================================================
// 6. PENGELOLAAN LAYER PETA
// ============================================================================
function addElevationLayer() {
  const { barat, timur, utara, selatan } = CONFIG.extent;
  map.addSource('elevation-overlay', {
    type: 'image',
    url: CONFIG.raster.elevationOverlayUrl,
    coordinates: [
      [barat, utara],
      [timur, utara],
      [timur, selatan],
      [barat, selatan]
    ]
  });

  map.addLayer({
    id: 'elevation-layer',
    type: 'raster',
    source: 'elevation-overlay',
    paint: {
      'raster-opacity': Number(sliderElevationOpacity.value) / 100,
      'raster-resampling': 'nearest'
    }
  });
}

function addHazardLayer() {
  if (!hazardDataUrl) return;
  const { barat, timur, utara, selatan } = CONFIG.extent;
  map.addSource('hazard-overlay', {
    type: 'image',
    url: hazardDataUrl,
    coordinates: [
      [barat, utara],
      [timur, utara],
      [timur, selatan],
      [barat, selatan]
    ]
  });

  map.addLayer({
    id: 'hazard-layer',
    type: 'raster',
    source: 'hazard-overlay',
    paint: {
      'raster-opacity': Number(sliderHazardOpacity.value) / 100,
      'raster-resampling': 'nearest'
    }
  });
}

function updateActiveLayersCount() {
  const count = (toggleHazard.checked ? 1 : 0) + (toggleElevation.checked ? 1 : 0);
  activeLayersStatusEl.textContent = `${count} Aktif`;
}

function toggleLayer(layerId, visible) {
  if (map.getLayer(layerId)) {
    map.setLayoutProperty(layerId, 'visibility', visible ? 'visible' : 'none');
  }
  updateActiveLayersCount();
}

function setLayerOpacity(layerId, opacityPercent) {
  if (map.getLayer(layerId)) {
    map.setPaintProperty(layerId, 'raster-opacity', opacityPercent / 100);
  }
}

function bringLayerToTop(layerKey) {
  topLayer = layerKey;
  if (layerKey === 'hazard' && map.getLayer('hazard-layer')) {
    map.moveLayer('hazard-layer');
  } else if (layerKey === 'elevation' && map.getLayer('elevation-layer')) {
    map.moveLayer('elevation-layer');
  }
}

function setBasemap(key) {
  const cfg = CONFIG.basemaps[key];
  if (!cfg || !map.getSource('basemap')) return;
  map.removeLayer('basemap-layer');
  map.removeSource('basemap');
  map.addSource('basemap', {
    type: 'raster',
    tiles: cfg.tiles,
    tileSize: 256,
    attribution: cfg.attribution
  });
  const firstOverlay = map.getLayer('elevation-layer')
    ? 'elevation-layer'
    : map.getLayer('hazard-layer')
    ? 'hazard-layer'
    : undefined;
  map.addLayer({ id: 'basemap-layer', type: 'raster', source: 'basemap' }, firstOverlay);
}

// ============================================================================
// 7. INTERAKSI PETA
// ============================================================================
function buildLocationHTML(lat, lng, elevasi, bahaya) {
  if (elevasi === null && bahaya === null) {
    return `
      <div class="info-card">
        <div class="popup-header-row">
          <strong>Di Luar Cakupan Data</strong>
          <button type="button" class="btn-popup-close" id="btn-close-popup">Tutup</button>
        </div>
        <div class="info-grid">
          <span class="info-label">Koordinat</span>
          <span class="mono">${lat.toFixed(5)}, ${lng.toFixed(5)}</span>
        </div>
        <p class="placeholder-text">Data tidak tersedia pada lokasi ini (laut / luar cakupan daratan Flores Timur / area NoData). Lokasi ini tidak dapat diasumsikan aman.</p>
      </div>
    `;
  }

  const elevClass = elevasi !== null ? classifyElevation(elevasi) : null;
  const hazClass = bahaya !== null ? classifyHazard(bahaya) : null;
  const hazText = bahaya !== null ? `${bahaya.toFixed(2)} (${hazClass.kategori})` : 'Data indeks bahaya tidak tersedia';
  const elevText = elevasi !== null ? `${elevasi.toLocaleString('id-ID')} mdpl (${elevClass.kategori})` : 'Tidak ada data';
  const priorityText = getPriorityCategory(hazClass);

  return `
    <div class="info-card">
      <div class="popup-header-row">
        <div class="info-badge-row">
          <span class="color-dot" style="background-color: ${hazClass ? hazClass.warna : '#9ca3af'};"></span>
          <strong>${hazClass ? `Bahaya ${hazClass.kategori}` : 'Indeks Bahaya Tidak Tersedia'}</strong>
        </div>
        <button type="button" class="btn-popup-close" id="btn-close-popup">Tutup</button>
      </div>
      <div class="info-grid">
        <span class="info-label">Koordinat</span>
        <span class="mono">${lat.toFixed(5)}, ${lng.toFixed(5)}</span>
        <span class="info-label">Indeks Bahaya</span>
        <span><strong>${hazText}</strong></span>
        <span class="info-label">Elevasi</span>
        <span>${elevText}</span>
        <span class="info-label">Prioritas</span>
        <span>${priorityText}</span>
      </div>
      <div class="rec-box">
        <p style="margin:0 0 6px;">${getRecommendation(hazClass)}</p>
        <p style="margin:0;font-size:0.7rem;font-style:italic;color:#64748b;">Ini gambaran awal dari data, bukan kepastian bahwa longsor akan terjadi.</p>
      </div>
    </div>
  `;
}

map.on('mousemove', (e) => {
  cursorCoordsEl.textContent = `${e.lngLat.lat.toFixed(5)}, ${e.lngLat.lng.toFixed(5)}`;
});

map.on('click', (e) => {
  const { lng, lat } = e.lngLat;
  const { elevasi, bahaya } = getValuesAt(lng, lat);
  const popupHTML = buildLocationHTML(lat, lng, elevasi, bahaya);

  if (activePopup) activePopup.remove();
  activePopup = new maplibregl.Popup({ closeButton: false, closeOnClick: true, maxWidth: '320px' })
    .setLngLat([lng, lat])
    .setHTML(popupHTML)
    .addTo(map);

  const closeBtn = document.getElementById('btn-close-popup');
  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      if (activePopup) activePopup.remove();
    });
  }
});

// ============================================================================
// 8. STATISTIK & ANALISIS
// ============================================================================
function formatNumber(value, decimals = 0) {
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  }).format(value);
}

function computeStats() {
  const { barat, timur, utara, selatan } = CONFIG.extent;
  const { width, height } = CONFIG.raster;
  const pixelHeightM = ((utara - selatan) / height) * 111320;
  const degWidthM = ((timur - barat) / width) * 111320;

  const elevArea = [0, 0, 0, 0, 0];
  const hazArea = [0, 0, 0, 0, 0];
  const crossMatrix = Array.from({ length: 5 }, () => [0, 0, 0, 0, 0]);

  let totalElevHa = 0;
  let totalHazHa = 0;
  let maxElev = -Infinity;

  for (let row = 0; row < height; row++) {
    const latMid = utara - ((row + 0.5) / height) * (utara - selatan);
    const pixelWidthM = degWidthM * Math.cos((latMid * Math.PI) / 180);
    const pixelAreaHa = (pixelHeightM * pixelWidthM) / 10000;
    const offset = row * width;

    for (let col = 0; col < width; col++) {
      const idx = offset + col;
      const eVal = elevationArray[idx];
      const hVal = hazardArray[idx];
      const eValid = isValidElevation(eVal);
      const hValid = isValidHazard(hVal);

      let eIdx = -1;
      let hIdx = -1;

      if (eValid) {
        if (eVal > maxElev) maxElev = eVal;
        totalElevHa += pixelAreaHa;
        eIdx = classifyElevation(eVal).kelas - 1;
        elevArea[eIdx] += pixelAreaHa;
      }

      if (hValid) {
        totalHazHa += pixelAreaHa;
        hIdx = classifyHazard(Math.min(1, Math.max(0, hVal))).kelas - 1;
        hazArea[hIdx] += pixelAreaHa;
      }

      if (eValid && hValid) {
        crossMatrix[eIdx][hIdx] += pixelAreaHa;
      }
    }
  }

  return { totalElevHa, totalHazHa, maxElev, elevArea, hazArea, crossMatrix };
}

function renderAnalysisAndPriority(stats) {
  // KPI Cards
  document.getElementById('kpi-elev-area').textContent = formatNumber(Math.round(stats.totalElevHa));
  document.getElementById('kpi-haz-area').textContent = formatNumber(Math.round(stats.totalHazHa));
  const highPct = stats.totalHazHa > 0 ? ((stats.hazArea[3] + stats.hazArea[4]) / stats.totalHazHa) * 100 : 0;
  document.getElementById('kpi-high-pct').textContent = `${formatNumber(highPct, 1)}%`;
  document.getElementById('kpi-max-elev').textContent = formatNumber(maxElevSafe(stats.maxElev));

  // Progress bars Bahaya
  document.getElementById('hazard-bars').innerHTML = CONFIG.hazardClasses
    .map((c, i) => {
      const pct = stats.totalHazHa > 0 ? (stats.hazArea[i] / stats.totalHazHa) * 100 : 0;
      return `
        <div class="progress-item">
          <div class="progress-head">
            <span>${c.kategori}</span>
            <span class="mono">${formatNumber(Math.round(stats.hazArea[i]))} ha (${formatNumber(pct, 1)}%)</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${pct.toFixed(1)}%;background:${c.warna}"></div>
          </div>
        </div>
      `;
    })
    .join('');

  // Progress bars Elevasi
  document.getElementById('elevation-bars').innerHTML = CONFIG.elevationClasses
    .map((c, i) => {
      const pct = stats.totalElevHa > 0 ? (stats.elevArea[i] / stats.totalElevHa) * 100 : 0;
      return `
        <div class="progress-item">
          <div class="progress-head">
            <span>${c.kategori}</span>
            <span class="mono">${formatNumber(Math.round(stats.elevArea[i]))} ha (${formatNumber(pct, 1)}%)</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${pct.toFixed(1)}%;background:${c.warna}"></div>
          </div>
        </div>
      `;
    })
    .join('');

  // Tab Prioritas
  document.getElementById('priority-list').innerHTML = CONFIG.hazardClasses
    .map((c, i) => {
      const pct = stats.totalHazHa > 0 ? (stats.hazArea[i] / stats.totalHazHa) * 100 : 0;
      return `
        <div class="priority-item">
          <div class="priority-top">
            <span>${c.kategori}</span>
            <span class="mono">${formatNumber(Math.round(stats.hazArea[i]))} ha (${formatNumber(pct, 1)}%)</span>
          </div>
          <div>${c.prioritas}</div>
        </div>
      `;
    })
    .join('');

  // Grafik silang Chart.js
  try {
    if (typeof Chart === 'undefined') throw new Error('Chart.js tidak tersedia');
    if (crossChart) crossChart.destroy();
    crossChart = new Chart(document.getElementById('chart-cross'), {
      type: 'bar',
      data: {
        labels: ['Pesisir', 'Rendah', 'Sedang', 'Tinggi', 'Pegunungan'],
        datasets: CONFIG.hazardClasses.map((hCls, hIdx) => ({
          label: hCls.kategori,
          data: stats.crossMatrix.map((row) => Math.round(row[hIdx])),
          backgroundColor: hCls.warna
        }))
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { bottom: 4 } },
        plugins: {
          legend: {
            display: true,
            position: 'bottom',
            labels: { boxWidth: 10, padding: 8, font: { size: 10 } }
          },
          tooltip: {
            callbacks: {
              label(ctx) {
                const val = ctx.parsed.y || 0;
                const totalBar = ctx.chart.data.datasets.reduce(
                  (sum, ds) => sum + (ds.data[ctx.dataIndex] || 0),
                  0
                );
                const pct = totalBar > 0 ? (val / totalBar) * 100 : 0;
                return `${ctx.dataset.label}: ${formatNumber(val)} ha (${formatNumber(pct, 1)}%)`;
              }
            }
          }
        },
        scales: {
          x: {
            stacked: true,
            ticks: { maxRotation: 0, minRotation: 0, font: { size: 10 } }
          },
          y: {
            stacked: true,
            ticks: { font: { size: 10 } }
          }
        }
      }
    });
  } catch (err) {
    document.querySelector('.chart-wrap').innerHTML = `<p class="placeholder-text">Grafik tidak dapat dimuat: ${err.message}</p>`;
  }
}

function maxElevSafe(val) {
  return Number.isFinite(val) ? val : 0;
}

// ============================================================================
// 9. NAVIGASI DAN UI
// ============================================================================
function renderLegends() {
  document.getElementById('hazard-legend-list').innerHTML = CONFIG.hazardClasses
    .map((c) => `<li class="legend-item"><span class="swatch-sm" style="background:${c.warna}"></span><span>${c.kategori}</span></li>`)
    .join('');

  document.getElementById('elevation-legend-list').innerHTML = CONFIG.elevationClasses
    .map((c) => `<li class="legend-item"><span class="swatch-sm" style="background:${c.warna}"></span><span>${c.kategori}</span></li>`)
    .join('');
}

function setRightPanelOpen(isOpen) {
  rightPanel.classList.toggle('collapsed', !isOpen);
  rightPanel.style.display = '';
  btnCollapseRight.textContent = isOpen ? (window.innerWidth <= 768 ? 'Tutup' : 'Ciutkan') : 'Buka';
  btnCollapseRight.setAttribute('aria-expanded', String(isOpen));
  map.resize();
}

function syncRightPanelByViewport() {
  const isMobile = window.innerWidth <= 768;
  setRightPanelOpen(!isMobile);
}

function setupPanelCollapse(panel, btn, defaultCollapsed = false, resizeMap = false) {
  if (panel === rightPanel) {
    syncRightPanelByViewport();
    btn.addEventListener('click', () => {
      const isCurrentlyCollapsed = panel.classList.contains('collapsed');
      setRightPanelOpen(isCurrentlyCollapsed);
    });
    return;
  }

  if (defaultCollapsed) {
    panel.classList.add('collapsed');
    btn.textContent = 'Buka';
    btn.setAttribute('aria-expanded', 'false');
  }
  btn.addEventListener('click', () => {
    const collapsed = panel.classList.toggle('collapsed');
    btn.textContent = collapsed ? 'Buka' : (window.innerWidth <= 768 ? 'Tutup' : 'Ciutkan');
    btn.setAttribute('aria-expanded', String(!collapsed));
    if (resizeMap) map.resize();
  });
}

setupPanelCollapse(leftPanel, btnCollapseLeft, false, false);
setupPanelCollapse(rightPanel, btnCollapseRight, false, true);

if (btnMobileControls) {
  btnMobileControls.addEventListener('click', () => {
    setRightPanelOpen(true);
  });
}

let lastIsMobile = window.innerWidth <= 768;
window.addEventListener('resize', () => {
  const nowIsMobile = window.innerWidth <= 768;
  if (nowIsMobile !== lastIsMobile) {
    lastIsMobile = nowIsMobile;
    syncRightPanelByViewport();
  } else {
    map.resize();
  }
});

// Tab segmented
document.querySelectorAll('.seg-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.seg-tab').forEach((b) => {
      b.classList.remove('active');
      b.setAttribute('aria-selected', 'false');
    });
    document.querySelectorAll('.tab-pane').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    btn.setAttribute('aria-selected', 'true');
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
  });
});

// Checkbox & slider layer
toggleHazard.addEventListener('change', (e) => toggleLayer('hazard-layer', e.target.checked));
toggleElevation.addEventListener('change', (e) => toggleLayer('elevation-layer', e.target.checked));

// Peta dasar
document.querySelectorAll('.seg-basemap').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.seg-basemap').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    setBasemap(btn.dataset.basemap);
  });
});

// Zoom & Reset
document.getElementById('btn-zoom-in').addEventListener('click', () => map.zoomIn());
document.getElementById('btn-zoom-out').addEventListener('click', () => map.zoomOut());
document.getElementById('btn-reset-view').addEventListener('click', resetMapView);

// Modal Cara Baca
document.getElementById('btn-cara-baca').addEventListener('click', () => modalCaraBaca.classList.remove('hidden'));
document.getElementById('btn-close-modal').addEventListener('click', () => modalCaraBaca.classList.add('hidden'));
modalCaraBaca.addEventListener('click', (e) => {
  if (e.target === modalCaraBaca) modalCaraBaca.classList.add('hidden');
});

sliderHazardOpacity.addEventListener('input', (e) => {
  hazardOpacityValue.textContent = `${e.target.value}%`;
  setLayerOpacity('hazard-layer', Number(e.target.value));
});

sliderElevationOpacity.addEventListener('input', (e) => {
  elevationOpacityValue.textContent = `${e.target.value}%`;
  setLayerOpacity('elevation-layer', Number(e.target.value));
});

// ============================================================================
// 10. INISIALISASI SISTEM
// ============================================================================
renderLegends();

let isMapLoaded = false;
let isRastersLoaded = false;

function tryAddRasterLayers() {
  if (!isMapLoaded || !isRastersLoaded) return;
  if (!map.getSource('elevation-overlay')) addElevationLayer();
  if (!map.getSource('hazard-overlay')) addHazardLayer();
}

map.on('load', () => {
  isMapLoaded = true;
  resetMapView();
  tryAddRasterLayers();
});

(async function initRasters() {
  try {
    await Promise.all([loadElevation(), loadLandslideHazard()]);
    isRastersLoaded = true;
    tryAddRasterLayers();

    const stats = computeStats();
    renderAnalysisAndPriority(stats);
    statusBanner.classList.add('hidden');
  } catch (err) {
    statusBanner.textContent = `Gagal memuat data raster: ${err.message}`;
    statusBanner.classList.add('error');
  }
})();
