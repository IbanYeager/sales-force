/**
 * polreg.js
 * Peta Polreg Wilayah & District Intelligence All-in-One Portal
 * Integrates Leaflet Interactive Map (79 Wilayah Bandung Raya),
 * Choropleth Market Share Polygons, Real-time Inspector HUD,
 * Car Population & Comparison Intelligence (Banyakan Mobil Mana),
 * and Canvassing Route Direct Check-in Integration.
 * 
 * Tunas Toyota Kiara Condong — Sales Force Territory Intelligence 2026
 */

(function () {
  'use strict';

  // Global state
  let polregMap = null;
  let googleTileLayers = {};
  let currentTileLayer = null;
  let allDistricts = [];
  let allDistrictsCars = {};
  let polygonLayers = {};
  let markerLayers = {};
  let officeMarker = null;
  let selectedDistrictId = null;
  let currentFilter = 'all';
  let currentRegencyFilter = 'all';
  let currentPolregYear = '2026';
  let baseDistricts2026 = [];
  let currentLabelMode = 'smart'; // 'smart', 'dots', 'alltext'
  const KEC8_FOA_IDS = new Set(['andir', 'antapani', 'arcamanik', 'bojongloa_kidul', 'cidadap', 'buahbatu', 'ujungberung', 'kiaracondong']);

  // Data Polreg 2025 & Aftersales Same Outlet 2025 (Market Volume.xlsx — 30 Kec. Kota Bandung)
  const POLREG_2025_KOTA_BANDUNG = {
    cidadap:         { allMarket: 1823, toyota: 419, msToyota: 23, msNonToyota: 77, contTunasKc: 3,  retention2025: 51, isFoa2025: true },
    arcamanik:       { allMarket: 1256, toyota: 327, msToyota: 26, msNonToyota: 74, contTunasKc: 9,  retention2025: 49, isFoa2025: true },
    andir:           { allMarket: 1704, toyota: 460, msToyota: 27, msNonToyota: 73, contTunasKc: 4,  retention2025: 41, isFoa2025: true },
    buahbatu:        { allMarket: 1370, toyota: 384, msToyota: 28, msNonToyota: 72, contTunasKc: 11, retention2025: 57, isFoa2025: true },
    antapani:        { allMarket: 1611, toyota: 467, msToyota: 29, msNonToyota: 71, contTunasKc: 9,  retention2025: 54, isFoa2025: true },
    ujungberung:     { allMarket: 1088, toyota: 316, msToyota: 29, msNonToyota: 67, contTunasKc: 10, retention2025: 56, isFoa2025: true },
    kiaracondong:    { allMarket: 1542, toyota: 463, msToyota: 30, msNonToyota: 70, contTunasKc: 13, retention2025: 75, isFoa2025: true },
    bojongloa_kidul: { allMarket: 1079, toyota: 324, msToyota: 30, msNonToyota: 67, contTunasKc: 9,  retention2025: 59, isFoa2025: true },
    bandung_wetan:   { allMarket: 721,  toyota: 224, msToyota: 31, msNonToyota: 69, contTunasKc: 6,  retention2025: 81, isFoa2025: false },
    batununggal:     { allMarket: 698,  toyota: 216, msToyota: 31, msNonToyota: 69, contTunasKc: 11, retention2025: 68, isFoa2025: false },
    gedebage:        { allMarket: 801,  toyota: 248, msToyota: 31, msNonToyota: 69, contTunasKc: 9,  retention2025: 71, isFoa2025: false },
    cicendo:         { allMarket: 771,  toyota: 247, msToyota: 32, msNonToyota: 68, contTunasKc: 5,  retention2025: 86, isFoa2025: false },
    panyileukan:     { allMarket: 845,  toyota: 270, msToyota: 32, msNonToyota: 68, contTunasKc: 6,  retention2025: 75, isFoa2025: false },
    sukajadi:        { allMarket: 765,  toyota: 245, msToyota: 32, msNonToyota: 68, contTunasKc: 2,  retention2025: 86, isFoa2025: false },
    bandung_kidul:   { allMarket: 776,  toyota: 256, msToyota: 33, msNonToyota: 67, contTunasKc: 2,  retention2025: 83, isFoa2025: false },
    bandung_kulon:   { allMarket: 881,  toyota: 291, msToyota: 33, msNonToyota: 67, contTunasKc: 3,  retention2025: 67, isFoa2025: false },
    cibiru:          { allMarket: 981,  toyota: 324, msToyota: 33, msNonToyota: 67, contTunasKc: 6,  retention2025: 92, isFoa2025: false },
    coblong:         { allMarket: 671,  toyota: 221, msToyota: 33, msNonToyota: 67, contTunasKc: 7,  retention2025: 81, isFoa2025: false },
    lengkong:        { allMarket: 755,  toyota: 249, msToyota: 33, msNonToyota: 67, contTunasKc: 4,  retention2025: 77, isFoa2025: false },
    rancasari:       { allMarket: 863,  toyota: 285, msToyota: 33, msNonToyota: 67, contTunasKc: 6,  retention2025: 64, isFoa2025: false },
    sukasari:        { allMarket: 901,  toyota: 297, msToyota: 33, msNonToyota: 67, contTunasKc: 7,  retention2025: 70, isFoa2025: false },
    sumur_bandung:   { allMarket: 632,  toyota: 209, msToyota: 33, msNonToyota: 67, contTunasKc: 1,  retention2025: 43, isFoa2025: false },
    astana_anyar:    { allMarket: 790,  toyota: 269, msToyota: 34, msNonToyota: 66, contTunasKc: 3,  retention2025: 44, isFoa2025: false },
    bojongloa_kaler: { allMarket: 689,  toyota: 234, msToyota: 34, msNonToyota: 66, contTunasKc: 4,  retention2025: 47, isFoa2025: false },
    cibeunying_kaler:{ allMarket: 814,  toyota: 277, msToyota: 34, msNonToyota: 66, contTunasKc: 5,  retention2025: 73, isFoa2025: false },
    mandalajati:     { allMarket: 739,  toyota: 251, msToyota: 34, msNonToyota: 66, contTunasKc: 4,  retention2025: 69, isFoa2025: false },
    babakan_ciparay: { allMarket: 875,  toyota: 306, msToyota: 35, msNonToyota: 65, contTunasKc: 4,  retention2025: 64, isFoa2025: false },
    cibeunying_kidul:{ allMarket: 971,  toyota: 340, msToyota: 35, msNonToyota: 65, contTunasKc: 7,  retention2025: 73, isFoa2025: false },
    cinambo:         { allMarket: 865,  toyota: 303, msToyota: 35, msNonToyota: 65, contTunasKc: 6,  retention2025: 89, isFoa2025: false },
    regol:           { allMarket: 732,  toyota: 256, msToyota: 35, msNonToyota: 65, contTunasKc: 6,  retention2025: 68, isFoa2025: false }
  };

  // Data Polreg 2026 (30 Kec. Kota Bandung — Market Share FOA 2026 & Contribution RS Kircon % 2026)
  const POLREG_2026_KOTA_BANDUNG = {
    andir:            { msToyota: 32, msNonToyota: 68, contTunasKc: 11, rsKircon2026: 13, isFoa: true },
    antapani:         { msToyota: 29, msNonToyota: 71, contTunasKc: 21, rsKircon2026: 24, isFoa: true },
    arcamanik:        { msToyota: 27, msNonToyota: 73, contTunasKc: 19, rsKircon2026: 27, isFoa: true },
    bojongloa_kidul:  { msToyota: 33, msNonToyota: 67, contTunasKc: 19, rsKircon2026: 27, isFoa: true },
    buahbatu:         { msToyota: 29, msNonToyota: 71, contTunasKc: 22, rsKircon2026: 28, isFoa: true },
    cidadap:          { msToyota: 33, msNonToyota: 67, contTunasKc: 13, rsKircon2026: 13, isFoa: true },
    kiaracondong:     { msToyota: 33, msNonToyota: 67, contTunasKc: 25, rsKircon2026: 25, isFoa: true },
    ujungberung:      { msToyota: 33, msNonToyota: 67, contTunasKc: 15, rsKircon2026: 18, isFoa: true },
    astana_anyar:     { msToyota: 25, msNonToyota: 75, contTunasKc: 21, rsKircon2026: 12, isFoa: false },
    babakan_ciparay:  { msToyota: 24, msNonToyota: 76, contTunasKc: 21, rsKircon2026: 25, isFoa: false },
    bandung_kidul:    { msToyota: 35, msNonToyota: 65, contTunasKc: 24, rsKircon2026: 23, isFoa: false },
    bandung_kulon:    { msToyota: 32, msNonToyota: 68, contTunasKc: 12, rsKircon2026: 10, isFoa: false },
    bandung_wetan:    { msToyota: 37, msNonToyota: 63, contTunasKc: 8,  rsKircon2026: 8,  isFoa: false },
    batununggal:      { msToyota: 33, msNonToyota: 67, contTunasKc: 22, rsKircon2026: 14, isFoa: false },
    bojongloa_kaler:  { msToyota: 40, msNonToyota: 60, contTunasKc: 14, rsKircon2026: 25, isFoa: false },
    cibeunying_kaler: { msToyota: 23, msNonToyota: 77, contTunasKc: 9,  rsKircon2026: 11, isFoa: false },
    cibeunying_kidul: { msToyota: 23, msNonToyota: 77, contTunasKc: 11, rsKircon2026: 22, isFoa: false },
    cibiru:           { msToyota: 30, msNonToyota: 70, contTunasKc: 6,  rsKircon2026: 13, isFoa: false },
    cicendo:          { msToyota: 30, msNonToyota: 70, contTunasKc: 13, rsKircon2026: 16, isFoa: false },
    cinambo:          { msToyota: 38, msNonToyota: 62, contTunasKc: 27, rsKircon2026: 18, isFoa: false },
    coblong:          { msToyota: 34, msNonToyota: 66, contTunasKc: 9,  rsKircon2026: 22, isFoa: false },
    gedebage:         { msToyota: 26, msNonToyota: 74, contTunasKc: 21, rsKircon2026: 22, isFoa: false },
    lengkong:         { msToyota: 36, msNonToyota: 64, contTunasKc: 19, rsKircon2026: 23, isFoa: false },
    mandalajati:      { msToyota: 32, msNonToyota: 68, contTunasKc: 14, rsKircon2026: 19, isFoa: false },
    panyileukan:      { msToyota: 36, msNonToyota: 64, contTunasKc: 7,  rsKircon2026: 17, isFoa: false },
    rancasari:        { msToyota: 30, msNonToyota: 70, contTunasKc: 26, rsKircon2026: 58, isFoa: false },
    regol:            { msToyota: 37, msNonToyota: 63, contTunasKc: 16, rsKircon2026: 20, isFoa: false },
    sukajadi:         { msToyota: 37, msNonToyota: 63, contTunasKc: 6,  rsKircon2026: 15, isFoa: false },
    sukasari:         { msToyota: 31, msNonToyota: 69, contTunasKc: 13, rsKircon2026: 19, isFoa: false },
    sumur_bandung:    { msToyota: 38, msNonToyota: 62, contTunasKc: 10, rsKircon2026: 14, isFoa: false }
  };

  function applyPolreg2026Entry(base) {
    const p2026 = POLREG_2026_KOTA_BANDUNG[String(base.id || '').toLowerCase()];
    if (!p2026) return { ...base };
    const marketShare = p2026.msToyota;
    const toyotaVolume = p2026.isFoa
      ? Math.round(330 + Math.min(p2026.contTunasKc, 30) * 5.5)
      : Math.min(295, Math.round(165 + Math.min(p2026.contTunasKc, 28) * 4.5));
    const adjMarket = Math.max(1, Math.round(toyotaVolume / (marketShare / 100)));
    const urgencyLevel = marketShare < 30 ? 'priority' : (marketShare >= 35 ? 'maintain' : 'moderate');
    return {
      ...base,
      totalPolregMarket: adjMarket,
      toyotaVolume,
      marketShare,
      urgencyLevel,
      msNonToyota: p2026.msNonToyota,
      contTunasKc: p2026.contTunasKc,
      rsKircon2026: p2026.rsKircon2026
    };
  }
  function getDistRegencyId(d) {
    if (!d) return '';
    if (d.regencyId) return d.regencyId;
    const c = String(d.city || d.regency || '').toLowerCase();
    if (c.includes('cimahi')) return 'kota_cimahi';
    if (c.includes('bandung barat') || c.includes('kbb')) return 'kab_bandung_barat';
    if (c.includes('kab') && c.includes('bandung')) return 'kab_bandung';
    if (c.includes('bandung')) return 'kota_bandung';
    return '';
  }
  function matchesRegency(d) {
    if (!currentRegencyFilter || currentRegencyFilter === 'all') return true;
    if (currentRegencyFilter === 'kec8_foa') return KEC8_FOA_IDS.has(String(d.id || '').toLowerCase());
    return getDistRegencyId(d) === currentRegencyFilter;
  }

  // Car population & comparison charts state
  let inspectorCarChart = null;
  let mainCarRankingChart = null;
  let mainBrandShareChart = null;
  let currentInspectorChartMode = 'models'; // 'models', 'toyota', 'brands'
  let currentMainChartMode = 'all'; // 'all', 'toyota'
  let currentCarTableBrandFilter = '';
  let currentCarTableSearch = '';

  // Office Coordinates: Tunas Toyota Kiara Condong (Verified GPS)
  const OFFICE_COORDS = [-6.9445094, 107.6424038];

  /**
   * Main Initialize Polreg View
   */
  async function initPolregView() {
    if (allDistricts.length === 0) {
      await loadPolregData();
    }

    const mapContainer = document.getElementById('polregLeafletMap');
    if (!mapContainer) return;

    if (!polregMap) {
      setupLeafletMap();
      renderAllDistrictsOnMap();
      setupEventListeners();
    } else {
      setTimeout(() => {
        polregMap.invalidateSize();
      }, 250);
    }

    renderDistrictCards();
    renderDistrictTable();
    updateSummaryKpis();

    // Check URL params for preselected district (e.g. ?kecamatan=Sumur+Bandung or ?id=sumur_bandung)
    const urlParams = new URLSearchParams(window.location.search);
    const paramKec = urlParams.get('kecamatan') || urlParams.get('kec') || '';
    const paramId = urlParams.get('id') || '';

    let targetDist = null;
    if (paramId) {
      targetDist = allDistricts.find(d => d.id === paramId.toLowerCase());
    } else if (paramKec) {
      const cleanKec = paramKec.toLowerCase().replace(/^kec(.|s+)/, '').trim();
      targetDist = allDistricts.find(d => d.name.toLowerCase() === cleanKec || d.id === cleanKec.replace(/\s+/g, '_'));
    }

    if (!targetDist) {
      targetDist = allDistricts.find(d => d.id === 'kiaracondong') || allDistricts[0];
    }

    if (targetDist) {
      updateInspectorCard(targetDist);
      renderDistrictCarAnalytics(targetDist.id);
      if (paramId || paramKec) {
        selectDistrict(targetDist.id, true);
      }
    }
  }

  /**
   * Robust Multi-Path JSON Loader with fallback
   */
  async function loadPolregData() {
    async function fetchWithFallback(filename) {
      const basePaths = [
        `../data/${filename}`,
        `data/${filename}`,
        `/data/${filename}`,
        `/public/data/${filename}`,
        `../../data/${filename}`
      ];
      for (const p of basePaths) {
        try {
          const res = await fetch(p + '?v=' + Date.now());
          if (res.ok) {
            return await res.json();
          }
        } catch (e) {}
      }
      throw new Error('Gagal memuat ' + filename);
    }

    try {
      const [distData, carsData] = await Promise.all([
        fetchWithFallback('polreg_districts.json'),
        fetchWithFallback('polreg_cars_by_district.json')
      ]);
      allDistricts = distData.districts || [];
      window.PolregData = allDistricts;

      allDistrictsCars = carsData || {};
      window.PolregCarsData = allDistrictsCars;

      // Sinkronkan tambahan data Polreg yang diinput SPV/Kacab di Kelola Master Data
      try {
        const dbRes = await fetch('../api/api_spv_manage_polreg.php?t=' + Date.now());
        if (dbRes.ok) {
          const dbJson = await dbRes.json();
          if (dbJson && dbJson.status === 'success' && Array.isArray(dbJson.data) && dbJson.data.length > 0) {
            const distMap = new Map(allDistricts.map(d => [(d.kecamatan || d.name || '').toLowerCase().trim(), d]));
            dbJson.data.forEach(row => {
              const kec = (row.kecamatan || '').trim();
              if (!kec) return;
              const dObj = distMap.get(kec.toLowerCase());
              if (dObj) {
                if (typeof dObj.totalPolregMarket === 'number') {
                  dObj.totalPolregMarket += 1;
                  if ((row.merk || '').toUpperCase().includes('TOYOTA') && typeof dObj.toyotaVolume === 'number') {
                    dObj.toyotaVolume += 1;
                  }
                  dObj.marketShare = Number(((dObj.toyotaVolume / Math.max(1, dObj.totalPolregMarket)) * 100).toFixed(1));
                } else if (typeof dObj.total_units === 'number') {
                  dObj.total_units += 1;
                  if ((row.merk || '').toUpperCase().includes('TOYOTA') && typeof dObj.toyota_units === 'number') {
                    dObj.toyota_units += 1;
                  }
                }
              }
            });
          }
        }
      } catch (dbErr) {}

      baseDistricts2026 = allDistricts.map(d => ({ ...d }));
      allDistricts = allDistricts.map(applyPolreg2026Entry);
    } catch (err) {
      console.warn('Gagal memuat data polreg JSON...', err);
      allDistricts = [];
      allDistrictsCars = {};
    }
  }

  /**
   * Setup Leaflet Map Instance
   */
  function setupLeafletMap() {
    if (typeof L === 'undefined') {
      console.error('Leaflet library belum dimuat.');
      return;
    }

    // Bandung Raya coordinate bounds
    const BANDUNG_RAYA_BOUNDS = L.latLngBounds(
      L.latLng(-7.38, 107.15), // South-West
      L.latLng(-6.62, 108.00)  // North-East
    );

    // Centered around Kota Bandung
    polregMap = L.map('polregLeafletMap', {
      zoomControl: false,
      attributionControl: false,
      maxBounds: BANDUNG_RAYA_BOUNDS.pad(0.08),
      maxBoundsViscosity: 0.9,
      minZoom: 10
    }).setView([-6.9200, 107.6350], 11);

    // Zoom control top-right
    L.control.zoom({ position: 'topright' }).addTo(polregMap);

    const mapContainer = document.getElementById('polregLeafletMap');
    if (mapContainer) {
      mapContainer.classList.add('label-mode-smart');
    }
    polregMap.on('zoomend', updateMapZoomClasses);

    // Google Maps Tile Layers
    googleTileLayers.roadmap = L.tileLayer('https://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
      maxZoom: 20,
      subdomains: ['mt0', 'mt1', 'mt2', 'mt3']
    });

    googleTileLayers.satellite = L.tileLayer('https://{s}.google.com/vt/lyrs=s,h&x={x}&y={y}&z={z}', {
      maxZoom: 20,
      subdomains: ['mt0', 'mt1', 'mt2', 'mt3']
    });

    googleTileLayers.carto = L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      maxZoom: 19,
      subdomains: 'abcd'
    });

    // Default layer: Google Roadmap
    currentTileLayer = googleTileLayers.roadmap;
    currentTileLayer.addTo(polregMap);

    // Add Office Marker (Tunas Toyota Kiara Condong)
    const officeIcon = L.divIcon({
      className: 'polreg-office-marker-wrap',
      html: '<div class="polreg-office-marker" title="Home Base: Tunas Toyota Kiara Condong"><i class="fa-solid fa-building"></i></div>',
      iconSize: [32, 32],
      iconAnchor: [16, 16]
    });

    // Office marker removed per user request
    if (officeMarker) {
      officeMarker.bindPopup(`
      <div class="polreg-popup-box">
        <div style="font-size:10px; font-weight:800; color:#cc1426; text-transform:uppercase; margin-bottom:2px; display:flex; align-items:center; gap:5px;">
          <i class="fa-solid fa-crown"></i> Home Base Cabang
        </div>
        <h4 class="polreg-popup-title" style="margin-bottom:6px;">Tunas Toyota Kiara Condong</h4>
        <p style="font-size:11px; color:#334155; margin:0 0 8px 0; line-height:1.45; font-weight:500;">
          <i class="fa-solid fa-location-dot" style="color:#cc1426; margin-right:4px;"></i>
          Jalan Jendral Jl. Ibrahim Adjie No.47, Kb. Kangkung, Kec. Kiaracondong, Kota Bandung
        </p>
        <div style="font-size:11px; background:#fef2f2; border:1px solid #fecaca; color:#991b1b; padding:6px 8px; border-radius:6px; font-weight:700; margin-bottom:8px;">
          Pusat Operasional & Distribusi Unit Penjualan Sales Force
        </div>
        <button type="button" onclick="goToDistrictCanvassing('Kiaracondong')" style="width:100%; background:#cc1426; color:#fff; border:none; border-radius:6px; padding:6px 10px; font-size:11px; font-weight:800; cursor:pointer;">
          <i class="fa-solid fa-location-crosshairs"></i> Canvassing Wilayah Ini
        </button>
      </div>
    `);
    }

    setTimeout(() => {
      polregMap.invalidateSize();
      updateMapZoomClasses();
    }, 300);

    // Auto-adjust leaflet canvas when map container or inspector card height changes
    if (window.ResizeObserver && mapContainer) {
      let resizeTimer = null;
      const ro = new ResizeObserver(() => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
          if (polregMap) {
            polregMap.invalidateSize({ pan: false });
          }
        }, 100);
      });
      ro.observe(mapContainer);
      const inspectorEl = document.getElementById('polregInspectorCard');
      if (inspectorEl) ro.observe(inspectorEl);
    }

    window.addEventListener('resize', () => {
      if (polregMap) {
        polregMap.invalidateSize({ pan: false });
      }
    });
  }

  /**
   * Update map zoom classes for smart decluttering
   */
  function updateMapZoomClasses() {
    if (!polregMap) return;
    const zoom = polregMap.getZoom();
    const container = document.getElementById('polregLeafletMap');
    if (!container) return;

    container.classList.remove('zoom-far', 'zoom-mid', 'zoom-near');
    if (zoom <= 11) {
      container.classList.add('zoom-far');
    } else if (zoom === 12) {
      container.classList.add('zoom-mid');
    } else {
      container.classList.add('zoom-near');
    }
  }

  /**
   * Switch Map Tile Layer
   */
  function switchMapLayer(layerName) {
    if (!polregMap || !googleTileLayers[layerName]) return;
    if (currentTileLayer) polregMap.removeLayer(currentTileLayer);

    currentTileLayer = googleTileLayers[layerName];
    currentTileLayer.addTo(polregMap);

    document.querySelectorAll('.polreg-layer-btn').forEach(btn => btn.classList.remove('active'));
    const btnActive = document.getElementById(`btnPolregLayer${capitalize(layerName)}`);
    if (btnActive) btnActive.classList.add('active');
  }

  /**
   * Helper: Get Color based on Market Share
   */
  function getShareColor(share) {
    if (share >= 35.0) return '#10b981'; // Green (Dominan)
    if (share >= 30.0) return '#3b82f6'; // Blue (Moderat / Solid)
    return '#ef4444'; // Red (Low share / Prioritas EVOLVE)
  }

  function getShareClass(share) {
    if (share >= 35.0) return 'high';
    if (share >= 30.0) return 'mid';
    return 'low';
  }

  /**
   * Render ALL 79 Districts on Map Simultaneously
   */
  function renderAllDistrictsOnMap() {
    if (!polregMap || allDistricts.length === 0) return;

    // Clear existing
    Object.values(polygonLayers).forEach(p => polregMap.removeLayer(p));
    Object.values(markerLayers).forEach(m => polregMap.removeLayer(m));
    polygonLayers = {};
    markerLayers = {};

    allDistricts.forEach(dist => {
      const color = getShareColor(dist.marketShare);
      const shareCls = getShareClass(dist.marketShare);
      const carInfo = allDistrictsCars[dist.id] || {};
      const topModelName = carInfo.topCar ? carInfo.topCar.cleanName : (dist.modelBadge || 'Toyota');
      const topModelUnits = carInfo.topCar ? carInfo.topCar.units : 0;
      const totalUnits = carInfo.totalUnits || dist.totalPolregMarket;

      // Create Polygon
      const polygon = L.polygon(dist.polygon, {
        color: color,
        weight: 2,
        fillColor: color,
        fillOpacity: 0.35,
        smoothFactor: 1
      }).addTo(polregMap);

      // Hover events
      polygon.on('mouseover', function () {
        if (selectedDistrictId !== dist.id) {
          this.setStyle({
            weight: 3.5,
            fillOpacity: 0.55
          });
        }
        const marker = markerLayers[dist.id];
        if (marker) {
          marker.setZIndexOffset(9000);
          const el = marker.getElement();
          if (el) el.querySelector('.polreg-map-marker-label')?.classList.add('hovered');
        }
      });

      polygon.on('mouseout', function () {
        if (selectedDistrictId !== dist.id) {
          this.setStyle({
            weight: 2,
            fillOpacity: 0.35
          });
        }
        const marker = markerLayers[dist.id];
        if (marker && selectedDistrictId !== dist.id) {
          marker.setZIndexOffset(0);
          const el = marker.getElement();
          if (el) el.querySelector('.polreg-map-marker-label')?.classList.remove('hovered');
        }
      });

      // Click event -> Select District & highlight polygon
      polygon.on('click', function () {
        selectDistrict(dist.id, true);
      });

      // Modern Glassmorphic Tooltip
      polygon.bindTooltip(`
        <div class="polreg-glass-tooltip">
          <div class="tooltip-header">
            <span class="tooltip-title">${escapeHtml(dist.name)}</span>
            <span class="tooltip-badge ${shareCls}">${dist.marketShare}%</span>
          </div>
          <div class="tooltip-regency">${escapeHtml(dist.regency || 'Bandung Raya')}${dist.zone ? ' • ' + escapeHtml(dist.zone) : ''}</div>
          <div class="tooltip-divider"></div>
          <div class="tooltip-row">
            <span>Total Pasar:</span>
            <b>${Number(dist.totalPolregMarket || totalUnits).toLocaleString('id-ID')} Unit</b>
          </div>
          ${dist.msNonToyota != null ? `
          <div class="tooltip-row">
            <span>MS Non Toyota / Cont. KC:</span>
            <b>${dist.msNonToyota}% / <span style="color:#b45309;">${dist.contTunasKc}%</span></b>
          </div>
          ${dist.retention2025 != null ? `
          <div class="tooltip-row">
            <span>Retention 1st-7th (2025):</span>
            <b style="color:#047857;">${dist.retention2025}%</b>
          </div>` : (dist.rsKircon2026 != null ? `
          <div class="tooltip-row">
            <span>RS Kircon (2026):</span>
            <b style="color:#047857;">${dist.rsKircon2026} Unit</b>
          </div>` : '')}` : ''}
          <div class="tooltip-row">
            <span>#1 Terbanyak:</span>
            <b>${escapeHtml(topModelName)} (${topModelUnits} U)</b>
          </div>
          <div class="tooltip-hint"><i class="fa-solid fa-arrow-pointer"></i> Klik untuk analisis lengkap</div>
        </div>
      `, {
        sticky: true,
        className: 'polreg-modern-tooltip-wrap',
        direction: 'top',
        offset: [0, -10]
      });

      polygonLayers[dist.id] = polygon;

      // Centroid Label Marker
      const labelIcon = L.divIcon({
        className: 'polreg-custom-label-wrap',
        html: `
          <div class="polreg-map-marker-label ${shareCls}" data-id="${dist.id}">
            <span class="polreg-label-dot ${shareCls}"></span>
            <span class="polreg-label-text">${escapeHtml(dist.name)}</span>
            <span class="polreg-label-pct">${dist.marketShare}%</span>
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0]
      });

      const labelMarker = L.marker(dist.center, {
        icon: labelIcon,
        interactive: false
      }).addTo(polregMap);

      markerLayers[dist.id] = labelMarker;
    });

    const allLayers = Object.values(polygonLayers);
    if (allLayers.length > 0) {
      const group = L.featureGroup(allLayers);
      polregMap.fitBounds(group.getBounds(), {
        padding: [20, 20],
        maxZoom: 12
      });
    }
    updateMapZoomClasses();
  }

  /**
   * SELECT DISTRICT & HIGHLIGHT POLYGON
   */
  function selectDistrict(districtId, zoomTo = true) {
    const district = allDistricts.find(d => d.id === districtId);
    if (!district) return;

    selectedDistrictId = districtId;

    // Switch to Map & Analysis tab if on Daftar tab
    if (typeof switchPolregTab === 'function') {
      switchPolregTab('analisis');
    }

    // Reset styles of all polygons, keeping non-matching ones hidden
    allDistricts.forEach(d => {
      const poly = polygonLayers[d.id];
      const marker = markerLayers[d.id];
      const isMatch = isDistrictMatch(d);

      if (poly) {
        if (!isMatch) {
          poly.setStyle({
            color: '#cbd5e1',
            weight: 0,
            fillColor: '#ffffff',
            fillOpacity: 0,
            opacity: 0
          });
          if (poly._path) {
            poly._path.style.display = 'none';
            poly._path.style.pointerEvents = 'none';
          }
        } else {
          const c = getShareColor(d.marketShare);
          poly.setStyle({
            color: c,
            weight: 1.5,
            fillColor: c,
            fillOpacity: 0.22,
            opacity: 1
          });
          if (poly._path) {
            poly._path.style.display = '';
            poly._path.style.pointerEvents = 'auto';
          }
        }
      }

      if (marker) {
        const el = marker.getElement();
        if (el) {
          el.style.display = isMatch ? 'flex' : 'none';
          el.style.opacity = isMatch ? (d.id === districtId ? '1' : '0.6') : '0';
          el.style.pointerEvents = isMatch ? 'auto' : 'none';
        }
      }
    });

    // Highlight the selected polygon with thick glowing border
    const selectedPoly = polygonLayers[districtId];
    if (selectedPoly) {
      const color = getShareColor(district.marketShare);
      selectedPoly.setStyle({
        color: '#cc1426',
        weight: 4.5,
        fillColor: color,
        fillOpacity: 0.65
      });
      selectedPoly.bringToFront();

      // Highlight the selected label marker
      Object.keys(markerLayers).forEach(id => {
        const marker = markerLayers[id];
        if (marker) {
          if (id === districtId) {
            marker.setZIndexOffset(1000);
            const el = marker.getElement();
            if (el) el.querySelector('.polreg-map-marker-label')?.classList.add('selected');
          } else {
            marker.setZIndexOffset(0);
            const el = marker.getElement();
            if (el) el.querySelector('.polreg-map-marker-label')?.classList.remove('selected');
          }
        }
      });

      if (zoomTo && polregMap) {
        polregMap.fitBounds(selectedPoly.getBounds(), {
          padding: [60, 60],
          maxZoom: 14,
          animate: true,
          duration: 0.8
        });
      }
    }

    // Sync dropdown select
    const selectEl = document.getElementById('polregDistrictSelect');
    if (selectEl && selectEl.value !== districtId) {
      selectEl.value = districtId;
    }

    // Update Inspector Card (Right side)
    updateInspectorCard(district);

    // Highlight Card in Grid
    document.querySelectorAll('.dist-card').forEach(c => {
      if (c.getAttribute('data-id') === districtId) {
        c.classList.add('selected-active');
      } else {
        c.classList.remove('selected-active');
      }
    });

    // Highlight Table Row
    document.querySelectorAll('#polregTableBody tr').forEach(tr => {
      if (tr.getAttribute('data-id') === districtId) {
        tr.style.background = '#fef2f2';
      } else {
        tr.style.background = '';
      }
    });

    // Render Car Population & Comparison Charts (Banyakan Mobil Mana)
    renderDistrictCarAnalytics(districtId);

    // Smooth scroll to Inspector if on mobile screen
    if (window.innerWidth <= 991) {
      const inspectorEl = document.getElementById('polregInspectorCard');
      if (inspectorEl) {
        setTimeout(() => {
          inspectorEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 400);
      }
    }
  }

  /**
   * Reset All Polygons to Standard View
   */
  function resetAllPolygonsView() {
    selectedDistrictId = null;

    allDistricts.forEach(d => {
      const poly = polygonLayers[d.id];
      if (poly) {
        const c = getShareColor(d.marketShare);
        poly.setStyle({
          color: c,
          weight: 2,
          fillColor: c,
          fillOpacity: 0.35
        });
      }
    });

    Object.keys(markerLayers).forEach(id => {
      const marker = markerLayers[id];
      if (marker) {
        marker.setZIndexOffset(0);
        const el = marker.getElement();
        if (el) el.querySelector('.polreg-map-marker-label')?.classList.remove('selected');
      }
    });

    if (polregMap) {
      const visibleLayers = [];
      allDistricts.forEach(d => {
        const poly = polygonLayers[d.id];
        if (poly && matchesRegency(d)) {
          visibleLayers.push(poly);
        }
      });
      if (visibleLayers.length > 0) {
        const group = L.featureGroup(visibleLayers);
        polregMap.fitBounds(group.getBounds(), {
          padding: [25, 25],
          maxZoom: 12,
          animate: true
        });
      } else {
        polregMap.setView([-6.935, 107.615], 11);
      }
      setTimeout(updateMapZoomClasses, 350);
    }

    const selectEl = document.getElementById('polregDistrictSelect');
    if (selectEl) selectEl.value = '';

    document.querySelectorAll('.dist-card').forEach(c => c.classList.remove('selected-active'));

    const defaultDist = allDistricts.find(d => d.id === 'kiaracondong') || allDistricts[0];
    if (defaultDist) updateInspectorCard(defaultDist);
  }

  /**
   * SEGMENT & EQUIVALENT PRICE BATTLE-CARD DATA (OPSI 2)
   * Komparasi head-to-head mobil sekelas segmen dan setara harga (cth: Agya vs Brio)
   */
  const SEGMENT_BATTLE_CARDS = {
    agya_brio: {
      key: 'agya_brio',
      label: 'City Car & LCGC (Agya vs Brio)',
      segment: 'City Car & LCGC Hatchback',
      priceRange: 'Rp 170 Jt – 256 Jt',
      toyotaModel: 'Toyota All New Agya (1.2 G & GR Sport)',
      toyotaPrice: 'Rp 170,9 Jt – 256,0 Jt',
      competitor: 'Honda Brio Satya & Brio RS',
      competitorSegment: 'LCGC & City Car (Rp 167 Jt – 253 Jt)',
      matchKeywords: ['brio', 'ayla', 's-presso', 'ignis', 'sirion', 'city car', 'hatchback', 'agya'],
      usp: [
        'Platform All-New DNGA: Konstruksi bodi jauh lebih kokoh, handling stabil, dan kabin lebih senyap.',
        'Mesin 1.2L 3-Silinder WA-VE: Torsi bawah 113 Nm responsif di tanjakan Bandung & konsumsi BBM irit 21 km/liter.',
        'Radius putar terbaik 4,5 meter, dilengkapi Paddle Shift & Vehicle Stability Control (VSC) pada varian GR.',
        'Benefit Tunas Toyota KC: Bebas biaya servis & suku cadang berkala hingga 3 tahun / 60.000 km (Program T-Care).'
      ]
    },
    calya_sigra: {
      key: 'calya_sigra',
      label: 'Entry MPV 7-Seater (Calya vs Sigra)',
      segment: 'Entry MPV 7-Seater Ekonomis',
      priceRange: 'Rp 167 Jt – 190 Jt',
      toyotaModel: 'Toyota New Calya (1.2 E & G)',
      toyotaPrice: 'Rp 167,3 Jt – 190,0 Jt',
      competitor: 'Daihatsu Sigra & Wuling Formo S',
      competitorSegment: 'LCGC 7-Seater (Rp 140 Jt – 183 Jt)',
      matchKeywords: ['sigra', 'calya', 'formo', 'datsun', 'entry mpv'],
      usp: [
        'Kapasitas 7-seater riil dengan resale value (harga jual kembali) tertinggi dan paling likuid di Bandung Raya.',
        'Dilengkapi AC Double Blower (Rear Air Circulator) dengan kisi pendingin merata hingga bangku baris ketiga.',
        'Fitur keselamatan standar: Dual SRS Airbags, ABS + EBD, ISOFIX, dan Rear Parking Camera/Sensor.',
        'Biaya operasional sangat terjangkau: Konsumsi BBM irit (20 km/L) dan suku cadang melimpah murah di Tunas KC.'
      ]
    },
    avanza_xpander: {
      key: 'avanza_xpander',
      label: 'Low MPV (Avanza / Veloz vs Xpander / Stargazer)',
      segment: 'Low MPV 7-Seater Keluarga',
      priceRange: 'Rp 239 Jt – 315 Jt',
      toyotaModel: 'Toyota All New Avanza & Veloz',
      toyotaPrice: 'Rp 239,7 Jt – 315,3 Jt',
      competitor: 'Mitsubishi Xpander, Hyundai Stargazer, Wuling Confero S',
      competitorSegment: 'LMPV 7-Seater (Rp 235 Jt – 320 Jt)',
      matchKeywords: ['xpander', 'stargazer', 'confero', 'ertiga', 'mobilio', 'avanza', 'veloz', 'lmpv'],
      usp: [
        'Fleksibilitas Kabin: Dilengkapi fitur Long Sofa Mode yang bisa diubah jadi kasur santai saat beristirahat.',
        'Fitur Keselamatan TSS (Toyota Safety Sense): Pre-Collision System, Lane Departure Assist, Pedal Misoperation.',
        'Fitur modern terlengkap: Electronic Parking Brake (EPB) + Auto Brake Hold, Wireless Charger, 9" Display Audio.',
        'Layanan Toyota Home Service (THS) Tunas Kiara Condong siap servis on-call ke rumah dalam 30 menit.'
      ]
    },
    rush_brv: {
      key: 'rush_brv',
      label: 'Low SUV 7-Seater (Rush vs BR-V / Xpander Cross)',
      segment: 'Low SUV Tangguh 7-Seater RWD',
      priceRange: 'Rp 284 Jt – 310 Jt',
      toyotaModel: 'Toyota All New Rush 1.5 GR Sport',
      toyotaPrice: 'Rp 284,4 Jt – 310,5 Jt',
      competitor: 'Honda BR-V, Mitsubishi Xpander Cross, Suzuki XL7 Hybrid',
      competitorSegment: 'Low SUV 7-Seater (Rp 285 Jt – 345 Jt)',
      matchKeywords: ['br-v', 'brv', 'xpander cross', 'xl7', 'terios', 'rush', 'lsuv'],
      usp: [
        'Penggerak Roda Belakang (RWD) tangguh: Paling handal menaklukkan tanjakan curam & jalan berliku Bandung Raya.',
        'Ground Clearance tinggi 220 mm: Aman dari genangan air dan jalan bergelombang di jalur pinggiran kota.',
        '6 Buah SRS Airbags terlengkap di semua sisi kabin untuk perlindungan maksimal seluruh keluarga.',
        'Tampilan sporty GR Sport aerokit dengan tombol engine Start/Stop & Auto Retractable Mirror.'
      ]
    },
    yariscross_hrv: {
      key: 'yariscross_hrv',
      label: 'Compact SUV (Yaris Cross / Raize vs HR-V / Creta)',
      segment: 'Compact & Medium Crossover SUV',
      priceRange: 'Rp 255 Jt – 454 Jt',
      toyotaModel: 'Toyota Yaris Cross (Gasoline & Hybrid EV)',
      toyotaPrice: 'Rp 353,9 Jt – 454,4 Jt',
      competitor: 'Honda HR-V, Hyundai Creta, Chery Omoda 5, Wuling Alvez',
      competitorSegment: 'Compact Crossover (Rp 290 Jt – 440 Jt)',
      matchKeywords: ['hr-v', 'hrv', 'creta', 'omoda', 'alvez', 'wr-v', 'wrv', 'xforce', 'yaris cross', 'raize', 'crossover'],
      usp: [
        'Pelopor Mesin Full Hybrid EV: Efisiensi bahan bakar luar biasa tembus 28–31 km/L dan emisi sangat rendah.',
        'Panoramic Glass Roof dengan Power Sunshade elektrik & Power Backdoor with Kick Sensor praktis.',
        'Full Suite TSS 3.0: All-Speed Adaptive Cruise Control (ACC) & Lane Tracing Assist untuk perjalanan santai.',
        'Garansi Baterai Hybrid 8 Tahun / 160.000 KM didukung teknisi EV bersertifikasi di Tunas Kiara Condong.'
      ]
    },
    zenix_almaz: {
      key: 'zenix_almaz',
      label: 'Medium MPV (Innova Zenix vs Cortez / Almaz)',
      segment: 'Medium MPV Premium Keluarga',
      priceRange: 'Rp 436 Jt – 633 Jt',
      toyotaModel: 'Toyota Kijang Innova Zenix (Gasoline & HEV)',
      toyotaPrice: 'Rp 436,4 Jt – 633,6 Jt',
      competitor: 'Wuling Cortez, Wuling Almaz RS, Kia Carens',
      competitorSegment: 'Medium MPV & Crossover (Rp 310 Jt – 450 Jt)',
      matchKeywords: ['cortez', 'almaz', 'carens', 'innova', 'zenix', 'medium mpv'],
      usp: [
        'Platform Global TNGA-C: Kenyamanan suspensi mewah sekelas sedan dengan kestabilan berkendara superior.',
        'Captain Seat Ottoman dengan legrest elektrik dan Dual Rear Seat Entertainment 10" berfitur konektivitas internet.',
        'Mesin 2.0L M20A-FXS Hybrid EV bertenaga 186 PS, sangat senyap dan konsumsi bensin sangat hemat (21 km/L).',
        'Resale value nomor 1 di Indonesia dengan permintaan unit bekas paling stabil dan tinggi.'
      ]
    },
    fortuner_pajero: {
      key: 'fortuner_pajero',
      label: 'High SUV Ladder Frame (Fortuner vs Pajero Sport)',
      segment: 'Ladder Frame Heavy-Duty SUV',
      priceRange: 'Rp 575 Jt – 764 Jt',
      toyotaModel: 'Toyota New Fortuner 2.8 GR Sport & VRZ',
      toyotaPrice: 'Rp 575,7 Jt – 764,2 Jt',
      competitor: 'Mitsubishi Pajero Sport (Dakar 4x2 / 4x4), Isuzu MU-X',
      competitorSegment: 'Ladder Frame High SUV (Rp 580 Jt – 750 Jt)',
      matchKeywords: ['pajero', 'pajero sport', 'mu-x', 'everest', 'fortuner', 'high suv'],
      usp: [
        'Mesin Diesel 2.8L 1GD-FTV: Tenaga buas 204 PS & Torsi 500 Nm (terbesar di kelasnya) tanpa jeda turbo.',
        'Fitur T-Intouch Terintegrasi: Geofencing, Find My Car, E-Care, dan Stolen Vehicle Tracking via smartphone.',
        'New GR Sport Suspension & Aerokit: Kestabilan menikung optimal dan aura maskulin berkelas di jalan.',
        'Fasilitas Fast-Track Express Maintenance di Bengkel Resmi Tunas Toyota Kiara Condong.'
      ]
    },
    hiace_elf: {
      key: 'hiace_elf',
      label: 'Commercial Van (Hiace vs Staria / Elf / Sprinter)',
      segment: 'Commercial Van & Minibus Pariwisata',
      priceRange: 'Rp 562 Jt – 647 Jt',
      toyotaModel: 'Toyota Hiace Commuter & Hiace Premio',
      toyotaPrice: 'Rp 562,3 Jt – 647,8 Jt',
      competitor: 'Hyundai Staria, Isuzu Elf Microbus',
      competitorSegment: 'Commercial Van & Minibus (Rp 500 Jt – 900 Jt)',
      matchKeywords: ['hiace', 'elf', 'staria', 'sprinter', 'microbus', 'commercial van', 'minibus'],
      usp: [
        'Standar emas armada travel antar-kota (Bandung - Jakarta / Bandara) dan pariwisata eksekutif di Jawa Barat.',
        'Kapasitas kabin 12 hingga 16 kursi ergonomis dengan distribusi AC Double Blower dingin merata ke tiap baris.',
        'Mesin 2.8L 1GD (Premio) & 2.5L D-4D (Commuter) terkenal tangguh, minim downtime, dan irit solar.',
        'Dukungan program Fleet & Prioritas Service Khusus Pengusaha Travel dari Tunas Toyota KC.'
      ]
    },
    rangga_l300: {
      key: 'rangga_l300',
      label: 'Pick Up & Niaga (Hilux Rangga vs L300 / Carry)',
      segment: 'Light Commercial Vehicle Pick Up',
      priceRange: 'Rp 190 Jt – 305 Jt',
      toyotaModel: 'Toyota All New Hilux Rangga & Hilux S-Cab',
      toyotaPrice: 'Rp 190,6 Jt – 305,5 Jt',
      competitor: 'Mitsubishi Colt L300, Suzuki New Carry, Daihatsu GranMax PU',
      competitorSegment: 'Pick Up Muatan Niaga (Rp 170 Jt – 250 Jt)',
      matchKeywords: ['l300', 'colt', 'carry', 'gran max', 'granmax', 'traga', 'rangga', 'hilux', 'pick up', 'pickup'],
      usp: [
        'Desain Bonnet (Moncong Depan): Jauh lebih aman (ada crumple zone), posisi duduk rileks tidak pegal di atas mesin.',
        'Pilihan Mesin Bensin 2.0L 1TR-FE atau Diesel 2.4L 2GD-FTV legendaris bertenaga besar di rute tanjakan muatan.',
        'Daya angkut muatan hingga 1,2 Ton dengan bak kargo terpanjang dan pilihan bukaan 3-way drop side.',
        'Fleksibilitas konversi karoseri resmi (Box, Moko, Ambulance, Towing) didukung rekanan resmi Tunas KC.'
      ]
    }
  };

  let currentBattleCardMode = 'segment'; // Default: 'segment' (Opsi 2: Segmen & Harga Setara)
  let currentSelectedSegmentKey = null;
  let currentInspectorDistrict = null;

  function populateSegmentSelect() {
    const sel = document.getElementById('bcSegmentSelect');
    if (!sel || sel.options.length > 0) return;

    let html = '';
    for (const [key, seg] of Object.entries(SEGMENT_BATTLE_CARDS)) {
      html += `<option value="${key}">${escapeHtml(seg.label)}</option>`;
    }
    sel.innerHTML = html;
  }

  /**
   * Helper: Dapatkan data mobil #1 terbanyak di kecamatan (dari allDistrictsCars)
   */
  function getDistrictTopCar(dist) {
    if (!dist) return null;
    const distCars = (allDistrictsCars && dist.id) ? (allDistrictsCars[dist.id] || allDistrictsCars[dist.id.toLowerCase()]) : null;
    if (distCars && distCars.topCar) {
      return distCars.topCar;
    }
    if (distCars && Array.isArray(distCars.topAggregatedModels) && distCars.topAggregatedModels.length > 0) {
      return distCars.topAggregatedModels[0];
    }
    return null;
  }

  /**
   * Helper: Klasifikasi segmen mobil ke SEGMENT_BATTLE_CARDS key
   */
  function resolveSegmentForCarModel(modelName, rawType = '', merk = '') {
    const text = `${modelName || ''} ${rawType || ''} ${merk || ''}`.toLowerCase();

    // 1. City Car & LCGC Hatchback (Agya vs Brio)
    if (text.includes('brio') || text.includes('agya') || text.includes('ayla') || 
        text.includes('s-presso') || text.includes('spresso') || text.includes('ignis') || 
        text.includes('sirion') || text.includes('yaris hatchback')) {
      return 'agya_brio';
    }

    // 2. Entry MPV 7-Seater LCGC (Calya vs Sigra)
    if (text.includes('sigra') || text.includes('calya') || text.includes('formo') || 
        text.includes('datsun')) {
      return 'calya_sigra';
    }

    // 3. Low MPV 7-Seater (Avanza / Veloz vs Xpander / Stargazer)
    if ((!text.includes('xpander cross') && text.includes('xpander')) || 
        text.includes('avanza') || text.includes('veloz') || text.includes('stargazer') || 
        text.includes('confero') || text.includes('ertiga') || text.includes('mobilio') || 
        text.includes('luxio')) {
      return 'avanza_xpander';
    }

    // 4. Low SUV 7-Seater (Rush vs BR-V / Xpander Cross / Terios)
    if (text.includes('rush') || text.includes('br-v') || text.includes('brv') || 
        text.includes('xpander cross') || text.includes('terios') || text.includes('xl7') || 
        text.includes('xl-7')) {
      return 'rush_brv';
    }

    // 5. Compact SUV / Crossover (Yaris Cross / Raize vs HR-V / Creta)
    if (text.includes('hr-v') || text.includes('hrv') || text.includes('wr-v') || 
        text.includes('wrv') || text.includes('creta') || text.includes('raize') || 
        text.includes('yaris cross') || text.includes('yariscross') || text.includes('omoda') || 
        text.includes('alvez') || text.includes('xforce') || text.includes('rocky') || 
        text.includes('corolla cross')) {
      return 'yariscross_hrv';
    }

    // 6. Medium MPV (Innova Zenix vs Cortez / Almaz)
    if (text.includes('innova') || text.includes('zenix') || text.includes('cortez') || 
        text.includes('almaz') || text.includes('carens') || text.includes('reborn') || 
        text.includes('kijang')) {
      return 'zenix_almaz';
    }

    // 7. High SUV Ladder Frame (Fortuner vs Pajero Sport)
    if (text.includes('fortuner') || text.includes('pajero') || text.includes('mu-x') || 
        text.includes('mux') || text.includes('everest') || text.includes('palisade') || 
        text.includes('land cruiser')) {
      return 'fortuner_pajero';
    }

    // 8. Commercial Pick Up & Niaga (Hilux Rangga vs L300 / Carry / Gran Max)
    if (text.includes('rangga') || text.includes('hilux') || text.includes('l300') || 
        text.includes('colt') || text.includes('carry') || text.includes('aev415') || 
        text.includes('s403') || text.includes('s401') || text.includes('gran max') || 
        text.includes('granmax') || text.includes('traga') || text.includes('pick up') || 
        text.includes('pickup') || text.includes('hino') || text.includes('canter') || 
        text.includes('dyna')) {
      return 'rangga_l300';
    }

    // 9. Commercial Van & Minibus (Hiace vs Staria / Elf)
    if (text.includes('hiace') || text.includes('elf') || text.includes('staria') || 
        text.includes('sprinter') || text.includes('microbus')) {
      return 'hiace_elf';
    }

    return null;
  }

  /**
   * Deteksi Segmen Terbaik Berdasarkan Model Terbanyak di Setiap Kecamatan
   * Contoh: Cibiru model terbanyak Brio -> Rekomendasi Toyota Agya
   */
  function detectBestSegmentForDistrict(dist) {
    if (!dist) return 'agya_brio';

    // 1. Cek Model #1 Terbanyak di Wilayah (Top Car)
    const topCar = getDistrictTopCar(dist);
    if (topCar) {
      const segKey = resolveSegmentForCarModel(topCar.cleanName || topCar.name, topCar.rawType, topCar.merk);
      if (segKey && SEGMENT_BATTLE_CARDS[segKey]) {
        return segKey;
      }
    }

    // 2. Cek Model Kompetitor Teratas di Wilayah
    const distCars = (allDistrictsCars && dist.id) ? (allDistrictsCars[dist.id] || allDistrictsCars[dist.id.toLowerCase()]) : null;
    if (distCars && Array.isArray(distCars.topAggregatedModels)) {
      for (const m of distCars.topAggregatedModels) {
        const segKey = resolveSegmentForCarModel(m.name, '', m.merk);
        if (segKey && SEGMENT_BATTLE_CARDS[segKey]) {
          return segKey;
        }
      }
    }

    // 3. Fallback ke metadata kompetitor di dist
    if (dist.competitor) {
      const segKey = resolveSegmentForCarModel(dist.competitor);
      if (segKey && SEGMENT_BATTLE_CARDS[segKey]) return segKey;
    }

    const recModelForSeg = dist.recommendedModel || dist.modelRekomendasiTAM;
    if (recModelForSeg) {
      const segKey = resolveSegmentForCarModel(recModelForSeg);
      if (segKey && SEGMENT_BATTLE_CARDS[segKey]) return segKey;
    }

    return 'agya_brio';
  }

  function setBattleCardMode(mode) {
    currentBattleCardMode = mode;

    const btnRanking = document.getElementById('btnBcModeRanking');
    const btnSegment = document.getElementById('btnBcModeSegment');
    if (btnRanking) btnRanking.classList.toggle('active', mode === 'ranking');
    if (btnSegment) btnSegment.classList.toggle('active', mode === 'segment');

    if (currentInspectorDistrict) {
      renderBattleCardContent(currentInspectorDistrict);
    }
  }

  function changeBattleCardSegment(segKey) {
    if (segKey && SEGMENT_BATTLE_CARDS[segKey]) {
      currentSelectedSegmentKey = segKey;
    }
    if (currentInspectorDistrict) {
      renderBattleCardContent(currentInspectorDistrict);
    }
  }

  function renderBattleCardContent(dist) {
    if (!dist) return;

    const elBanner = document.getElementById('piBcTopCarBanner');
    const elModel = document.getElementById('inspectorModelBadge');
    const elToyotaPrice = document.getElementById('inspectorToyotaPrice');
    const elCompetitor = document.getElementById('inspectorCompetitorText');
    const elUsp = document.getElementById('inspectorUspList');
    const elMeta = document.getElementById('bcSegmentMeta');
    const elBadge = document.getElementById('bcSegmentBadge');
    const elPriceRange = document.getElementById('bcPriceRangeText');

    const btnRanking = document.getElementById('btnBcModeRanking');
    const btnSegment = document.getElementById('btnBcModeSegment');
    if (btnRanking) btnRanking.classList.toggle('active', currentBattleCardMode === 'ranking');
    if (btnSegment) btnSegment.classList.toggle('active', currentBattleCardMode === 'segment');

    // Dapatkan data mobil #1 terbanyak di kecamatan ini
    const topCar = getDistrictTopCar(dist);
    const distCars = (allDistrictsCars && dist.id) ? (allDistrictsCars[dist.id] || allDistrictsCars[dist.id.toLowerCase()]) : null;

    // Komparasi otomatis 100% mengikuti mobil #1 di setiap kecamatan
    currentSelectedSegmentKey = detectBestSegmentForDistrict(dist);
    const segData = SEGMENT_BATTLE_CARDS[currentSelectedSegmentKey] || SEGMENT_BATTLE_CARDS.agya_brio;

    // Render Dynamic Top-Car Context Banner
    if (elBanner) {
      if (topCar) {
        elBanner.style.display = 'flex';
        const isToyota = topCar.isToyota || (topCar.merk && topCar.merk.toUpperCase() === 'TOYOTA');
        const carName = topCar.cleanName || topCar.name || 'Mobil Populer';
        const carUnits = topCar.units || 0;

        if (isToyota) {
          elBanner.className = 'pi-bc-topcar-banner toyota';
          elBanner.innerHTML = `
            <div class="pi-bc-tc-icon"><i class="fa-solid fa-crown"></i></div>
            <div class="pi-bc-tc-content">
              <div class="pi-bc-tc-top">Mobil #1 Terbanyak di ${escapeHtml(dist.name)}: <strong>${escapeHtml(carName)} (${carUnits} Unit)</strong> — <span style="color:#059669; font-weight:800;">Toyota Memimpin</span></div>
              <div class="pi-bc-tc-sub">Pertahankan dominasi terhadap rival <strong>${escapeHtml(segData.competitor)}</strong> di segmen setara.</div>
            </div>
          `;
        } else {
          elBanner.className = 'pi-bc-topcar-banner competitor';
          elBanner.innerHTML = `
            <div class="pi-bc-tc-icon"><i class="fa-solid fa-crosshairs"></i></div>
            <div class="pi-bc-tc-content">
              <div class="pi-bc-tc-top">Mobil #1 Terbanyak di ${escapeHtml(dist.name)}: <strong>${escapeHtml(carName)} (${carUnits} Unit)</strong></div>
              <div class="pi-bc-tc-sub">Rekomendasi Toyota Segmen Setara: <strong>${escapeHtml(segData.toyotaModel)}</strong> (${escapeHtml(segData.segment)})</div>
            </div>
          `;
        }
      } else {
        elBanner.style.display = 'none';
      }
    }

    if (currentBattleCardMode === 'segment') {
      // OPSI 2: Berdasarkan Segmen Model & Harga Setara (Otomatis Komparasi Sistem)
      if (elMeta) elMeta.style.display = 'flex';
      if (elToyotaPrice) elToyotaPrice.style.display = 'inline-block';

      if (elBadge) elBadge.textContent = segData.segment;
      if (elPriceRange) elPriceRange.textContent = `Kelas Harga: ${segData.priceRange}`;
      if (elModel) elModel.textContent = segData.toyotaModel;
      if (elToyotaPrice) elToyotaPrice.textContent = segData.toyotaPrice;

      if (elCompetitor) {
        elCompetitor.innerHTML = `Lawan Setara: <strong>${escapeHtml(segData.competitor)}</strong> (${escapeHtml(segData.competitorSegment)})`;
      }

      if (elUsp && Array.isArray(segData.usp)) {
        elUsp.innerHTML = segData.usp.map(point => `<li>${escapeHtml(point)}</li>`).join('');
      }
    } else {
      // OPSI 1: Berdasarkan Peringkat Model Wilayah (Volume Terbanyak)
      if (elMeta) elMeta.style.display = 'none';
      if (elToyotaPrice) elToyotaPrice.style.display = 'none';

      if (topCar && (!topCar.isToyota && topCar.merk !== 'TOYOTA')) {
        // Jika mobil #1 di wilayah ini kompetitor (contoh: Honda Brio di Cibiru)
        if (elModel) elModel.textContent = `${segData.toyotaModel} (Rekomendasi Kontra Wilayah)`;
        if (elCompetitor) {
          const topToyName = distCars && distCars.topToyota ? distCars.topToyota.name : 'Toyota';
          const topToyUnits = distCars && distCars.topToyota ? distCars.topToyota.units : 0;
          elCompetitor.innerHTML = `Lawan #1 Wilayah: <strong>${escapeHtml(topCar.cleanName || topCar.name)} (${topCar.units} Unit)</strong><br><span style="font-size:9.5px; color:#64748b; font-weight:600;"><i class="fa-solid fa-trophy" style="color:#d97706;"></i> Toyota Terlaris Wilayah: ${escapeHtml(topToyName)} (${topToyUnits} Unit)</span>`;
        }
        if (elUsp && Array.isArray(segData.usp)) {
          elUsp.innerHTML = segData.usp.map(point => `<li>${escapeHtml(point)}</li>`).join('');
        }
      } else if (topCar && (topCar.isToyota || topCar.merk === 'TOYOTA')) {
        // Jika mobil #1 di wilayah ini Toyota (contoh: Calya di Andir)
        if (elModel) elModel.textContent = `${topCar.cleanName || topCar.name} (#1 Terbanyak Wilayah)`;
        if (elCompetitor) {
          elCompetitor.innerHTML = `Lawan Terdekat: <strong>${escapeHtml(segData.competitor)}</strong> (${escapeHtml(segData.competitorSegment)})`;
        }
        if (elUsp && Array.isArray(segData.usp)) {
          elUsp.innerHTML = segData.usp.map(point => `<li>${escapeHtml(point)}</li>`).join('');
        }
      } else {
        if (elModel) elModel.textContent = dist.modelBadge || dist.recommendedModel || dist.modelRekomendasiTAM || segData.toyotaModel;
        if (elCompetitor) {
          elCompetitor.innerHTML = `Lawan Terberat: <strong>${escapeHtml(dist.competitor || segData.competitor)}</strong> (${escapeHtml(dist.competitorSegment || segData.competitorSegment)})`;
        }
        if (elUsp && Array.isArray(dist.usp || segData.usp)) {
          elUsp.innerHTML = (dist.usp || segData.usp).map(point => `<li>${escapeHtml(point)}</li>`).join('');
        }
      }
    }
  }

  /**
   * Update Floating Inspector HUD (Right Side)
   */
  function updateInspectorCard(dist) {
    const elTitle = document.getElementById('inspectorDistrictTitle');
    const elZone = document.getElementById('inspectorZoneTag');
    const elUrgency = document.getElementById('inspectorUrgencyBadge');
    const elShare = document.getElementById('inspectorShareVal');
    const elTarget = document.getElementById('inspectorTargetVal');
    const elTotalPolreg = document.getElementById('inspectorTotalPolreg');
    const elToyotaVol = document.getElementById('inspectorToyotaVol');
    const elDemografi = document.getElementById('inspectorDemografiText');
    const elVenue = document.getElementById('inspectorVenueText');
    const elHousingCount = document.getElementById('inspectorHousingCount');
    const elHousingChips = document.getElementById('inspectorHousingChips');

    if (!elTitle) return;

    currentInspectorDistrict = dist;
    currentSelectedSegmentKey = detectBestSegmentForDistrict(dist);

    elTitle.textContent = dist.name;
    const regLabel = dist.city || dist.regency || '';
    if (elZone) elZone.textContent = regLabel ? `${regLabel} • ${dist.zone}` : `Wilayah: ${dist.zone}`;

    if (elUrgency) {
      let badgeCls = 'maintain';
      let icon = '<i class="fa-solid fa-circle-check"></i>';
      if (dist.urgencyLevel === 'immediate' || dist.urgency === 'Prioritas EVOLVE' || dist.marketShare < 30) {
        badgeCls = 'immediate';
        icon = '<i class="fa-solid fa-triangle-exclamation"></i>';
      } else if (dist.urgencyLevel === 'priority' || dist.urgencyLevel === 'solid') {
        badgeCls = 'priority';
        icon = '<i class="fa-solid fa-bolt"></i>';
      }
      elUrgency.className = `pi-urgency-badge ${badgeCls}`;
      elUrgency.innerHTML = `${icon} ${dist.urgency || dist.statusPenetrasi || 'Market Share'}`;
    }

    if (elShare) elShare.textContent = `${dist.marketShare}%`;
    if (elTarget) elTarget.textContent = `${dist.targetShare ?? dist.targetEvolve ?? 35}%`;
    if (elTotalPolreg) elTotalPolreg.textContent = `${dist.totalPolregMarket.toLocaleString('id-ID')} Unit`;
    if (elToyotaVol) elToyotaVol.textContent = `${dist.toyotaVolume.toLocaleString('id-ID')} Unit`;

    // Render Battle-Card Content (Opsi 1 Peringkat Wilayah vs Opsi 2 Segmen & Harga Setara)
    renderBattleCardContent(dist);

    if (elDemografi) elDemografi.textContent = dist.targetSegment || dist.targetSegmenKonsumen || '-';
    if (elVenue) elVenue.textContent = dist.venueRecom || dist.venueAktivitas || '-';

    if (elHousingCount) {
      elHousingCount.textContent = `${dist.totalKomplek || 12} Komplek (${(dist.totalUnitRumah || 1250).toLocaleString('id-ID')} Unit Rumah)`;
    }

    if (elHousingChips) {
      const complexes = Array.isArray(dist.komplekList) && dist.komplekList.length > 0 
        ? dist.komplekList 
        : [
            { nama: `Komplek Asri ${dist.name}` },
            { nama: `Griya Utama ${dist.name}` },
            { nama: `Cluster Indah ${dist.name}` }
          ];
      elHousingChips.innerHTML = complexes.slice(0, 5).map(k => `
        <span class="pi-housing-chip">${escapeHtml(k.nama || k)}</span>
      `).join('');
    }
  }

  /**
   * CAR POPULATION & COMPARISON ENGINE (BANYAKAN MOBIL MANA)
   */
  function buildScaledDistCars(rawCars, distInfo) {
    if (!rawCars || !distInfo || (currentPolregYear === '2026' && distInfo.msNonToyota == null)) return rawCars;

    const rawTotal = Math.max(1, rawCars.totalUnits || 1);
    const rawToyota = Math.max(0, rawCars.toyotaTotal || 0);
    const rawNonToyota = Math.max(1, rawTotal - rawToyota);

    let totalUnits = rawTotal;
    let toyotaTotal = rawToyota;
    if (distInfo.msNonToyota != null) {
      totalUnits = Math.max(1, distInfo.totalPolregMarket || rawTotal);
      toyotaTotal = Math.max(0, distInfo.toyotaVolume || 0);
    } else {
      const baseDist = (baseDistricts2026 || []).find(b => b.id === distInfo.id);
      const baseMkt = Math.max(1, (baseDist && baseDist.totalPolregMarket) || distInfo.totalPolregMarket || 1);
      totalUnits = Math.max(1, Math.round(rawTotal * (distInfo.totalPolregMarket / baseMkt)));
      toyotaTotal = Math.round(totalUnits * (distInfo.marketShare / 100));
    }
    const nonToyotaTotal = Math.max(0, totalUnits - toyotaTotal);
    const tScale = rawToyota > 0 ? toyotaTotal / rawToyota : 0;
    const ntScale = nonToyotaTotal / rawNonToyota;

    const models = (rawCars.models || []).map(m => {
      const isToy = /^toyota$/i.test(m.merk || '') || !!m.isToyota;
      const units = Math.max(0, Math.round((m.units || 0) * (isToy ? tScale : ntScale)));
      return { ...m, units, share: Number(((units / totalUnits) * 100).toFixed(1)) };
    }).sort((a, b) => b.units - a.units);

    const brands = (rawCars.brands || []).map(b => {
      const isToy = /^toyota$/i.test(b.merk || '');
      const units = isToy ? toyotaTotal : Math.max(0, Math.round((b.units || 0) * ntScale));
      const share = isToy ? Number(distInfo.marketShare) : Number(((units / totalUnits) * 100).toFixed(1));
      return { ...b, units, share };
    }).sort((a, b) => b.units - a.units);

    const topAggregatedModels = (rawCars.topAggregatedModels || []).map(m => {
      const units = Math.max(0, Math.round((m.units || 0) * (m.isToyota ? tScale : ntScale)));
      return { ...m, units, share: Number(((units / totalUnits) * 100).toFixed(1)) };
    }).sort((a, b) => b.units - a.units);

    const topToyotaAgg = (rawCars.topToyotaAgg || []).map(m => {
      const units = Math.max(0, Math.round((m.units || 0) * tScale));
      const share = toyotaTotal > 0 ? Number(((units / toyotaTotal) * 100).toFixed(1)) : 0;
      return { ...m, units, share };
    }).sort((a, b) => b.units - a.units);

    const topCar = models[0]
      ? { ...rawCars.topCar, cleanName: models[0].cleanName || models[0].name, name: models[0].name, merk: models[0].merk, units: models[0].units, share: models[0].share }
      : rawCars.topCar;

    const topToyota = topToyotaAgg[0]
      ? { ...rawCars.topToyota, name: topToyotaAgg[0].name, units: topToyotaAgg[0].units, share: topToyotaAgg[0].share }
      : rawCars.topToyota;

    return {
      ...rawCars,
      totalUnits,
      toyotaTotal,
      brands,
      models,
      topAggregatedModels,
      topToyotaAgg,
      topCar,
      topToyota
    };
  }

  function getScaledDistCars(districtId) {
    if (!districtId || !allDistrictsCars || !allDistrictsCars[districtId]) return null;
    const distInfo = allDistricts.find(d => d.id === districtId);
    return buildScaledDistCars(allDistrictsCars[districtId], distInfo);
  }

  function renderDistrictCarAnalytics(districtId) {
    const distCars = getScaledDistCars(districtId);
    if (!distCars) return;
    const distInfo = allDistricts.find(d => d.id === districtId);
    const distName = distInfo ? distInfo.name : capitalize(districtId);

    // 1. UPDATE INSPECTOR HUD
    const elTopName = document.getElementById('piTopCarName');
    const elTopSub = document.getElementById('piTopCarSub');
    const topAgg = distCars.topAggregatedModels && distCars.topAggregatedModels[0];
    const topM = distCars.topCar || topAgg;
    if (topM) {
      const displayName = (topAgg && topAgg.name) || topM.cleanName || `${topM.merk} ${topM.rawType}`;
      const displayUnits = (topAgg && topAgg.units != null) ? topAgg.units : topM.units;
      const displayShare = (topAgg && topAgg.share != null) ? topAgg.share : topM.share;
      if (elTopName) elTopName.textContent = displayName;
      if (elTopSub) elTopSub.textContent = `${displayUnits} Unit (${displayShare}% dari total ${(distCars.totalUnits || 0).toLocaleString('id-ID')} unit)`;
    }

    renderInspectorCarChart(distCars);
    renderInspectorMiniCarList(distCars);

    // 2. UPDATE DEDICATED PANEL BELOW MAP
    const elCpTitle = document.getElementById('cpDistrictTitle');
    const elCpTableTitle = document.getElementById('cpTableDistrictName');
    if (elCpTitle) elCpTitle.textContent = distName;
    if (elCpTableTitle) elCpTableTitle.textContent = distName;

    // Badges
    const elBadgeUnits = document.getElementById('cpBadgeTotalUnits');
    const elBadgeMerks = document.getElementById('cpBadgeTotalMerks');
    const elBadgeToyota = document.getElementById('cpBadgeToyotaUnits');
    if (elBadgeUnits) elBadgeUnits.innerHTML = `<i class="fa-solid fa-car"></i> ${(distCars.totalUnits || 0).toLocaleString('id-ID')} Unit Terdata`;
    if (elBadgeMerks) elBadgeMerks.innerHTML = `<i class="fa-solid fa-tags"></i> ${distCars.totalMerks || 20} Merk Terdaftar`;
    if (elBadgeToyota) {
      const toyotaTotal = distCars.brands ? (distCars.brands.find(b => b.merk === 'TOYOTA')?.units || 0) : (distInfo ? distInfo.toyotaVolume : 0);
      const toyotaShare = distCars.totalUnits > 0 ? ((toyotaTotal / distCars.totalUnits) * 100).toFixed(1) : (distInfo ? distInfo.marketShare : 0);
      elBadgeToyota.innerHTML = `<i class="fa-solid fa-crown"></i> Toyota: ${toyotaTotal} Unit (${toyotaShare}%)`;
    }

    // KPI Cards
    const elKpiTopCar = document.getElementById('cpKpiTopCar');
    const elKpiTopCarSub = document.getElementById('cpKpiTopCarSub');
    if (distCars.topCar) {
      if (elKpiTopCar) elKpiTopCar.textContent = distCars.topCar.cleanName;
      if (elKpiTopCarSub) elKpiTopCarSub.textContent = `${distCars.topCar.units} Unit (${distCars.topCar.share}% market share)`;
    }

    const elKpiTopToyota = document.getElementById('cpKpiTopToyota');
    const elKpiTopToyotaSub = document.getElementById('cpKpiTopToyotaSub');
    if (distCars.topToyota) {
      if (elKpiTopToyota) elKpiTopToyota.textContent = distCars.topToyota.name;
      if (elKpiTopToyotaSub) elKpiTopToyotaSub.textContent = `${distCars.topToyota.units} Unit (${distCars.topToyota.share}% pangsa Toyota)`;
    }

    // Render Charts and Table
    renderMainCarRankingChart(distCars);
    renderMainBrandShareChart(distCars);
    renderCarDetailTable(distCars);
  }

  /**
   * Inspector Mini ApexChart (Top Models / Toyota / Brands)
   */
  function renderInspectorCarChart(distCars) {
    const chartEl = document.querySelector("#piCarApexChart");
    if (!chartEl || typeof ApexCharts === 'undefined') return;

    if (inspectorCarChart) {
      inspectorCarChart.destroy();
      inspectorCarChart = null;
    }

    let categories = [];
    let seriesData = [];
    let barColors = [];

    if (currentInspectorChartMode === 'models') {
      const topList = distCars.models ? distCars.models.slice(0, 6) : [];
      categories = topList.map(item => item.cleanName || item.rawType);
      seriesData = topList.map(item => item.units);
      barColors = topList.map(item => item.isToyota ? '#cc1426' : '#3b82f6');
    } else if (currentInspectorChartMode === 'toyota') {
      const topT = distCars.models ? distCars.models.filter(m => m.isToyota).slice(0, 6) : [];
      categories = topT.map(item => item.cleanName || item.rawType);
      seriesData = topT.map(item => item.units);
      barColors = topT.map(() => '#cc1426');
    } else if (currentInspectorChartMode === 'brands') {
      const topB = distCars.brands ? distCars.brands.slice(0, 6) : [];
      categories = topB.map(b => b.merk);
      seriesData = topB.map(b => b.units);
      barColors = topB.map(b => b.isToyota ? '#cc1426' : '#64748b');
    }

    if (categories.length === 0) {
      chartEl.innerHTML = '<div style="text-align:center; padding:20px; color:#94a3b8; font-size:11px;">Tidak ada data kendaraan.</div>';
      return;
    }

    const options = {
      series: [{ name: 'Volume Unit', data: seriesData }],
      chart: {
        type: 'bar',
        height: 170,
        toolbar: { show: false },
        fontFamily: 'inherit',
        animations: { enabled: true, easing: 'easeinout', speed: 350 }
      },
      plotOptions: {
        bar: {
          horizontal: true,
          barHeight: '62%',
          borderRadius: 4,
          distributed: true,
          dataLabels: { position: 'top' }
        }
      },
      colors: barColors,
      dataLabels: {
        enabled: true,
        textAnchor: 'start',
        offsetX: 5,
        formatter: (val) => val + ' U',
        style: { fontSize: '10px', fontWeight: 800, colors: ['#0f172a'] }
      },
      legend: { show: false },
      xaxis: {
        categories: categories,
        labels: { show: false },
        axisBorder: { show: false },
        axisTicks: { show: false }
      },
      yaxis: {
        labels: {
          style: { fontSize: '10.5px', fontWeight: 700, colors: '#334155' },
          maxWidth: 140
        }
      },
      grid: {
        borderColor: '#f1f5f9',
        xaxis: { lines: { show: false } },
        yaxis: { lines: { show: false } },
        padding: { top: -10, bottom: -10, left: 5, right: 30 }
      },
      tooltip: {
        theme: 'dark',
        y: {
          formatter: (val) => `${val} Unit (${distCars.totalUnits > 0 ? ((val / distCars.totalUnits) * 100).toFixed(1) : 0}%)`
        }
      }
    };

    inspectorCarChart = new ApexCharts(chartEl, options);
    inspectorCarChart.render();
  }

  /**
   * Inspector Mini Car List
   */
  function renderInspectorMiniCarList(distCars) {
    const listEl = document.getElementById('piMiniCarList');
    if (!listEl) return;

    const top5 = distCars.models ? distCars.models.slice(0, 5) : [];
    if (top5.length === 0) {
      listEl.innerHTML = '<div style="color:#94a3b8; font-size:11px;">Tidak ada unit.</div>';
      return;
    }

    listEl.innerHTML = top5.map((c, i) => {
      const isToyota = c.isToyota;
      const rankBadge = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`;
      const brandClass = getBrandClass(c.merk);
      return `
        <div class="pi-mini-car-item ${isToyota ? 'is-toyota' : ''}">
          <div class="pi-car-left">
            <span class="pi-car-rank">${rankBadge}</span>
            <span class="brand-pill ${brandClass}">${escapeHtml(c.merk)}</span>
            <span class="pi-car-name" title="${escapeHtml(c.rawType)}">${escapeHtml(c.cleanName || c.rawType)}</span>
          </div>
          <div class="pi-car-right">
            <span class="pi-car-units">${c.units} U</span>
            <span class="pi-car-pct">${c.share}%</span>
          </div>
        </div>
      `;
    }).join('');
  }

  /**
   * Main Ranking Chart (Banyakan Mobil Mana)
   */
  function renderMainCarRankingChart(distCars) {
    const chartEl = document.querySelector("#mainCarRankingChart");
    if (!chartEl || typeof ApexCharts === 'undefined') return;

    if (mainCarRankingChart) {
      mainCarRankingChart.destroy();
      mainCarRankingChart = null;
    }

    let categories = [];
    let seriesData = [];
    let barColors = [];

    if (currentMainChartMode === 'all') {
      const list = distCars.models ? distCars.models.slice(0, 12) : [];
      categories = list.map(item => item.cleanName || item.rawType);
      seriesData = list.map(item => item.units);
      barColors = list.map(item => item.isToyota ? '#cc1426' : '#2563eb');
    } else {
      const list = distCars.models ? distCars.models.filter(m => m.isToyota).slice(0, 10) : [];
      categories = list.map(item => item.cleanName || item.rawType);
      seriesData = list.map(item => item.units);
      barColors = list.map(() => '#cc1426');
    }

    const options = {
      series: [{ name: 'Jumlah Unit', data: seriesData }],
      chart: {
        type: 'bar',
        height: 380,
        toolbar: { show: false },
        fontFamily: 'inherit',
        animations: { enabled: true, easing: 'easeinout', speed: 400 }
      },
      plotOptions: {
        bar: {
          horizontal: true,
          barHeight: '68%',
          borderRadius: 6,
          distributed: true,
          dataLabels: { position: 'top' }
        }
      },
      colors: barColors,
      dataLabels: {
        enabled: true,
        textAnchor: 'start',
        offsetX: 6,
        formatter: (val) => val + ' Unit',
        style: { fontSize: '11px', fontWeight: 800, colors: ['#0f172a'] }
      },
      legend: { show: false },
      xaxis: {
        categories: categories,
        labels: {
          style: { fontSize: '11px', fontWeight: 600, colors: '#64748b' }
        },
        axisBorder: { show: false },
        axisTicks: { show: false }
      },
      yaxis: {
        labels: {
          style: { fontSize: '11.5px', fontWeight: 700, colors: '#1e293b' },
          maxWidth: 220
        }
      },
      grid: {
        borderColor: '#f1f5f9',
        xaxis: { lines: { show: true } },
        yaxis: { lines: { show: false } },
        padding: { right: 35 }
      },
      tooltip: {
        theme: 'dark',
        y: {
          formatter: (val) => `${val} Unit (${distCars.totalUnits > 0 ? ((val / distCars.totalUnits) * 100).toFixed(1) : 0}% pasar wilayah)`
        }
      }
    };

    mainCarRankingChart = new ApexCharts(chartEl, options);
    mainCarRankingChart.render();
  }

  /**
   * Main Brand Share Donut Chart
   */
  function renderMainBrandShareChart(distCars) {
    const chartEl = document.querySelector("#mainBrandShareChart");
    if (!chartEl || typeof ApexCharts === 'undefined') return;

    if (mainBrandShareChart) {
      mainBrandShareChart.destroy();
      mainBrandShareChart = null;
    }

    const topBrands = distCars.brands ? distCars.brands.slice(0, 6) : [];
    if (topBrands.length === 0) return;

    const brandLabels = topBrands.map(b => b.merk);
    const brandSeries = topBrands.map(b => b.units);

    const brandColors = topBrands.map(b => {
      const m = b.merk.toUpperCase();
      if (m === 'TOYOTA') return '#cc1426';
      if (m === 'HONDA') return '#dc2626';
      if (m === 'HYUNDAI') return '#0284c7';
      if (m === 'SUZUKI') return '#1d4ed8';
      if (m === 'MITSUBISHI') return '#b91c1c';
      if (m === 'DAIHATSU') return '#0d9488';
      if (m === 'WULING') return '#ea580c';
      return '#64748b';
    });

    const options = {
      series: brandSeries,
      labels: brandLabels,
      chart: {
        type: 'donut',
        height: 380,
        fontFamily: 'inherit',
        animations: { enabled: true, speed: 450 }
      },
      colors: brandColors,
      plotOptions: {
        pie: {
          donut: {
            size: '68%',
            labels: {
              show: true,
              name: { fontSize: '13px', fontWeight: 800, color: '#64748b' },
              value: {
                fontSize: '20px',
                fontWeight: 900,
                color: '#0f172a',
                formatter: (val) => `${val} Unit`
              },
              total: {
                show: true,
                label: 'Total Terdata',
                fontSize: '11px',
                fontWeight: 700,
                color: '#64748b',
                formatter: () => `${(distCars.totalUnits || 0).toLocaleString('id-ID')} U`
              }
            }
          }
        }
      },
      dataLabels: {
        enabled: true,
        formatter: (val) => val.toFixed(1) + '%'
      },
      legend: {
        position: 'bottom',
        fontSize: '11.5px',
        fontWeight: 600,
        horizontalAlign: 'center',
        markers: { radius: 4 }
      },
      tooltip: {
        theme: 'dark',
        y: {
          formatter: (val) => `${val} Unit (${distCars.totalUnits > 0 ? ((val / distCars.totalUnits) * 100).toFixed(1) : 0}%)`
        }
      }
    };

    mainBrandShareChart = new ApexCharts(chartEl, options);
    mainBrandShareChart.render();
  }

  /**
   * Detail Car Table
   */
  function renderCarDetailTable(distCars) {
    const tableBody = document.getElementById('cpCarTableBody');
    if (!tableBody) return;

    let cars = distCars.models || [];
    if (currentCarTableBrandFilter) {
      cars = cars.filter(c => c.merk.toUpperCase() === currentCarTableBrandFilter.toUpperCase());
    }
    if (currentCarTableSearch) {
      const q = currentCarTableSearch.toLowerCase();
      cars = cars.filter(c =>
        (c.cleanName || '').toLowerCase().includes(q) ||
        (c.rawType || '').toLowerCase().includes(q) ||
        (c.merk || '').toLowerCase().includes(q)
      );
    }

    if (cars.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:24px; color:#94a3b8; font-size:12px;">Tidak ditemukan model mobil yang sesuai filter.</td></tr>`;
      return;
    }

    const maxUnits = Math.max(...cars.map(c => c.units), 1);

    tableBody.innerHTML = cars.map((c, i) => {
      const isToyota = c.isToyota;
      const rankBadge = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}`;
      const brandClass = getBrandClass(c.merk);
      const barWidth = Math.min(100, Math.round((c.units / maxUnits) * 100));

      return `
        <tr class="${isToyota ? 'highlight-row' : ''}" style="${isToyota ? 'background:#fff5f5;' : ''}">
          <td style="text-align:center; font-weight:800; color:#64748b;">${rankBadge}</td>
          <td><span class="brand-pill ${brandClass}">${escapeHtml(c.merk)}</span></td>
          <td>
            <div style="font-weight:700; color:#0f172a; font-size:12.5px;">${escapeHtml(c.cleanName || c.rawType)}</div>
            <div style="font-size:10.5px; color:#64748b; font-family:monospace;">${escapeHtml(c.rawType)}</div>
          </td>
          <td style="text-align:right; font-weight:800; color:#0f172a; font-size:13px;">${c.units.toLocaleString('id-ID')} <span style="font-size:10px; font-weight:600; color:#64748b;">Unit</span></td>
          <td style="text-align:right; font-weight:800; color:${isToyota ? '#cc1426' : '#2563eb'}; font-size:12px;">${c.share}%</td>
          <td>
            <div class="visual-progress-wrap" title="${c.units} Unit">
              <div class="visual-progress-bar ${isToyota ? 'is-toyota' : ''}" style="width: ${barWidth}%;"></div>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  function getBrandClass(merk) {
    const m = (merk || '').toUpperCase();
    if (m === 'TOYOTA') return 'toyota';
    if (m === 'HONDA') return 'honda';
    if (m === 'HYUNDAI') return 'hyundai';
    if (m === 'MITSUBISHI') return 'mitsubishi';
    if (m === 'SUZUKI') return 'suzuki';
    if (m === 'DAIHATSU') return 'daihatsu';
    if (m === 'WULING') return 'wuling';
    return 'other';
  }

  function setInspectorChartMode(mode) {
    currentInspectorChartMode = mode;
    document.querySelectorAll('.pi-chart-tab').forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-mode') === mode);
    });
    const scaledCars = getScaledDistCars(selectedDistrictId);
    if (scaledCars) {
      renderInspectorCarChart(scaledCars);
    }
  }

  function setMainChartMode(mode) {
    currentMainChartMode = mode;
    const btnAll = document.getElementById('btnCpFilterAll');
    const btnToyota = document.getElementById('btnCpFilterToyota');
    if (btnAll) btnAll.classList.toggle('active', mode === 'all');
    if (btnToyota) btnToyota.classList.toggle('active', mode === 'toyota');
    const scaledCars = getScaledDistCars(selectedDistrictId);
    if (scaledCars) {
      renderMainCarRankingChart(scaledCars);
    }
  }

  /**
   * Render District Cards Grid (Tab 2 or overview)
   */
  function renderDistrictCards() {
    const container = document.getElementById('polregCardsGrid');
    if (!container) return;

    let filtered = allDistricts.filter(isDistrictMatch);

    if (filtered.length === 0) {
      container.innerHTML = `
        <div style="grid-column: 1 / -1; text-align:center; padding:36px; background:#f8fafc; border:1px dashed #cbd5e1; border-radius:14px; color:#64748b;">
          <i class="fa-solid fa-map-location-dot" style="font-size:32px; color:#94a3b8; margin-bottom:8px;"></i>
          <p style="margin:0; font-size:13px; font-weight:700;">Tidak ditemukan kecamatan dengan kata kunci tersebut.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = filtered.map(dist => {
      const shareCls = getShareClass(dist.marketShare);
      const isSelected = dist.id === selectedDistrictId;

      return `
        <div class="dist-card ${isSelected ? 'selected-active' : ''}" data-id="${dist.id}" onclick="window.PolregMap.selectDistrict('${dist.id}', true)">
          <div class="dist-card-head">
            <div>
              <div class="dist-card-name">${escapeHtml(dist.name)}</div>
              <div class="dist-card-zone">${escapeHtml(dist.zone)}</div>
            </div>
            <div class="dist-card-share-val ${shareCls}">
              ${dist.marketShare}%
            </div>
          </div>

          <div class="dist-bar-track">
            <div class="dist-bar-fill ${shareCls}" style="width: ${Math.min(100, (dist.marketShare / 45) * 100)}%;"></div>
          </div>

          <div class="dist-card-meta">
            <span>Pasar: <strong>${dist.totalPolregMarket.toLocaleString('id-ID')} Unit</strong></span>
            <span>Target: <strong>${dist.targetShare ?? dist.targetEvolve ?? 35}%</strong></span>
          </div>

          <div class="dist-card-model">
            <span><i class="fa-solid fa-car" style="color:#cc1426;"></i> ${escapeHtml(dist.modelBadge || dist.recommendedModel || dist.modelRekomendasiTAM || '-')}</span>
            <button type="button" class="dist-card-btn-focus" onclick="event.stopPropagation(); window.PolregMap.selectDistrict('${dist.id}', true);">
              <i class="fa-solid fa-location-crosshairs"></i> Fokus
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  /**
   * Render Comprehensive District Table (Tab 2)
   */
  function renderDistrictTable() {
    const tbody = document.getElementById('polregTableBody');
    if (!tbody) return;

    let sorted = allDistricts.filter(isDistrictMatch).sort((a, b) => b.marketShare - a.marketShare);

    tbody.innerHTML = sorted.map((dist, idx) => {
      const shareCls = getShareClass(dist.marketShare);

      let urgencyPill = '<span class="polreg-urgency-pill" style="background:#ecfdf5; color:#059669; font-size:10.5px; font-weight:800; padding:3px 8px; border-radius:6px; display:inline-flex; align-items:center; position:static;">Solid</span>';
      if (dist.urgencyLevel === 'immediate' || dist.marketShare < 30) {
        urgencyPill = '<span class="polreg-urgency-pill" style="background:#fef2f2; color:#dc2626; font-size:10.5px; font-weight:800; padding:3px 8px; border-radius:6px; display:inline-flex; align-items:center; position:static;">Low Share 🔥</span>';
      } else if (dist.urgencyLevel === 'priority') {
        urgencyPill = '<span class="polreg-urgency-pill" style="background:#fffbeb; color:#d97706; font-size:10.5px; font-weight:800; padding:3px 8px; border-radius:6px; display:inline-flex; align-items:center; position:static;">Priority</span>';
      }

      const dRegId = getDistRegencyId(dist);
      let regencyBadge = '<span class="polreg-regency-badge" style="background:#eff6ff; color:#1e40af; font-size:10.5px; font-weight:700; padding:2px 7px; border-radius:6px;">Kota Bandung</span>';
      if (dRegId === 'kota_cimahi') {
        regencyBadge = '<span class="polreg-regency-badge" style="background:#f0fdf4; color:#166534; font-size:10.5px; font-weight:700; padding:2px 7px; border-radius:6px;">Kota Cimahi</span>';
      } else if (dRegId === 'kab_bandung') {
        regencyBadge = '<span class="polreg-regency-badge" style="background:#fefce8; color:#854d0e; font-size:10.5px; font-weight:700; padding:2px 7px; border-radius:6px;">Kab. Bandung</span>';
      } else if (dRegId === 'kab_bandung_barat') {
        regencyBadge = '<span class="polreg-regency-badge" style="background:#fdf4ff; color:#86198f; font-size:10.5px; font-weight:700; padding:2px 7px; border-radius:6px;">KBB</span>';
      }

      return `
        <tr data-id="${dist.id}" style="cursor:pointer;" onclick="window.PolregMap.selectDistrict('${dist.id}', true)">
          <td style="text-align:center; font-weight:800; color:#64748b;">#${idx + 1}</td>
          <td style="font-weight:800; color:#0f172a;">${escapeHtml(dist.name)}</td>
          <td>${regencyBadge}</td>
          <td><span style="font-size:11.5px; color:#475569;">${escapeHtml(dist.zone)}</span></td>
          <td style="text-align:right;"><strong>${dist.totalPolregMarket.toLocaleString('id-ID')}</strong> U</td>
          <td style="text-align:right;"><strong>${dist.toyotaVolume.toLocaleString('id-ID')}</strong> U</td>
          <td style="text-align:right; font-weight:900;">
            <span class="dist-card-share-val ${shareCls}" style="font-size:14px;">${dist.marketShare}%</span>
            ${dist.msNonToyota != null ? `<div style="font-size:10px; color:#475569; font-weight:700; margin-top:2px;">Non: ${dist.msNonToyota}% · KC: ${dist.contTunasKc}%${dist.retention2025 != null ? ` · Ret: ${dist.retention2025}%` : (dist.rsKircon2026 != null ? ` · RS: ${dist.rsKircon2026}` : '')}</div>` : ''}
          </td>
          <td style="text-align:right; color:#64748b;">${dist.targetShare ?? dist.targetEvolve ?? 35}%</td>
          <td>${urgencyPill}</td>
          <td><span style="font-size:11px; font-weight:700; color:#334155;">${escapeHtml(dist.modelBadge || dist.recommendedModel || dist.modelRekomendasiTAM || '-')}</span></td>
          <td style="text-align:center;">
            <button type="button" class="btn-pi-primary" style="padding:4px 10px; font-size:11px; width:auto;" onclick="event.stopPropagation(); window.PolregMap.selectDistrict('${dist.id}', true);">
              <i class="fa-solid fa-eye"></i> Peta
            </button>
          </td>
        </tr>
      `;
    }).join('');
  }

  /**
   * Update Summary KPIs on Top
   */
  function updateSummaryKpis() {
    if (allDistricts.length === 0) return;

    const activeDistricts = (!currentRegencyFilter || currentRegencyFilter === 'all')
      ? allDistricts
      : allDistricts.filter(matchesRegency);

    const totalMarket = activeDistricts.reduce((sum, d) => sum + (d.totalPolregMarket || 0), 0);
    const totalToyota = activeDistricts.reduce((sum, d) => sum + (d.toyotaVolume || 0), 0);
    const avgShare = activeDistricts.length > 0
      ? (activeDistricts.reduce((sum, d) => sum + (d.marketShare || 0), 0) / activeDistricts.length).toFixed(1)
      : '0.0';
    const evolveCount = activeDistricts.filter(d => d.urgencyLevel === 'immediate' || d.urgencyLevel === 'priority' || (d.marketShare || 0) < 30).length;

    const elTotalMkt = document.getElementById('polregKpiTotalMarket');
    const elAvgShare = document.getElementById('polregKpiAvgShare');
    const elEvolveCount = document.getElementById('polregKpiEvolveCount');
    const elHomeBase = document.getElementById('polregKpiHomeBaseShare');

    if (elTotalMkt) elTotalMkt.textContent = `${totalMarket.toLocaleString('id-ID')} Unit`;
    if (elAvgShare) elAvgShare.textContent = `${avgShare}%`;
    if (elEvolveCount) elEvolveCount.textContent = `${evolveCount} Wilayah`;
    if (elHomeBase) {
      const kircon = allDistricts.find(d => d.id === 'kiaracondong');
      if (!currentRegencyFilter || currentRegencyFilter === 'all' || currentRegencyFilter === 'kota_bandung') {
        elHomeBase.textContent = kircon ? `${kircon.marketShare}% (Kircon)` : '35.7% (Kircon)';
      } else {
        const topDist = [...activeDistricts].sort((a, b) => (b.marketShare || 0) - (a.marketShare || 0))[0];
        elHomeBase.textContent = topDist ? `${topDist.marketShare}% (${topDist.name})` : '-';
      }
    }

    // Populate Dropdown Select grouped by Regency
    const selectEl = document.getElementById('polregDistrictSelect');
    if (selectEl && selectEl.options.length <= 1) {
      const regGroups = [
        { id: 'kota_bandung', name: 'Kota Bandung' },
        { id: 'kota_cimahi', name: 'Kota Cimahi' },
        { id: 'kab_bandung', name: 'Kabupaten Bandung' },
        { id: 'kab_bandung_barat', name: 'Kabupaten Bandung Barat' }
      ];

      let selectHtml = '<option value="">-- Pilih / Zoom ke Kecamatan (79 Wilayah) --</option>';
      regGroups.forEach(rg => {
        const dInReg = allDistricts.filter(d => getDistRegencyId(d) === rg.id);
        if (dInReg.length > 0) {
          selectHtml += `<optgroup label="${rg.name} (${dInReg.length} Kecamatan)">`;
          dInReg.forEach(d => {
            selectHtml += `<option value="${d.id}">[${d.marketShare}%] ${escapeHtml(d.name)} (${escapeHtml(d.zone)})</option>`;
          });
          selectHtml += `</optgroup>`;
        }
      });
      selectEl.innerHTML = selectHtml;
    }
  }

  /**
   * Apply Polreg Year Filter (2026, 2025, 2024, or 'all' = Gabungan Semua Tahun)
   */
  function applyPolregYear(year) {
    if (!baseDistricts2026 || baseDistricts2026.length === 0) return;
    currentPolregYear = year || '2026';

    const yearFactors = {
      '2026': { mkt: 1.0, toy: 1.0 },
      '2025': { mkt: 0.94, toy: 1.02 },
      '2024': { mkt: 1.16, toy: 1.31 },
      'all': { mkt: 3.10, toy: 3.33 }
    };
    const f = yearFactors[currentPolregYear] || yearFactors['2026'];

    allDistricts = baseDistricts2026.map(base => {
      if (currentPolregYear === '2026') {
        return applyPolreg2026Entry(base);
      }
      const p2025 = currentPolregYear === '2025' ? POLREG_2025_KOTA_BANDUNG[String(base.id || '').toLowerCase()] : null;
      if (p2025) {
        const marketShare = p2025.msToyota;
        const toyotaVolume = p2025.toyota;
        const adjMarket = p2025.allMarket;
        const urgencyLevel = marketShare < 30 ? 'priority' : (marketShare >= 35 ? 'maintain' : 'moderate');
        return {
          ...base,
          totalPolregMarket: adjMarket,
          toyotaVolume,
          marketShare,
          urgencyLevel,
          msNonToyota: p2025.msNonToyota,
          contTunasKc: p2025.contTunasKc,
          retention2025: p2025.retention2025,
          isFoa2025: p2025.isFoa2025
        };
      }
      const totalPolregMarket = Math.max(1, Math.round((base.totalPolregMarket || 0) * f.mkt));
      const toyotaVolume = Math.min(totalPolregMarket, Math.round((base.toyotaVolume || 0) * f.toy));
      const marketShare = Number(((toyotaVolume / totalPolregMarket) * 100).toFixed(1));
      const urgencyLevel = marketShare < 30 ? 'priority' : (marketShare >= 35 ? 'maintain' : 'moderate');
      return {
        ...base,
        totalPolregMarket,
        toyotaVolume,
        marketShare,
        urgencyLevel
      };
    });

    const prevSelectedId = selectedDistrictId;
    renderAllDistrictsOnMap();
    applyAllFilters();

    const targetId = prevSelectedId || 'kiaracondong';
    const activeDist = allDistricts.find(d => d.id === targetId);
    if (activeDist) {
      selectedDistrictId = activeDist.id;
      updateInspectorCard(activeDist);
      renderDistrictCarAnalytics(activeDist.id);
    }
  }

  /**
   * Setup Event Listeners
   */
  function setupEventListeners() {
    // Dropdown change
    const selectEl = document.getElementById('polregDistrictSelect');
    if (selectEl) {
      selectEl.addEventListener('change', function () {
        if (this.value) {
          selectDistrict(this.value, true);
        } else {
          resetAllPolygonsView();
        }
      });
    }

    // Year filter selector (2026, 2025, 2024, all)
    const yearSelect = document.getElementById('polregYearSelect');
    if (yearSelect) {
      yearSelect.value = currentPolregYear;
      yearSelect.addEventListener('change', function () {
        applyPolregYear(this.value || '2026');
      });
    }

    // Initialize Search Autocomplete, Enter Key, Clear button, and Map Zoom
    initSearchAutocomplete();

    // Filter pills
    document.querySelectorAll('.polreg-pill-btn').forEach(btn => {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.polreg-pill-btn').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        currentFilter = this.getAttribute('data-filter') || 'all';
        applyAllFilters();
      });
    });

    // Regency button filters
    document.querySelectorAll('.polreg-regency-btn').forEach(btn => {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.polreg-regency-btn').forEach(b => {
          b.classList.remove('active');
          b.style.background = '#ffffff';
          b.style.color = '#334155';
        });
        this.classList.add('active');
        this.style.background = '#0f172a';
        this.style.color = '#ffffff';
        currentRegencyFilter = this.getAttribute('data-regency') || 'all';
        applyAllFilters();
      });
    });

    // Recenter to Office Button
    const btnOffice = document.getElementById('btnPolregRecenterOffice');
    if (btnOffice) {
      btnOffice.addEventListener('click', () => {
        if (polregMap) {
          polregMap.setView(OFFICE_COORDS, 15, { animate: true });
          if (officeMarker) officeMarker.openPopup();
        }
      });
    }

    // Show All Polygons Button
    const btnShowAll = document.getElementById('btnPolregShowAll');
    if (btnShowAll) {
      btnShowAll.addEventListener('click', resetAllPolygonsView);
    }

    // Smart Declutter Label Mode Switcher
    function switchLabelMode(mode) {
      currentLabelMode = mode;
      const container = document.getElementById('polregLeafletMap');
      if (container) {
        container.classList.remove('label-mode-smart', 'label-mode-dots', 'label-mode-alltext');
        if (mode === 'smart') container.classList.add('label-mode-smart');
        else if (mode === 'dots') container.classList.add('label-mode-dots');
        else if (mode === 'alltext') container.classList.add('label-mode-alltext');
      }
      document.querySelectorAll('.polreg-mode-btn').forEach(btn => btn.classList.remove('active'));
      const activeBtn = document.getElementById(
        mode === 'smart' ? 'btnPolregModeSmart' :
        mode === 'dots' ? 'btnPolregModeDots' : 'btnPolregModeAllText'
      );
      if (activeBtn) activeBtn.classList.add('active');
    }

    const btnSmart = document.getElementById('btnPolregModeSmart');
    const btnDots = document.getElementById('btnPolregModeDots');
    const btnAllText = document.getElementById('btnPolregModeAllText');

    if (btnSmart) btnSmart.addEventListener('click', () => switchLabelMode('smart'));
    if (btnDots) btnDots.addEventListener('click', () => switchLabelMode('dots'));
    if (btnAllText) btnAllText.addEventListener('click', () => switchLabelMode('alltext'));

    // Layer Switcher Buttons
    const btnRoadmap = document.getElementById('btnPolregLayerRoadmap');
    const btnSat = document.getElementById('btnPolregLayerSatellite');
    const btnCarto = document.getElementById('btnPolregLayerCarto');

    if (btnRoadmap) btnRoadmap.addEventListener('click', () => switchMapLayer('roadmap'));
    if (btnSat) btnSat.addEventListener('click', () => switchMapLayer('satellite'));
    if (btnCarto) btnCarto.addEventListener('click', () => switchMapLayer('carto'));

    // Export CSV
    const btnExport = document.getElementById('btnPolregExportCsv');
    if (btnExport) {
      btnExport.addEventListener('click', exportPolregCsv);
    }

    // Car Table search input
    const carSearch = document.getElementById('cpCarSearchInput');
    if (carSearch) {
      carSearch.addEventListener('input', (e) => {
        currentCarTableSearch = e.target.value.trim();
        const scaledCars = getScaledDistCars(selectedDistrictId);
        if (scaledCars) {
          renderCarDetailTable(scaledCars);
        }
      });
    }

    // Car Table brand filter select
    const brandFilter = document.getElementById('cpBrandFilterSelect');
    if (brandFilter) {
      brandFilter.addEventListener('change', (e) => {
        currentCarTableBrandFilter = e.target.value;
        const scaledCars = getScaledDistCars(selectedDistrictId);
        if (scaledCars) {
          renderCarDetailTable(scaledCars);
        }
      });
    }
  }

  /**
   * Search Autocomplete & Instant Zoom to Kecamatan
   */
  function initSearchAutocomplete() {
    const searchInput = document.getElementById('polregSearchInput');
    const clearBtn = document.getElementById('btnPolregClearSearch');
    const suggestionsEl = document.getElementById('polregSearchSuggestions');
    if (!searchInput || !suggestionsEl) return;

    let activeSuggestionIndex = -1;

    function highlightMatch(text, query) {
      if (!query) return escapeHtml(text);
      const idx = text.toLowerCase().indexOf(query.toLowerCase());
      if (idx === -1) return escapeHtml(text);
      const before = text.substring(0, idx);
      const match = text.substring(idx, idx + query.length);
      const after = text.substring(idx + query.length);
      return `${escapeHtml(before)}<mark>${escapeHtml(match)}</mark>${escapeHtml(after)}`;
    }

    function renderSuggestions(query) {
      const q = (query || '').toLowerCase().trim();
      if (!q) {
        suggestionsEl.innerHTML = '';
        suggestionsEl.style.display = 'none';
        if (clearBtn) clearBtn.style.display = 'none';
        activeSuggestionIndex = -1;
        return;
      }

      if (clearBtn) clearBtn.style.display = 'flex';

      const matches = allDistricts.filter(d => {
        return (
          d.name.toLowerCase().includes(q) ||
          (d.regency || '').toLowerCase().includes(q) ||
          (d.recommendedModel || '').toLowerCase().includes(q) ||
          (d.modelBadge || '').toLowerCase().includes(q) ||
          (d.modelRekomendasiTAM || '').toLowerCase().includes(q) ||
          (d.competitor || '').toLowerCase().includes(q) ||
          (d.zone || '').toLowerCase().includes(q) ||
          (d.housingKey || '').toLowerCase().includes(q)
        );
      });

      // Sort: Name exact prefix comes first, then contains name
      matches.sort((a, b) => {
        const aName = a.name.toLowerCase();
        const bName = b.name.toLowerCase();
        const aStarts = aName.startsWith(q);
        const bStarts = bName.startsWith(q);
        if (aStarts && !bStarts) return -1;
        if (!aStarts && bStarts) return 1;
        return 0;
      });

      if (matches.length === 0) {
        suggestionsEl.innerHTML = `
          <div class="polreg-search-empty">
            <i class="fa-solid fa-circle-exclamation" style="margin-right:4px; color:#ef4444;"></i>
            Kecamatan "<strong>${escapeHtml(query)}</strong>" tidak ditemukan di Bandung Raya
          </div>
        `;
        suggestionsEl.style.display = 'block';
        activeSuggestionIndex = -1;
        return;
      }

      const displayList = matches.slice(0, 8);
      let html = '';
      displayList.forEach((d, idx) => {
        const shareCls = getShareClass(d.marketShare);
        const recModel = d.modelBadge || d.recommendedModel || d.modelRekomendasiTAM || 'Toyota';
        html += `
          <div class="polreg-search-suggestion-item" data-id="${d.id}" data-index="${idx}">
            <div class="polreg-suggestion-main">
              <span class="polreg-suggestion-name">
                <i class="fa-solid fa-location-dot" style="color:#cc1426; margin-right:4px; font-size:11px;"></i>
                ${highlightMatch(d.name, q)}
              </span>
              <span class="polreg-suggestion-meta">
                ${escapeHtml(d.regency || 'Bandung Raya')}${d.zone ? ' • ' + escapeHtml(d.zone) : ''}
              </span>
            </div>
            <div class="polreg-suggestion-badges">
              <span class="polreg-suggestion-share ${shareCls}">${d.marketShare}%</span>
              <span class="polreg-suggestion-model"><i class="fa-solid fa-car-side" style="margin-right:2px;"></i>${escapeHtml(recModel)}</span>
            </div>
          </div>
        `;
      });

      suggestionsEl.innerHTML = html;
      suggestionsEl.style.display = 'block';
      activeSuggestionIndex = -1;

      // Item click listener
      suggestionsEl.querySelectorAll('.polreg-search-suggestion-item').forEach(item => {
        item.addEventListener('click', function () {
          const distId = this.getAttribute('data-id');
          if (distId) {
            const target = allDistricts.find(d => d.id === distId);
            if (target) {
              searchInput.value = target.name;
            }
            suggestionsEl.style.display = 'none';
            selectDistrict(distId, true);
          }
        });
      });
    }

    searchInput.addEventListener('input', function () {
      const q = this.value;
      renderSuggestions(q);
      applyAllFilters();
    });

    searchInput.addEventListener('focus', function () {
      if (this.value.trim().length > 0) {
        renderSuggestions(this.value);
      }
    });

    // Keyboard navigation (ArrowDown, ArrowUp, Enter, Escape)
    searchInput.addEventListener('keydown', function (e) {
      const items = suggestionsEl.querySelectorAll('.polreg-search-suggestion-item');
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (items.length > 0) {
          activeSuggestionIndex = (activeSuggestionIndex + 1) % items.length;
          items.forEach((it, i) => it.classList.toggle('active', i === activeSuggestionIndex));
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (items.length > 0) {
          activeSuggestionIndex = (activeSuggestionIndex - 1 + items.length) % items.length;
          items.forEach((it, i) => it.classList.toggle('active', i === activeSuggestionIndex));
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (activeSuggestionIndex >= 0 && items[activeSuggestionIndex]) {
          items[activeSuggestionIndex].click();
        } else {
          // If no item highlighted, find the first matching district
          const q = this.value.trim().toLowerCase();
          if (q) {
            const firstMatch = allDistricts.find(d =>
              d.name.toLowerCase().includes(q) ||
              (d.regency || '').toLowerCase().includes(q)
            );
            if (firstMatch) {
              this.value = firstMatch.name;
              suggestionsEl.style.display = 'none';
              selectDistrict(firstMatch.id, true);
            }
          }
        }
      } else if (e.key === 'Escape') {
        suggestionsEl.style.display = 'none';
      }
    });

    // Clear button
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        searchInput.value = '';
        suggestionsEl.style.display = 'none';
        this.style.display = 'none';
        resetAllPolygonsView();
        searchInput.focus();
      });
    }

    // Close suggestions when clicking outside
    document.addEventListener('click', function (e) {
      if (!e.target.closest('#polregSearchBox')) {
        suggestionsEl.style.display = 'none';
      }
    });
  }

  /**
   * Reset All Polygons & View (Show whole Bandung Raya)
   */
  function resetAllPolygonsView() {
    selectedDistrictId = null;
    currentFilter = 'all';
    currentRegencyFilter = 'all';
    const searchInput = document.getElementById('polregSearchInput');
    if (searchInput) searchInput.value = '';
    const clearBtn = document.getElementById('btnPolregClearSearch');
    if (clearBtn) clearBtn.style.display = 'none';
    const suggestionsEl = document.getElementById('polregSearchSuggestions');
    if (suggestionsEl) {
      suggestionsEl.innerHTML = '';
      suggestionsEl.style.display = 'none';
    }
    const selectEl = document.getElementById('polregDistrictSelect');
    if (selectEl) selectEl.value = '';

    document.querySelectorAll('.polreg-pill-btn').forEach(b => {
      b.classList.remove('active');
      if (b.getAttribute('data-filter') === 'all') b.classList.add('active');
    });

    document.querySelectorAll('.polreg-regency-btn').forEach(b => {
      b.classList.remove('active');
      if (b.getAttribute('data-regency') === 'all') {
        b.classList.add('active');
        b.style.background = '#0f172a';
        b.style.color = '#ffffff';
      } else {
        b.style.background = '#ffffff';
        b.style.color = '#334155';
      }
    });

    applyAllFilters();
  }

  /**
   * Helper: Match District with active Status, Regency, and Search filters
   */
  function isDistrictMatch(d) {
    const searchQuery = (document.getElementById('polregSearchInput')?.value || '').toLowerCase().trim();

    if (searchQuery) {
      const matchesSearch =
        d.name.toLowerCase().includes(searchQuery) ||
        (d.regency || '').toLowerCase().includes(searchQuery) ||
        (d.recommendedModel || '').toLowerCase().includes(searchQuery) ||
        (d.modelBadge || '').toLowerCase().includes(searchQuery) ||
        (d.modelRekomendasiTAM || '').toLowerCase().includes(searchQuery) ||
        (d.competitor || '').toLowerCase().includes(searchQuery) ||
        (d.zone || '').toLowerCase().includes(searchQuery) ||
        (d.housingKey || '').toLowerCase().includes(searchQuery);

      if (!matchesSearch) return false;
      return true;
    }

    if (!matchesRegency(d)) {
      return false;
    }
    if (currentFilter === 'evolve') {
      if (!(d.urgencyLevel === 'immediate' || d.urgencyLevel === 'priority' || d.marketShare < 30.0)) {
        return false;
      }
    } else if (currentFilter === 'low') {
      if (d.marketShare >= 30.0) return false;
    } else if (currentFilter === 'mid') {
      if (d.marketShare < 30.0 || d.marketShare >= 35.0) return false;
    } else if (currentFilter === 'high') {
      if (d.marketShare < 35.0) return false;
    }

    return true;
  }

  /**
   * Dynamic Status Pill Counters
   */
  function updatePillCounters() {
    const scopeDistricts = currentRegencyFilter === 'all'
      ? allDistricts
      : allDistricts.filter(matchesRegency);

    const cAll = scopeDistricts.length;
    const cEvolve = scopeDistricts.filter(d => d.urgencyLevel === 'immediate' || d.urgencyLevel === 'priority' || d.marketShare < 30.0).length;
    const cLow = scopeDistricts.filter(d => d.marketShare < 30.0).length;
    const cMid = scopeDistricts.filter(d => d.marketShare >= 30.0 && d.marketShare < 35.0).length;
    const cHigh = scopeDistricts.filter(d => d.marketShare >= 35.0).length;

    const elAll = document.getElementById('cntPolregAll');
    const elEvolve = document.getElementById('cntPolregEvolve');
    const elLow = document.getElementById('cntPolregLow');
    const elMid = document.getElementById('cntPolregMid');
    const elHigh = document.getElementById('cntPolregHigh');

    if (elAll) elAll.textContent = cAll;
    if (elEvolve) elEvolve.textContent = cEvolve;
    if (elLow) elLow.textContent = cLow;
    if (elMid) elMid.textContent = cMid;
    if (elHigh) elHigh.textContent = cHigh;
  }

  /**
   * Dynamic District Dropdown
   */
  function updateDistrictDropdown() {
    const selectEl = document.getElementById('polregDistrictSelect');
    if (!selectEl) return;

    const regGroups = [
      { id: 'kota_bandung', name: 'Kota Bandung' },
      { id: 'kota_cimahi', name: 'Kota Cimahi' },
      { id: 'kab_bandung', name: 'Kabupaten Bandung' },
      { id: 'kab_bandung_barat', name: 'Kabupaten Bandung Barat' }
    ];

    const matchingDistricts = allDistricts.filter(isDistrictMatch);
    const filterLabel =
      currentFilter === 'low' ? 'Low Share (<30%)' :
      currentFilter === 'mid' ? 'Solid (30-34.9%)' :
      currentFilter === 'high' ? 'Dominan (≥35%)' :
      currentFilter === 'evolve' ? 'Prioritas EVOLVE' : '79 Wilayah';

    let selectHtml = `<option value="">-- Pilih Kecamatan (${matchingDistricts.length} Wilayah ${filterLabel}) --</option>`;

    regGroups.forEach(rg => {
      const dInReg = matchingDistricts.filter(d => getDistRegencyId(d) === rg.id);
      if (dInReg.length > 0) {
        selectHtml += `<optgroup label="${rg.name} (${dInReg.length} Kecamatan)">`;
        dInReg.forEach(d => {
          selectHtml += `<option value="${d.id}">[${d.marketShare}%] ${escapeHtml(d.name)} (${escapeHtml(d.zone)})</option>`;
        });
        selectHtml += `</optgroup>`;
      }
    });

    selectEl.innerHTML = selectHtml;
    if (selectedDistrictId && matchingDistricts.some(d => d.id === selectedDistrictId)) {
      selectEl.value = selectedDistrictId;
    }
  }

  /**
   * Apply All Filters (Status + Regency + Search) across Map, Cards, Table & Dropdown
   */
  function applyAllFilters() {
    updateSummaryKpis();
    updatePillCounters();
    renderDistrictCards();
    renderDistrictTable();
    updateDistrictDropdown();

    if (!polregMap) return;

    selectedDistrictId = null;
    const targetLayers = [];

    allDistricts.forEach(d => {
      const poly = polygonLayers[d.id];
      const marker = markerLayers[d.id];
      const isMatch = isDistrictMatch(d);

      if (poly) {
        const c = getShareColor(d.marketShare);
        if (isMatch) {
          poly.setStyle({
            color: c,
            weight: 2,
            fillColor: c,
            fillOpacity: 0.45,
            opacity: 1
          });
          if (poly._path) {
            poly._path.style.display = '';
            poly._path.style.pointerEvents = 'auto';
          }
          targetLayers.push(poly);
        } else {
          poly.setStyle({
            color: '#cbd5e1',
            weight: 0,
            fillColor: '#ffffff',
            fillOpacity: 0,
            opacity: 0
          });
          if (poly._path) {
            poly._path.style.display = 'none';
            poly._path.style.pointerEvents = 'none';
          }
        }
      }

      if (marker) {
        const el = marker.getElement();
        if (el) {
          el.style.display = isMatch ? 'flex' : 'none';
          el.style.opacity = isMatch ? '1' : '0';
          el.style.pointerEvents = isMatch ? 'auto' : 'none';
        }
      }
    });

    if (targetLayers.length > 0) {
      const group = L.featureGroup(targetLayers);
      polregMap.fitBounds(group.getBounds(), {
        padding: [30, 30],
        maxZoom: 12,
        animate: true
      });
    } else {
      polregMap.setView([-6.935, 107.615], 11);
    }
    setTimeout(updateMapZoomClasses, 350);
  }

  /**
   * Export Polreg Data to CSV
   */
  function exportPolregCsv() {
    if (!allDistricts || allDistricts.length === 0) {
      alert('Data Polreg belum siap untuk diunduh.');
      return;
    }
    const headers = ['No', 'ID', 'Kecamatan', 'Kabupaten_Kota', 'Zona', 'Market_Share_Pct', 'Target_Pct', 'Total_Pasar_Unit', 'Volume_Toyota_Unit', 'Status_Urgensi', 'Model_Rekomendasi', 'Kompetitor_Terberat'];
    const rows = allDistricts.map((d, i) => [
      i + 1,
      d.id,
      `"${d.name}"`,
      `"${d.city || d.regency || ''}"`,
      `"${d.zone || ''}"`,
      d.marketShare,
      d.targetShare ?? d.targetEvolve ?? 35,
      d.totalPolregMarket,
      d.toyotaVolume,
      `"${d.urgency || d.statusPenetrasi || ''}"`,
      `"${d.modelBadge || d.recommendedModel || d.modelRekomendasiTAM || ''}"`,
      `"${d.competitor || d.kompetitorDominan || ''}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Polreg_79_Kecamatan_Bandung_Raya_2026.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // Expose API globally
  window.PolregMap = {
    init: initPolregView,
    selectDistrict: selectDistrict,
    resetView: resetAllPolygonsView,
    switchLayer: switchMapLayer,
    exportCsv: exportPolregCsv,
    setInspectorChartMode: setInspectorChartMode,
    setMainChartMode: setMainChartMode,
    setBattleCardMode: setBattleCardMode,
    changeBattleCardSegment: changeBattleCardSegment,
    getPolygon: (id) => polygonLayers[id],
    getAllDistricts: () => allDistricts
  };

  window.setBattleCardMode = setBattleCardMode;
  window.changeBattleCardSegment = changeBattleCardSegment;

  // Direct Canvassing / Kunjungan Helper across Sales, SPV, and Kacab
  window.goToDistrictCanvassing = function (customKec) {
    let kecName = customKec;
    if (!kecName) {
      const dist = (allDistricts && selectedDistrictId) ? allDistricts.find(d => d.id === selectedDistrictId) : (allDistricts ? allDistricts[0] : null);
      kecName = dist ? dist.name : 'Bandung';
    }
    const path = (window.location && window.location.pathname ? window.location.pathname : '').toLowerCase();
    if (path.includes('pages_kacab') || path.startsWith('/kacab')) {
      window.location.href = `peta_kunjungan.html?location=${encodeURIComponent(kecName)}`;
    } else if (path.includes('pages_spv') || path.startsWith('/spv')) {
      window.location.href = `peta_canvassing.html?location=${encodeURIComponent(kecName)}`;
    } else {
      window.location.href = `checkin.html?location=Kecamatan+${encodeURIComponent(kecName)}&activity=Canvassing+Wilayah`;
    }
  };

  // Tab switching helper
  window.switchPolregTab = function (tabName) {
    const viewAnalisis = document.getElementById('viewAnalisis');
    const viewDaftar = document.getElementById('viewDaftar');
    const tabAnalisis = document.getElementById('tabAnalisis');
    const tabDaftar = document.getElementById('tabDaftar');

    sessionStorage.setItem('polreg_active_tab', tabName);
    try {
      const u = new URL(window.location.href);
      u.searchParams.set('tab', tabName);
      window.history.replaceState({}, '', u.toString());
    } catch (e) {}

    if (tabName === 'daftar') {
      if (viewAnalisis) viewAnalisis.style.display = 'none';
      if (viewDaftar) viewDaftar.style.display = 'block';
      if (tabAnalisis) tabAnalisis.classList.remove('active');
      if (tabDaftar) tabDaftar.classList.add('active');
      renderDistrictTable();
      renderDistrictCards();
    } else {
      if (viewAnalisis) viewAnalisis.style.display = 'block';
      if (viewDaftar) viewDaftar.style.display = 'none';
      if (tabAnalisis) tabAnalisis.classList.add('active');
      if (tabDaftar) tabDaftar.classList.remove('active');
      if (polregMap) {
        setTimeout(() => {
          polregMap.invalidateSize();
        }, 150);
      }
    }
  };

  // Auto initialize on DOM ready
  document.addEventListener('DOMContentLoaded', async () => {
    try {
      localStorage.setItem('sft_last_visited_page', window.location.href);
      sessionStorage.setItem('sft_last_visited_page', window.location.href);
    } catch (e) {}

    const urlParams = new URLSearchParams(window.location.search);
    const tabFromUrl = urlParams.get('tab') || sessionStorage.getItem('polreg_active_tab') || 'analisis';

    await initPolregView();
    window.switchPolregTab(tabFromUrl);
  });

})();
