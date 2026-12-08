<!DOCTYPE html>
<html lang="id">

<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Kacab Desktop - Google Maps Peta Kunjungan Lapangan</title>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <link rel="stylesheet" href="/css/style_kacab.css?v={{ time() }}">
  <style>
    /* =============================================
       STYLESHEET ULTRA-PREMIUM GOOGLE MAPS KACAB PANEL
       ============================================= */
    /* Global Viewport Lock for Desktop Map */
    html, body {
      height: 100%;
      margin: 0;
      padding: 0;
    }

    .kpi-summary-strip {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
      margin-bottom: 12px;
    }

    .kss-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 10px 14px;
      display: flex;
      align-items: center;
      gap: 12px;
      box-shadow: 0 4px 15px rgba(0, 0, 0, 0.02);
    }

    .kss-icon {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 15px;
      flex-shrink: 0;
    }

    .kss-icon.red { background: #fef2f2; color: #cc1426; }
    .kss-icon.gold { background: #fffbeb; color: #b45309; }
    .kss-icon.blue { background: #eff6ff; color: #1d4ed8; }
    .kss-icon.green { background: #f0fdf4; color: #15803d; }

    .kss-info .title { font-size: 10.5px; font-weight: 700; color: var(--muted); display: block; }
    .kss-info .val { font-size: 17px; font-weight: 900; color: var(--text); }

    .map-layout {
      display: grid;
      grid-template-columns: 1fr 390px;
      grid-template-rows: minmax(0, 1fr);
      gap: 16px;
      height: 100%;
      max-height: 100%;
      min-height: 0;
      flex: 1 1 0;
      overflow: hidden;
    }

    .map-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 20px;
      overflow: hidden;
      box-shadow: 0 8px 30px rgba(0, 0, 0, 0.05);
      position: relative;
      display: flex;
      flex-direction: column;
      height: 100%;
      max-height: 100%;
      min-height: 0;
    }

    /* Google Maps Bar Control Header */
    .gmaps-header-bar {
      position: absolute;
      top: 14px;
      left: 14px;
      z-index: 500;
      background: rgba(255, 255, 255, 0.95);
      backdrop-filter: blur(12px);
      border: 1px solid rgba(226, 232, 240, 0.9);
      border-radius: 14px;
      padding: 6px 10px;
      display: flex;
      align-items: center;
      gap: 6px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
    }

    .gmaps-title {
      font-size: 12px;
      font-weight: 800;
      color: #0f172a;
      display: flex;
      align-items: center;
      gap: 6px;
      padding-right: 10px;
      border-right: 1px solid #e2e8f0;
    }

    .map-layer-btn {
      padding: 6px 12px;
      border-radius: 8px;
      font-size: 11px;
      font-weight: 700;
      color: #475569;
      background: transparent;
      border: none;
      cursor: pointer;
      transition: all 0.2s;
    }

    .map-layer-btn:hover {
      background: #f1f5f9;
      color: #0f172a;
    }

    .map-layer-btn.active {
      background: #0f172a;
      color: #f3c96a;
      box-shadow: 0 2px 8px rgba(30, 16, 20, 0.2);
    }

    #visitMap {
      width: 100%;
      height: 100%;
      z-index: 1;
    }

    /* Smooth Marker Gliding Animation */
    .leaflet-marker-icon {
      transition: transform 1.2s cubic-bezier(0.25, 1, 0.5, 1) !important;
    }

    /* Custom Google Marker Pin */
    .gmaps-custom-marker {
      position: relative;
    }

    .gmaps-pin {
      width: 34px;
      height: 34px;
      border-radius: 50% 50% 50% 0;
      background: linear-gradient(135deg, #cc1426, #8a0f1b);
      position: absolute;
      transform: rotate(-45deg);
      left: 50%;
      top: 50%;
      margin: -17px 0 0 -17px;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 6px 14px rgba(204, 20, 38, 0.4);
      border: 2px solid white;
    }

    .gmaps-pin.pin-dealership-hq {
      width: 40px;
      height: 40px;
      margin: -20px 0 0 -20px;
      background: #eb0a1e;
      border: 2.5px solid #ffffff;
      box-shadow: 0 8px 22px rgba(204, 20, 38, 0.55);
    }

    .gmaps-pin.pin-dealership-hq i {
      color: #facc15;
      font-size: 16px;
    }

    .pulse-hq {
      background: rgba(204, 20, 38, 0.35);
      border-radius: 50%;
      height: 20px;
      width: 20px;
      position: absolute;
      left: 50%;
      top: 50%;
      margin: 10px 0 0 -10px;
      transform: rotateX(55deg);
      z-index: -1;
      animation: pulse-ring 2.0s ease-out infinite;
    }

    .gmaps-pin.pin-offline {
      background: linear-gradient(135deg, #64748d, #334155);
      box-shadow: 0 4px 10px rgba(51, 65, 85, 0.3);
    }

    .gmaps-pin.pin-office {
      background: linear-gradient(135deg, #2563eb, #1d4ed8);
      box-shadow: 0 6px 14px rgba(37, 99, 235, 0.45);
    }

    .gmaps-pin.pin-stale {
      background: linear-gradient(135deg, #64748d, #475569);
      box-shadow: 0 4px 10px rgba(71, 85, 105, 0.3);
    }

    .gmaps-pin i {
      transform: rotate(45deg);
      color: white;
      font-size: 14px;
    }

    .gmaps-pulse {
      background: rgba(204, 20, 38, 0.25);
      border-radius: 50%;
      height: 14px;
      width: 14px;
      position: absolute;
      left: 50%;
      top: 50%;
      margin: 10px 0 0 -7px;
      transform: rotateX(55deg);
      z-index: -1;
      animation: pulse-ring 1.8s ease-out infinite;
    }

    @keyframes pulse-ring {
      0% { transform: rotateX(55deg) scale(0.5); opacity: 1; }
      100% { transform: rotateX(55deg) scale(2.8); opacity: 0; }
    }

    .live-tracker-indicator {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 5px 10px;
      background: #f0fdf4;
      border: 1px solid #bbf7d0;
      border-radius: 8px;
      font-size: 11px;
      font-weight: 800;
      color: #15803d;
      margin-left: 6px;
    }

    .lt-pulse {
      width: 7px;
      height: 7px;
      background: #16a34a;
      border-radius: 50%;
      box-shadow: 0 0 0 0 rgba(22, 163, 74, 0.7);
      animation: lt-pulse 1.8s infinite;
    }

    @keyframes lt-pulse {
      0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(22, 163, 74, 0.7); }
      70% { transform: scale(1); box-shadow: 0 0 0 6px rgba(22, 163, 74, 0); }
      100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(22, 163, 74, 0); }
    }

    .btn-recenter-office {
      padding: 5px 10px;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font-size: 11px;
      font-weight: 700;
      color: #1e293b;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 5px;
      transition: all 0.2s;
    }

    .btn-recenter-office:hover {
      background: #f1f5f9;
      border-color: #94a3b8;
    }

    /* Popup Box */
    .gmaps-popup-box {
      font-family: 'Plus Jakarta Sans', sans-serif;
      padding: 4px;
      max-width: 240px;
    }

    .gpu-badge {
      display: inline-block;
      padding: 3px 8px;
      background: #fdf0f1;
      color: #cc1426;
      border-radius: 6px;
      font-size: 10px;
      font-weight: 800;
      text-transform: uppercase;
      margin-bottom: 4px;
    }

    .gpu-name {
      font-size: 14px;
      font-weight: 800;
      color: #0f172a;
      margin: 0 0 2px 0;
    }

    .gpu-spv {
      font-size: 11px;
      color: #64748d;
      margin: 0 0 6px 0;
    }

    .gpu-loc {
      font-size: 12px;
      font-weight: 700;
      color: #0f172a;
      margin-bottom: 8px;
      line-height: 1.4;
    }

    .gpu-img {
      width: 100%;
      height: 100px;
      object-fit: cover;
      border-radius: 8px;
      margin-bottom: 8px;
    }

    .gpu-meta {
      font-size: 10px;
      color: #94a3b8;
      display: flex;
      justify-content: space-between;
      margin-bottom: 8px;
    }

    .btn-gmaps-link {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 12px;
      background: #4285F4;
      color: white;
      text-decoration: none;
      border-radius: 8px;
      font-size: 11px;
      font-weight: 700;
      transition: background 0.2s;
    }

    .btn-gmaps-link:hover {
      background: #2b6cb0;
    }

    /* Filter & Search Panel */
    .map-sidebar-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 20px;
      padding: 18px 20px;
      box-shadow: 0 8px 30px rgba(0, 0, 0, 0.05);
      display: flex;
      flex-direction: column;
      height: 100%;
      max-height: 100%;
      min-height: 0;
      overflow: hidden;
      box-sizing: border-box;
    }

    .filter-section-title {
      font-size: 14px;
      font-weight: 800;
      color: #0f172a;
      margin-bottom: 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      letter-spacing: -0.3px;
      flex-shrink: 0;
    }

    .filter-section-title .title-left {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .filter-section-title .title-icon-badge {
      width: 28px;
      height: 28px;
      border-radius: 8px;
      background: #fdf6e9;
      color: #eb0a1e;
      border: 1px solid #fef08a;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 12px;
    }

    .sales-counter-pill {
      font-size: 11px;
      font-weight: 700;
      background: #f1f5f9;
      color: #64748d;
      padding: 3px 8px;
      border-radius: 999px;
      letter-spacing: normal;
    }

    .filter-status-toggle {
      display: flex;
      gap: 6px;
      margin-bottom: 10px;
      background: #f1f5f9;
      padding: 4px;
      border-radius: 12px;
      flex-shrink: 0;
    }

    .filter-pill-btn {
      flex: 1;
      padding: 7px 10px;
      border-radius: 8px;
      border: none;
      background: transparent;
      font-size: 11px;
      font-weight: 700;
      color: #64748b;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      transition: all 0.2s;
    }

    .filter-pill-btn:hover {
      color: #1e293b;
    }

    .filter-pill-btn.active {
      background: #ffffff;
      color: #0f172a;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
    }

    .pill-dot-live {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #10b981;
      box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.7);
      animation: lt-pulse 1.8s infinite;
    }

    .map-search-wrap {
      position: relative;
      margin-bottom: 10px;
      flex-shrink: 0;
    }

    .map-search-wrap i.search-icon {
      position: absolute;
      left: 14px;
      top: 50%;
      transform: translateY(-50%);
      color: #eb0a1e;
      font-size: 14px;
      pointer-events: none;
      z-index: 2;
    }

    .input-search-styled {
      width: 100%;
      padding: 11px 14px 11px 40px;
      background: #f8fafc;
      border: 1.5px solid #e2e8f0;
      border-radius: 12px;
      font-size: 12px;
      font-weight: 600;
      color: #1e293b;
      outline: none;
      transition: all 0.25s ease;
      box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.02);
      box-sizing: border-box;
    }

    .input-search-styled::placeholder {
      color: #94a3b8;
      font-weight: 500;
    }

    .input-search-styled:hover {
      background: #ffffff;
      border-color: #cbd5e1;
    }

    .input-search-styled:focus {
      background: #ffffff;
      border-color: #eb0a1e;
      box-shadow: 0 0 0 3.5px rgba(216, 164, 55, 0.18), 0 4px 12px rgba(0, 0, 0, 0.03);
    }

    .filter-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      margin-bottom: 12px;
      flex-shrink: 0;
    }

    .select-dropdown-styled {
      width: 100%;
      padding: 10px 30px 10px 12px;
      background: #f8fafc url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%23eb0a1e'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2.5' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E") no-repeat right 10px center / 13px 13px;
      border: 1.5px solid #e2e8f0;
      border-radius: 12px;
      font-size: 11.5px;
      font-weight: 700;
      color: #0f172a;
      outline: none;
      cursor: pointer;
      appearance: none;
      -webkit-appearance: none;
      -moz-appearance: none;
      transition: all 0.25s ease;
      box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.02);
      box-sizing: border-box;
    }

    .select-dropdown-styled:hover {
      background-color: #ffffff;
      border-color: #cbd5e1;
    }

    .select-dropdown-styled:focus {
      background-color: #ffffff;
      border-color: #eb0a1e;
      box-shadow: 0 0 0 3.5px rgba(216, 164, 55, 0.18);
    }

    .map-list-scroll {
      flex: 1 1 0;
      min-height: 0;
      height: 100%;
      overflow-y: auto;
      overflow-x: hidden;
      padding-right: 6px;
      overscroll-behavior: contain;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    /* Modern Custom Scrollbar for Sales List */
    .map-list-scroll::-webkit-scrollbar {
      width: 6px;
    }

    .map-list-scroll::-webkit-scrollbar-track {
      background: #f8fafc;
      border-radius: 6px;
    }

    .map-list-scroll::-webkit-scrollbar-thumb {
      background: #cbd5e1;
      border-radius: 6px;
      transition: background 0.2s;
    }

    .map-list-scroll::-webkit-scrollbar-thumb:hover {
      background: #94a3b8;
    }

    .map-list-scroll {
      scrollbar-width: thin;
      scrollbar-color: #cbd5e1 #f8fafc;
    }

    .map-list-item {
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 10px 12px;
      margin-bottom: 0;
      cursor: pointer;
      transition: all 0.2s;
      display: flex;
      align-items: flex-start;
      gap: 12px;
      flex-shrink: 0;
    }

    .map-list-item:hover {
      background: #fdf6e9;
      border-color: #fde68a;
      transform: translateX(2px);
    }

    .mli-avatar {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      background: #0f172a;
      color: var(--gold);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 15px;
      flex-shrink: 0;
    }

    .mli-body {
      flex: 1;
      min-width: 0;
    }

    .mli-sales {
      font-size: 13px;
      font-weight: 800;
      color: var(--text);
      line-height: 1.2;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .mli-spv {
      font-size: 11px;
      color: var(--muted);
      margin-bottom: 3px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .mli-type {
      font-size: 11px;
      font-weight: 700;
      color: var(--brand);
      margin-bottom: 2px;
    }

    .mli-loc {
      font-size: 11px;
      color: var(--text-2);
      line-height: 1.3;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .mli-right {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 6px;
      flex-shrink: 0;
    }

    .mli-time {
      font-size: 10px;
      color: var(--muted);
      text-align: right;
      line-height: 1.2;
    }

    .btn-focus-map {
      width: 28px;
      height: 28px;
      border-radius: 8px;
      background: white;
      border: 1px solid var(--border);
      color: var(--brand);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 12px;
      transition: all 0.2s;
    }

    .btn-focus-map:hover {
      background: var(--brand);
      color: white;
      border-color: var(--brand);
    }

    /* Desktop Viewport Specifics */
    @media (min-width: 993px) {
      body {
        overflow: hidden;
        height: 100vh;
        height: 100dvh;
      }

      .kcb-shell {
        height: 100vh;
        height: 100dvh;
        max-height: 100vh;
        overflow: hidden;
      }

      .kcb-main {
        height: 100vh;
        height: 100dvh;
        max-height: 100vh;
        display: flex;
        flex-direction: column;
        padding: 16px 24px;
        overflow: hidden;
        box-sizing: border-box;
      }

      .kcb-topbar {
        flex-shrink: 0;
        margin-bottom: 12px;
      }

      .kpi-summary-strip {
        flex-shrink: 0;
        margin-bottom: 12px;
      }
    }

    /* Mobile & Tablet Responsive */
    @media (max-width: 992px) {
      body {
        overflow-y: auto;
      }

      .kcb-shell {
        min-height: 100vh;
        height: auto;
      }

      .kcb-main {
        height: auto;
        padding: 16px;
      }

      .kpi-summary-strip {
        grid-template-columns: repeat(2, 1fr);
      }

      .map-layout {
        display: flex;
        flex-direction: column;
        gap: 16px;
        height: auto;
      }

      .map-card {
        height: 400px;
        min-height: 400px;
        border-radius: 18px;
      }

      #visitMap {
        height: 400px;
        min-height: 400px;
      }

      .map-sidebar-card {
        height: auto;
        max-height: 520px;
        padding: 16px;
        border-radius: 18px;
      }

      .map-list-scroll {
        max-height: 350px;
        overflow-y: auto;
      }
    }
  
    /* =============================================
       EVOLVE 2026 TAB & MARKET MATRIX STYLES
       ============================================= */
    .peta-view-tab-bar {
      display: flex;
      gap: 10px;
      margin-bottom: 12px;
      flex-shrink: 0;
      border-bottom: 1px solid rgba(226, 232, 240, 0.8);
      padding-bottom: 10px;
    }

    .pv-tab {
      padding: 9px 18px;
      border-radius: 12px;
      font-size: 12.5px;
      font-weight: 800;
      color: #64748b;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      transition: all 0.22s ease;
    }

    .pv-tab:hover {
      background: #f1f5f9;
      color: #1e293b;
      transform: translateY(-1px);
    }

    .pv-tab.active {
      background: #0f172a;
      color: #f3c96a;
      border-color: #0f172a;
      box-shadow: 0 4px 14px rgba(30, 16, 20, 0.25);
    }

    .pv-badge-hot {
      font-size: 9.5px;
      font-weight: 900;
      padding: 2px 7px;
      background: linear-gradient(135deg, #ef4444, #dc2626);
      color: #ffffff;
      border-radius: 6px;
      letter-spacing: 0.5px;
    }

    .peta-view-panel {
      flex: 1 1 0;
      min-height: 0;
      height: 100%;
    }

    #sectionAiMarketTab, #sectionFunnelTab {
      overflow-y: auto;
      padding-right: 6px;
      scrollbar-width: thin;
      scrollbar-color: #cbd5e1 #f8fafc;
    }

    #sectionAiMarketTab::-webkit-scrollbar,
    #sectionFunnelTab::-webkit-scrollbar {
      width: 6px;
    }
    #sectionAiMarketTab::-webkit-scrollbar-thumb,
    #sectionFunnelTab::-webkit-scrollbar-thumb {
      background: #cbd5e1;
      border-radius: 6px;
    }

    /* Evolve Hero Alert Banner */
    .evolve-hero-banner {
      background: linear-gradient(135deg, #450a0a 0%, #7f1d1d 50%, #1e1b4b 100%);
      border-radius: 18px;
      padding: 20px 24px;
      color: white;
      margin-bottom: 16px;
      box-shadow: 0 10px 30px rgba(127, 29, 29, 0.25);
      position: relative;
      overflow: hidden;
      border: 1px solid rgba(255, 255, 255, 0.15);
    }

    .ehb-grid {
      display: grid;
      grid-template-columns: 1.4fr 1fr;
      gap: 20px;
      position: relative;
      z-index: 2;
    }

    @media (max-width: 900px) {
      .ehb-grid { grid-template-columns: 1fr; }
    }

    .ehb-title {
      font-size: 18px;
      font-weight: 900;
      color: #ffffff;
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 6px;
    }

    .ehb-sub {
      font-size: 12.5px;
      color: #fecdd3;
      line-height: 1.5;
      margin-bottom: 12px;
    }

    .ehb-stat-pills {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
    }

    .ehb-stat-pill {
      background: rgba(255, 255, 255, 0.12);
      backdrop-filter: blur(8px);
      padding: 8px 14px;
      border-radius: 10px;
      border: 1px solid rgba(255, 255, 255, 0.2);
    }

    .ehb-stat-pill .lbl { font-size: 10.5px; color: #cbd5e1; font-weight: 700; display: block; }
    .ehb-stat-pill .val { font-size: 15px; font-weight: 900; color: #fbbf24; }
    .ehb-stat-pill .gap { font-size: 10px; color: #f87171; font-weight: 800; margin-left: 4px; }

    .ehb-drop-card {
      background: rgba(0, 0, 0, 0.35);
      border: 1px solid rgba(248, 113, 113, 0.4);
      border-radius: 14px;
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }

    .ehb-drop-card h4 {
      font-size: 13px;
      font-weight: 900;
      color: #fca5a5;
      margin: 0 0 6px 0;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .ehb-drop-card p {
      font-size: 11.5px;
      color: #e2e8f0;
      margin: 0;
      line-height: 1.45;
    }

    /* Filter Strip */
    .evolve-filter-strip {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      padding: 12px 18px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 16px;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.02);
    }

    .efs-group {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .efs-select {
      padding: 7px 12px;
      border-radius: 8px;
      border: 1.5px solid #cbd5e1;
      font-size: 12px;
      font-weight: 700;
      color: #1e293b;
      background: #f8fafc;
      outline: none;
      cursor: pointer;
    }

    .efs-search {
      padding: 7px 14px;
      border-radius: 8px;
      border: 1.5px solid #cbd5e1;
      font-size: 12px;
      width: 220px;
      background: #f8fafc;
      outline: none;
    }

    /* District Cards Grid */
    .district-cards-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
      gap: 16px;
      margin-bottom: 20px;
    }

    .evolve-district-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 16px;
      padding: 18px;
      box-shadow: 0 4px 18px rgba(0, 0, 0, 0.03);
      transition: all 0.25s ease;
      display: flex;
      flex-direction: column;
      position: relative;
    }

    .evolve-district-card:hover {
      transform: translateY(-3px);
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.07);
      border-color: #cbd5e1;
    }

    .edc-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 12px;
    }

    .edc-urgency-pill {
      font-size: 10px;
      font-weight: 900;
      padding: 3px 8px;
      border-radius: 6px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      margin-bottom: 4px;
    }

    .urgency-immediate {
      background: #fef2f2;
      color: #dc2626;
      border: 1px solid #fecaca;
    }

    .urgency-high {
      background: #eff6ff;
      color: #2563eb;
      border: 1px solid #bfdbfe;
    }

    .edc-name {
      font-size: 16px;
      font-weight: 900;
      color: #0f172a;
      margin: 0;
    }

    .edc-share-badge {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 6px 10px;
      text-align: right;
    }

    .edc-share-badge .share-val {
      font-size: 17px;
      font-weight: 900;
      color: #0f172a;
      display: block;
      line-height: 1;
    }

    .edc-share-badge .share-lbl {
      font-size: 9.5px;
      color: #64748b;
      font-weight: 700;
    }

    .edc-progress-wrap {
      margin-bottom: 14px;
    }

    .edc-progress-meta {
      display: flex;
      justify-content: space-between;
      font-size: 11px;
      color: #64748b;
      margin-bottom: 5px;
    }

    .edc-progress-track {
      height: 8px;
      background: #f1f5f9;
      border-radius: 10px;
      overflow: hidden;
    }

    .edc-progress-fill {
      height: 100%;
      background: #eb0a1e;
      border-radius: 10px;
    }

    .edc-matchup-box {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 10px 12px;
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 12px;
    }

    .edc-competitor-side {
      flex: 1;
    }

    .edc-vs-badge {
      font-size: 10px;
      font-weight: 900;
      color: #94a3b8;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      padding: 4px 6px;
      border-radius: 6px;
      flex-shrink: 0;
    }

    .edc-toyota-side {
      flex: 1;
      text-align: right;
    }

    .edc-side-lbl {
      font-size: 9.5px;
      font-weight: 800;
      color: #64748b;
      display: block;
      text-transform: uppercase;
      margin-bottom: 2px;
    }

    .edc-competitor-name {
      font-size: 12px;
      font-weight: 800;
      color: #dc2626;
      line-height: 1.2;
    }

    .edc-competitor-sub {
      font-size: 10px;
      color: #64748b;
    }

    .edc-toyota-name {
      font-size: 12.5px;
      font-weight: 900;
      color: #15803d;
      line-height: 1.2;
    }

    .edc-toyota-sub {
      font-size: 10px;
      color: #eb0a1e;
      font-weight: 700;
    }

    .edc-insights {
      font-size: 11px;
      color: #475569;
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin-bottom: 14px;
      flex: 1;
    }

    .edc-insight-row {
      display: flex;
      align-items: flex-start;
      gap: 7px;
      line-height: 1.35;
    }

    .edc-insight-row i {
      color: #eb0a1e;
      margin-top: 2px;
      font-size: 11px;
    }

    .edc-footer-actions {
      display: grid;
      grid-template-columns: 1fr 1.2fr;
      gap: 8px;
      margin-top: auto;
    }

    .btn-battle-card {
      padding: 7px 10px;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font-size: 11.5px;
      font-weight: 800;
      color: #334155;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      transition: all 0.2s;
    }

    .btn-battle-card:hover {
      background: #e2e8f0;
      color: #0f172a;
    }

    .btn-assign-exhibition {
      padding: 7px 10px;
      background: #0f172a;
      border: 1px solid #0f172a;
      border-radius: 8px;
      font-size: 11.5px;
      font-weight: 800;
      color: #f3c96a;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      transition: all 0.2s;
    }

    .btn-assign-exhibition:hover {
      box-shadow: 0 4px 12px rgba(30, 16, 20, 0.25);
      transform: translateY(-1px);
    }

    /* Funneling Visual Styles */
    .funnel-container-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 18px;
      padding: 22px;
      margin-bottom: 20px;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.03);
    }

    .funnel-stages-wrap {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 14px;
      margin: 20px 0;
    }

    @media (max-width: 900px) {
      .funnel-stages-wrap { grid-template-columns: 1fr; }
    }

    .funnel-stage-box {
      border-radius: 14px;
      padding: 16px 14px;
      position: relative;
      text-align: center;
      border: 1.5px solid transparent;
      transition: all 0.2s;
    }

    .fsb-stage-1 { background: #eff6ff; border-color: #bfdbfe; color: #1e40af; }
    .fsb-stage-2 { background: #fefce8; border-color: #fef08a; color: #854d0e; }
    .fsb-stage-3 { background: #fdf2f8; border-color: #fbcfe8; color: #9d174d; }
    .fsb-stage-4 { background: #f0fdf4; border-color: #bbf7d0; color: #166534; }

    .fsb-icon { font-size: 22px; margin-bottom: 6px; }
    .fsb-title { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; }
    .fsb-val { font-size: 24px; font-weight: 900; margin: 4px 0; }
    .fsb-ratio { font-size: 10.5px; font-weight: 700; opacity: 0.85; }

    /* Modals */
    .evolve-modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.65);
      backdrop-filter: blur(5px);
      display: none;
      align-items: center;
      justify-content: center;
      z-index: 9999;
      padding: 16px;
    }

    .evolve-modal-box {
      background: #ffffff;
      border-radius: 20px;
      max-width: 620px;
      width: 100%;
      max-height: 90vh;
      overflow-y: auto;
      padding: 24px;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.25);
      position: relative;
    }
  </style>

  <link rel="manifest" href="../manifest.json">
  <meta name="theme-color" content="#0f172a">
</head>

<body>
  <div class="kcb-shell">
    <!-- SIDEBAR -->
    <aside class="kcb-sidebar">
      <div class="kcb-brand-container">
        <div class="kcb-brand-logo">
          <img
            src="https://static.wixstatic.com/media/bce131_784db0a25e784dd7a840402d11e94630~mv2.png/v1/fill/w_680,h_72,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/Logo%20Tunas%20Toyota.png"
            alt="Tunas Toyota Logo" class="tunas-logo">
        </div>
        <div class="kcb-brand-title">
          <span class="panel-tag"><i class="fa-solid fa-building-user"></i> KACAB PANEL</span>
          <p class="panel-sub">Kepala Cabang</p>
        </div>
      </div>

            <div class="kcb-search-wrap">
        <div class="kcb-search-box">
          <i class="fa-solid fa-magnifying-glass kcb-search-icon"></i>
          <input type="text" class="kcb-search-input" id="kcbSearchInput" placeholder="Cari menu & fitur..." autocomplete="off" spellcheck="false">
          <button type="button" class="kcb-search-clear" id="kcbSearchClear" style="display:none;" title="Bersihkan pencarian">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
      </div>

      <nav class="kcb-nav">
        <!-- Kategori 1: Eksekutif & Dashboard -->
        <div class="kcb-nav-category">
          <span class="kcb-category-title"><i class="fa-solid fa-chart-line"></i> Eksekutif &amp; Dashboard</span>
          <a href="index_kacab.html" id="navDash"><i class="fa-solid fa-gauge-high"></i>Dashboard Cabang</a>
          <a href="laporan_kacab.html" id="navLaporan"><i class="fa-solid fa-chart-pie"></i>Laporan Eksekutif</a>
          <a href="performa_regional.html" id="navRegional"><i class="fa-solid fa-earth-asia"></i>Performa Regional Jabar</a>
        </div>

        <!-- Kategori 2: Pipeline & Sales CRM -->
        <div class="kcb-nav-category">
          <span class="kcb-category-title"><i class="fa-solid fa-funnel-dollar"></i> Pipeline &amp; Sales CRM</span>
          <a href="penjualan_kircon.html" id="navPenjualan"><i class="fa-solid fa-table-list"></i>Penjualan Kircon</a>
          <a href="penjualan_tco.html" id="navTco"><i class="fa-solid fa-gem"></i> Penjualan &amp; Polreg TCO</a>
          <a href="polreg.html" id="navPolreg"><i class="fa-solid fa-map"></i> Peta Polreg Wilayah</a>
          <a href="penjualan_merchandise.html" id="navMerchandise"><i class="fa-solid fa-shirt"></i> Penjualan Merchandise</a>
          <a href="followup_database.html" id="navFollowup"><i class="fa-solid fa-bullhorn"></i>Database Follow-Up (CRM)</a>
          <a href="ao_report_kacab.html" id="navAO"><i class="fa-solid fa-chalkboard-user"></i>AO Report Cabang</a>
          <a href="approval_kacab.html" id="navApproval"><i class="fa-solid fa-clipboard-check"></i>Otorisasi &amp; Approval</a>
        </div>

        <!-- Kategori 3: Monitoring Tim & Sales -->
        <div class="kcb-nav-category">
          <span class="kcb-category-title"><i class="fa-solid fa-users-gear"></i> Monitoring Tim &amp; Sales</span>
          <a href="monitoring_spv.html" id="navMonitoring"><i class="fa-solid fa-sitemap"></i>Monitoring Tim SPV</a>
          <a href="wiraniaga.html" id="navWiraniaga"><i class="fa-solid fa-users"></i>Data 50 Wiraniaga</a>
          <a href="target_kacab.html" id="navTarget"><i class="fa-solid fa-bullseye"></i>Target &amp; Produktivitas</a>
          <a href="aktivitas.html" id="navAktivitas"><i class="fa-solid fa-list-check"></i>Aktivitas &amp; Riwayat Sales</a>
          <a href="riwayat_foto_aktivitas.html" id="navFotoAktivitas"><i class="fa-solid fa-images"></i>Riwayat Foto Aktivitas</a>
          <a href="peta_kunjungan.html" id="navPeta"><i class="fa-solid fa-map-location-dot"></i>Peta GPS Kunjungan</a>
        </div>

        <!-- Kategori 4: Stok & Operasional -->
        <div class="kcb-nav-category">
          <span class="kcb-category-title"><i class="fa-solid fa-warehouse"></i> Stok &amp; Operasional</span>
          <a href="inventory.html" id="navStock"><i class="fa-solid fa-warehouse"></i>Live Stok (1.638 Unit)</a>

          <a href="executive_intelligence.html" id="navExecIntel"><i class="fa-solid fa-chart-column"></i> Executive Intelligence</a>          <a href="kelola_data.html" id="navKelola"><i class="fa-solid fa-database"></i>Kelola Data Cabang</a>
          <a href="after_sales.html" id="navAfterSales"><i class="fa-solid fa-wrench"></i>After Sales</a>
          <a href="mtoyota_service.html" id="navMtoyota"><i class="fa-solid fa-car-on"></i>m-Toyota &amp; Service</a>
          <a href="olx.html" id="navOlx"><i class="fa-solid fa-repeat"></i>Trade-In &amp; OLX</a>
        </div>

        <div class="kcb-search-empty" id="kcbSearchEmpty" style="display:none;">
          <i class="fa-solid fa-magnifying-glass"></i>
          <p>Menu tidak ditemukan</p>
          <span>Coba gunakan kata kunci lain</span>
        </div>
      </nav>

      <div class="sidebar-footer">
        <button class="btn btn-danger" style="width:100%;" onclick="logoutUser()">
          <i class="fa-solid fa-right-from-bracket"></i> Keluar
        </button>
      </div>
    </aside>

    <!-- MAIN -->
    <main class="kcb-main">
      <div class="kcb-topbar">
        <div>
          <div class="kcb-breadcrumb">
            <span class="kcb-breadcrumb-item"><i class="fa-solid fa-users-gear"></i> Monitoring Tim & Sales</span>
            <span class="kcb-breadcrumb-sep">/</span>
            <span class="kcb-breadcrumb-item active">Peta GPS Kunjungan</span>
          </div>
          <h2 id="pageTitle">Google Maps Peta Kunjungan Lapangan</h2>
          <p class="page-sub">Monitoring geotagging lokasi real-time seluruh Sales Consultant cabang pada Google Maps</p>
        </div>
        <div class="kcb-user">
          <div class="avatar-status">
            <img id="kcbAvatar" src="" alt="Avatar">
            <span class="dot"></span>
          </div>
          <div class="meta">
            <span class="name" id="kcbNama">Memuat...</span>
            <span class="role" id="kcbRole">Memuat...</span>
          </div>
        </div>
      </div>
      <!-- EVOLVE 2026 STRATEGIC TAB NAVIGATION -->
      <div class="peta-view-tab-bar">
        <button class="pv-tab active" id="tabBtnMap" onclick="switchMainPetaTab('map')">
          <i class="fa-solid fa-map-location-dot"></i> Peta GPS Realtime Sales
        </button>
        <button class="pv-tab" id="tabBtnAiMarket" onclick="switchMainPetaTab('ai_market')">
          <i class="fa-solid fa-brain"></i> AI Polreg Market Matrix &amp; 8 Kecamatan EVOLVE
          <span class="pv-badge-hot">EVOLVE 2026</span>
        </button>
        <button class="pv-tab" id="tabBtnFunnel" onclick="switchMainPetaTab('funnel')">
          <i class="fa-solid fa-filter-circle-dollar"></i> Funneling Acceleration Tracker (Pameran &amp; DB)
        </button>
      </div>

      <!-- TAB 1: PETA GPS REALTIME -->
      <div id="sectionMapTab" class="peta-view-panel active-panel" style="display:flex; flex-direction:column; min-height:0; flex:1;">

      <!-- KPI STRIP -->
      <div class="kpi-summary-strip">
        <div class="kss-card">
          <div class="kss-icon green"><i class="fa-solid fa-satellite-dish"></i></div>
          <div class="kss-info">
            <span class="title">Sales Online Aktif</span>
            <div class="val" id="kpiTotalCheckin">0</div>
          </div>
        </div>
        <div class="kss-card">
          <div class="kss-icon blue"><i class="fa-solid fa-building"></i></div>
          <div class="kss-info">
            <span class="title">Di Kantor Cabang</span>
            <div class="val" id="kpiKantor">0</div>
          </div>
        </div>
        <div class="kss-card">
          <div class="kss-icon gold"><i class="fa-solid fa-person-walking"></i></div>
          <div class="kss-info">
            <span class="title">Lapangan / Canvassing</span>
            <div class="val" id="kpiCanvassing">0</div>
          </div>
        </div>
        <div class="kss-card">
          <div class="kss-icon red"><i class="fa-solid fa-user-check"></i></div>
          <div class="kss-info">
            <span class="title">Kunjungan Prospek</span>
            <div class="val" id="kpiProspek">0</div>
          </div>
        </div>
      </div>

      <!-- MAP LAYOUT GRID -->
      <div class="map-layout">
        <!-- MAP AREA -->
        <div class="map-card">
          <!-- Google Maps Layer Control Header -->
          <div class="gmaps-header-bar">
            <div class="gmaps-title">
              <i class="fa-solid fa-map" style="color:#4285F4;"></i> Google Maps
            </div>
            <button id="btnLayerRoadmap" class="map-layer-btn active" onclick="switchMapLayer('roadmap')">Peta Google</button>
            <button id="btnLayerSatellite" class="map-layer-btn" onclick="switchMapLayer('satellite')">Satelit</button>
            <button id="btnLayerTerrain" class="map-layer-btn" onclick="switchMapLayer('terrain')">Medan</button>
            <div class="live-tracker-indicator" id="liveTrackerIndicator">
              <span class="lt-pulse"></span> <span class="lt-text">Auto-Tracking Live</span>
            </div>
            <button class="btn-recenter-office" onclick="recenterToOffice()" title="Pusatkan ke Kantor Tunas Toyota Kiara Condong">
              <i class="fa-solid fa-building" style="color:#cc1426;"></i> Kantor Kircon
            </button>
          </div>

          <div id="visitMap"></div>
        </div>

        <!-- SIDEBAR PANEL LIST & FILTER (NEW ULTRA-STYLED) -->
        <div class="map-sidebar-card">
          <h3 class="filter-section-title">
            <div class="title-left">
              <span class="title-icon-badge"><i class="fa-solid fa-sliders"></i></span>
              <span>Filter & Pencarian</span>
            </div>
            <span class="sales-counter-pill" id="salesCounterBadge">Memuat...</span>
          </h3>

          <div class="filter-status-toggle">
            <button id="btnFilterOnlineOnly" class="filter-pill-btn active" onclick="setStatusFilter('online')">
              <span class="pill-dot-live"></span> <span>Hanya Sales Online</span>
            </button>
            <button id="btnFilterAllStatus" class="filter-pill-btn" onclick="setStatusFilter('all')">
              <i class="fa-solid fa-users"></i> <span>Semua Sales</span>
            </button>
          </div>

          <div class="map-search-wrap">
            <i class="fa-solid fa-magnifying-glass search-icon"></i>
            <input type="text" id="inputSearchMap" class="input-search-styled" placeholder="Cari nama sales atau lokasi..." onkeyup="applyMapFilter()" />
          </div>

          <div class="filter-grid">
            <select id="selectFilterSpv" class="select-dropdown-styled" onchange="applyMapFilter()">
              <option value="Semua">Semua SPV</option>
            </select>

            <select id="selectFilterJenis" class="select-dropdown-styled" onchange="applyMapFilter()">
              <option value="Semua">Semua Jenis</option>
              <option value="Pameran Display">Pameran</option>
              <option value="Kunjungan Prospek">Prospek</option>
              <option value="Canvassing Wilayah">Canvassing</option>
              <option value="Test Drive Customer">Test Drive</option>
            </select>
          </div>

          <div class="map-list-scroll" id="checkinListContainer">
            <p class="loading-state"><i class="fa-solid fa-spinner fa-spin"></i> Memuat titik Google Maps...</p>
          </div>
        </div>
      </div>
          </div>
      <!-- END OF TAB 1: sectionMapTab -->

      <!-- TAB 2: AI MARKET POTENCY & 8 KECAMATAN EVOLVE SECTION -->
      <div id="sectionAiMarketTab" class="peta-view-panel" style="display:none;">
        <!-- Hero Problem & Strategy Alert (Slide 7) -->
        <div class="evolve-hero-banner">
          <div class="ehb-grid">
            <div>
              <div class="ehb-title">
                <i class="fa-solid fa-bullseye" style="color:#fbbf24;"></i> AI Polreg Market Opportunity Matrix (EVOLVE 2026)
              </div>
              <p class="ehb-sub">
                Akselerasi pangsa pasar Toyota di wilayah berpenetrasi rendah melalui rekomendasi model presisi berbasis AI Polreg, profiling demografi kecamatan, dan strategi kontra-kompetitor terarah.
              </p>
              <div class="ehb-stat-pills">
                <div class="ehb-stat-pill">
                  <span class="lbl">Rasio FOA Cabang</span>
                  <span class="val">53%</span> <span class="gap">vs Target 55% (-2%)</span>
                </div>
                <div class="ehb-stat-pill">
                  <span class="lbl">Kontribusi DB &amp; Pameran</span>
                  <span class="val">14%</span> <span class="gap">vs Target 25% (-11%)</span>
                </div>
                <div class="ehb-stat-pill">
                  <span class="lbl">Fokus Penetrasi</span>
                  <span class="val">8 Kecamatan</span> <span style="font-size:10px; color:#a7f3d0; font-weight:800; margin-left:4px;">Low Toyota Share</span>
                </div>
              </div>
            </div>

            <div class="ehb-drop-card">
              <h4><i class="fa-solid fa-triangle-exclamation"></i> Funneling Drop Prevention Alert:</h4>
              <p>
                Analisis Kaizen menunjukkan <strong>Drop 30%</strong> dari Prospek Database ke Hot Prospect, dan <strong>Drop 10%</strong> dari Pameran ke SPK. Penugasan pameran terarah &amp; respon follow-up &lt;15 menit wajib diterapkan oleh seluruh wiraniaga.
              </p>
            </div>
          </div>
        </div>

        <!-- Filter Controls -->
        <div class="evolve-filter-strip">
          <div class="efs-group">
            <span style="font-size:12px; font-weight:800; color:#475569;"><i class="fa-solid fa-filter"></i> Filter Wilayah:</span>
            <select id="filterUrgency" class="efs-select" onchange="renderEvolveDistricts()">
              <option value="Semua">Semua Urgensi</option>
              <option value="Immediate Action">Immediate Action (6 Kecamatan)</option>
              <option value="High Priority">High Priority (2 Kecamatan)</option>
            </select>
            <select id="filterModel" class="efs-select" onchange="renderEvolveDistricts()">
              <option value="Semua">Semua Model Fokus</option>
              <option value="Veloz Hybrid">Veloz Hybrid (LMPV)</option>
              <option value="Yaris Cross">Yaris Cross (SUV)</option>
              <option value="Hilux Rangga">Hilux Rangga (Komersial)</option>
              <option value="Calya">Calya (LCGC)</option>
              <option value="Alphard HEV">Alphard HEV (Luxury)</option>
            </select>
          </div>
          <div class="efs-group">
            <input type="text" id="searchDistrict" class="efs-search" placeholder="Cari kecamatan / kompetitor..." onkeyup="renderEvolveDistricts()" />
          </div>
        </div>

        <!-- 8 Kecamatan Cards Grid -->
        <div class="district-cards-grid" id="districtGridContainer">
          <!-- Populated dynamically via kacab_evolve_market.js -->
        </div>

        <!-- Section Penugasan Aktif -->
        <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:16px; padding:18px 20px; margin-bottom:20px; box-shadow:0 4px 16px rgba(0,0,0,0.02);">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:10px;">
            <div style="display:flex; align-items:center; gap:8px;">
              <span style="width:32px; height:32px; border-radius:8px; background:#fef2f2; color:#cc1426; display:flex; align-items:center; justify-content:center; font-size:14px;">
                <i class="fa-solid fa-bullhorn"></i>
              </span>
              <div>
                <h4 style="font-size:14.5px; font-weight:900; color:#0f172a; margin:0;">Surat Perintah Pameran &amp; Canvassing Wilayah (Live)</h4>
                <p style="font-size:11.5px; color:#64748b; margin:2px 0 0;">Monitoring instruksi Kepala Cabang ke Supervisor untuk penetrasi kecamatan sasaran</p>
              </div>
            </div>
          </div>
          <div id="assignedExhibitionsList">
            <!-- Populated via JS -->
          </div>
        </div>
      </div>
      <!-- END OF TAB 2: sectionAiMarketTab -->

      <!-- TAB 3: FUNNELING ACCELERATION TRACKER SECTION (Slide 15) -->
      <div id="sectionFunnelTab" class="peta-view-panel" style="display:none;">
        <div class="funnel-container-card">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:14px; border-bottom:1px solid #f1f5f9; padding-bottom:16px;">
            <div>
              <span style="font-size:11px; font-weight:900; color:#cc1426; text-transform:uppercase; letter-spacing:0.8px;">TARGET FUNNELING EVOLVE 2026</span>
              <h3 style="font-size:18px; font-weight:900; color:#0f172a; margin:4px 0 0;">Funneling Result Exhibition &amp; Database Acceleration</h3>
              <p style="font-size:12px; color:#64748b; margin:3px 0 0;">Target konversi cabang Kiaracondong: 456 Prospek ➔ 275 Hot Prospek ➔ 110 SPK ➔ 83 DO</p>
            </div>
            <div style="background:#fef2f2; border:1px solid #fecaca; border-radius:12px; padding:8px 14px; text-align:right;">
              <span style="font-size:10.5px; color:#991b1b; font-weight:800; display:block;">TARGET KONTRIBUSI GABUNGAN</span>
              <span style="font-size:18px; font-weight:900; color:#cc1426;">25% <span style="font-size:12px; font-weight:700; color:#64748b;">(Saat Ini 14%)</span></span>
            </div>
          </div>

          <!-- 4 Funnel Stages Visual -->
          <div class="funnel-stages-wrap">
            <div class="funnel-stage-box fsb-stage-1">
              <div class="fsb-icon"><i class="fa-solid fa-users"></i></div>
              <div class="fsb-title">1. Prospek Masuk</div>
              <div class="fsb-val" id="funnelValProspek">456</div>
              <div class="fsb-ratio">Base 100% Leads (DB &amp; Pameran)</div>
            </div>

            <div class="funnel-stage-box fsb-stage-2">
              <div class="fsb-icon"><i class="fa-solid fa-fire-flame-curved"></i></div>
              <div class="fsb-title">2. Hot Prospect</div>
              <div class="fsb-val" id="funnelValHot">275</div>
              <div class="fsb-ratio">Target Rasio Konversi <strong>60.3%</strong></div>
            </div>

            <div class="funnel-stage-box fsb-stage-3">
              <div class="fsb-icon"><i class="fa-solid fa-file-signature"></i></div>
              <div class="fsb-title">3. SPK (Pesanan)</div>
              <div class="fsb-val" id="funnelValSpk">110</div>
              <div class="fsb-ratio">Target Rasio Konversi <strong>40.0%</strong></div>
            </div>

            <div class="funnel-stage-box fsb-stage-4">
              <div class="fsb-icon"><i class="fa-solid fa-truck-ramp-box"></i></div>
              <div class="fsb-title">4. Delivery Order (DO)</div>
              <div class="fsb-val" id="funnelValDo">83</div>
              <div class="fsb-ratio">Target Rasio Konversi <strong>75.5%</strong></div>
            </div>
          </div>

          <!-- 4 Pillars of Evolve -->
          <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:14px; padding:16px; margin-top:20px;">
            <h4 style="font-size:13px; font-weight:900; color:#1e293b; margin:0 0 12px 0;">
              <i class="fa-solid fa-shield-halved" style="color:#eb0a1e;"></i> 4 Pilar Solusi EVOLVE 2026 Mencegah Drop Funneling:
            </h4>
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(230px, 1fr)); gap:12px;">
              <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:10px; padding:12px;">
                <div style="font-size:12px; font-weight:800; color:#0f172a; margin-bottom:4px;">
                  <i class="fa-solid fa-clock-rotate-left" style="color:#0284c7;"></i> SLA Respon &lt; 15 Menit
                </div>
                <div style="font-size:11px; color:#64748b; line-height:1.4;">
                  Database prospek CRM wajib dihubungi maksimal 15 menit pertama untuk mencegah customer berpindah ke dealer/merek lain.
                </div>
              </div>
              <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:10px; padding:12px;">
                <div style="font-size:12px; font-weight:800; color:#0f172a; margin-bottom:4px;">
                  <i class="fa-solid fa-calculator" style="color:#10b981;"></i> Fast Digital SPH &amp; Hitung Kredit
                </div>
                <div style="font-size:11px; color:#64748b; line-height:1.4;">
                  Simulasi kredit &amp; SPH diterbitkan langsung di booth pameran tanpa menunggu customer pulang.
                </div>
              </div>
              <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:10px; padding:12px;">
                <div style="font-size:12px; font-weight:800; color:#0f172a; margin-bottom:4px;">
                  <i class="fa-solid fa-car-side" style="color:#f59e0b;"></i> On-Site Test Drive Ready
                </div>
                <div style="font-size:11px; color:#64748b; line-height:1.4;">
                  Pameran kecamatan wajib didampingi unit test drive (Veloz Hybrid / Yaris Cross) untuk mendongkrak minat beli instan.
                </div>
              </div>
              <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:10px; padding:12px;">
                <div style="font-size:12px; font-weight:800; color:#0f172a; margin-bottom:4px;">
                  <i class="fa-solid fa-magnifying-glass-chart" style="color:#8b5cf6;"></i> Profiling Karakter Kecamatan
                </div>
                <div style="font-size:11px; color:#64748b; line-height:1.4;">
                  Model display disesuaikan dengan battle-card kompetitor dominan di kecamatan sasaran (tidak seragam).
                </div>
              </div>
            </div>
          </div>

          <!-- Interactive Calculator -->
          <div style="margin-top:20px; background:#eff6ff; border:1px solid #bfdbfe; border-radius:14px; padding:16px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
              <div>
                <h4 style="font-size:13px; font-weight:900; color:#1e3a8a; margin:0;">
                  <i class="fa-solid fa-sliders"></i> Simulator Konversi Prospek ke DO (Kacab Forecasting)
                </h4>
                <p style="font-size:11.5px; color:#3b82f6; margin:2px 0 0;">
                  Masukkan estimasi total prospek dari event pameran / campaign database untuk memproyeksikan perolehan DO
                </p>
              </div>
              <div style="display:flex; align-items:center; gap:8px;">
                <span style="font-size:12px; font-weight:800; color:#1e40af;">Total Prospek:</span>
                <input type="number" id="simProspekInput" value="456" min="10" max="2000" step="10" oninput="updateFunnelSimulation()" style="width:100px; padding:6px 10px; border-radius:8px; border:1.5px solid #93c5fd; font-weight:900; font-size:13px; text-align:center;" />
              </div>
            </div>
          </div>
        </div>
      </div>
      <!-- END OF TAB 3: sectionFunnelTab -->
    </main>
  </div>

  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script src="../custom_alert.js"></script>
  <script src="../js/kacab_global.js"></script>
  <script src="../js/kacab_peta.js?v=20260909_live_v10"></script>

  <script src="../js/pwa-app.js?v=20261021_v20"></script>

  <!-- EVOLVE BATTLE CARD MODAL -->
  <div class="evolve-modal-overlay" id="evolveBattleModal">
    <div class="evolve-modal-box">
      <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #e2e8f0; padding-bottom:14px; margin-bottom:16px;">
        <h3 id="battleModalTitle" style="font-size:16px; font-weight:900; margin:0; color:#0f172a; display:flex; align-items:center; gap:8px;">
          Battle Card Strategi
        </h3>
        <button onclick="closeEvolveModal('evolveBattleModal')" style="border:none; background:#f1f5f9; width:30px; height:30px; border-radius:50%; cursor:pointer; color:#64748b; font-weight:900;">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>
      <div id="battleModalBody">
        <!-- Injected via JS -->
      </div>
    </div>
  </div>

  <!-- EVOLVE ASSIGN EXHIBITION MODAL -->
  <div class="evolve-modal-overlay" id="evolveAssignModal">
    <div class="evolve-modal-box">
      <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #e2e8f0; padding-bottom:14px; margin-bottom:16px;">
        <h3 style="font-size:16px; font-weight:900; margin:0; color:#0f172a; display:flex; align-items:center; gap:8px;">
          <i class="fa-solid fa-calendar-plus" style="color:#cc1426;"></i> Terbitkan Surat Tugas Pameran &amp; Canvassing
        </h3>
        <button onclick="closeEvolveModal('evolveAssignModal')" style="border:none; background:#f1f5f9; width:30px; height:30px; border-radius:50%; cursor:pointer; color:#64748b; font-weight:900;">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>
      <form onsubmit="saveExhibitionAssignment(event)">
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px;">
          <div>
            <label style="font-size:11px; font-weight:800; color:#475569; display:block; margin-bottom:4px;">Kecamatan Sasaran:</label>
            <input type="text" id="assignDistrictInput" class="input-search-styled" style="padding-left:14px;" readonly />
          </div>
          <div>
            <label style="font-size:11px; font-weight:800; color:#475569; display:block; margin-bottom:4px;">Model Fokus Penetrasi:</label>
            <input type="text" id="assignModelInput" class="input-search-styled" style="padding-left:14px;" readonly />
          </div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px;">
          <div>
            <label style="font-size:11px; font-weight:800; color:#475569; display:block; margin-bottom:4px;">Supervisor Penanggung Jawab:</label>
            <select id="assignSpvSelect" class="select-dropdown-styled" style="width:100%;">
              <option value="Semua Tim (All SPV)">Semua Tim (All SPV)</option>
              <option value="ALVIN">Tim Alvin (SPV 1)</option>
              <option value="FERYANTO / RYAN">Tim Feryanto / Ryan (SPV 2)</option>
              <option value="MUHAMMAD CAISARIVA">Tim Riva (SPV 3)</option>
            </select>
          </div>
          <div>
            <label style="font-size:11px; font-weight:800; color:#475569; display:block; margin-bottom:4px;">Tanggal Pelaksanaan:</label>
            <input type="date" id="assignDateInput" class="input-search-styled" style="padding-left:14px;" value="<?= date('Y-m-d') ?>" required />
          </div>
        </div>

        <div style="margin-bottom:12px;">
          <label style="font-size:11px; font-weight:800; color:#475569; display:block; margin-bottom:4px;">Target Prospek (Leads):</label>
          <input type="number" id="assignLeadTarget" class="input-search-styled" style="padding-left:14px;" value="25" min="5" max="200" required />
        </div>

        <div style="margin-bottom:16px;">
          <label style="font-size:11px; font-weight:800; color:#475569; display:block; margin-bottom:4px;">Catatan &amp; Instruksi Khusus Kepala Cabang:</label>
          <textarea id="assignNotesInput" class="input-search-styled" style="padding-left:14px; height:70px; resize:none;" placeholder="Contoh: Fokus ke pengusaha pasar grosir, bawa brosur paket DP ringan & flyer servis T-Care."></textarea>
        </div>

        <div style="display:flex; justify-content:flex-end; gap:8px;">
          <button type="button" onclick="closeEvolveModal('evolveAssignModal')" style="padding:9px 16px; border-radius:10px; border:1px solid #cbd5e1; background:#f8fafc; font-weight:700; cursor:pointer;">Batal</button>
          <button type="submit" style="padding:9px 18px; border-radius:10px; border:none; background:#eb0a1e; color:#f3c96a; font-weight:800; cursor:pointer;">
            <i class="fa-solid fa-paper-plane"></i> Terbitkan Penugasan
          </button>
        </div>
      </form>
    </div>
  </div>

  <script src="../js/kacab_evolve_market.js?v=20261007_v1"></script>
</body>

</html>
