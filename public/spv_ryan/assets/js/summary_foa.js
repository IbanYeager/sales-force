/**
 * SUMMARY PERFORMANCE SPV RYAN & FOCUS OPERATIONAL AREA (FOA)
 * Sumber Data: Sheet "Summary 2026" (GID: 2109739455) & "Summary 2025/2026"
 * Includes: KPI Business Sales, 10 Personel Tim Ryan, 30 Kecamatan FOA, Target 0.5 Unit/bln, & Model Favorit
 */

(function () {
  'use strict';

  const FOA_8_KEYS = [
    'ANDIR', 'ANTAPANI', 'ARCAMANIK', 'BOJONGLOA KIDUL',
    'BUAH BATU', 'CIDADAP', 'KIARACONDONG', 'UJUNG BERUNG', 'UJUNGBERUNG'
  ];

  let summaryData = null;
  let summaryRyanData = null;
  let ryan30KecData = null;
  let foaModelsData = null;

  let currentYear = 'ryan'; // Fokus data Tim SPV Ryan
  let ryanKpiYear = '2026'; // '2026', '2025'
  let ryanDistSearch = '';

  let sumDistFilter = 'all30'; // 'all30', 'foa8', 'other22'
  let sumDistSearch = '';

  let foaActiveFilter = 'foa8'; // 'foa8', 'all30', 'other22'
  let foaSearchTerm = '';
  let foaViewMode = 'grid'; // 'grid', 'table'

  let eventsInitialized = false;

  async function loadSummaryData() {
    try {
      const ts = Date.now();
      const [resSummary, resRyan, resRyan30, resModels] = await Promise.all([
        fetch('data/branch_summary_foa.json?v=' + ts),
        fetch('data/summary_spv_ryan.json?v=' + ts),
        fetch('data/districts_monthly_sales_30.json?v=' + ts),
        fetch('data/foa_district_models.json?v=' + ts)
      ]);

      if (resSummary.ok) summaryData = await resSummary.json();
      if (resRyan.ok) summaryRyanData = await resRyan.json();
      if (resRyan30.ok) ryan30KecData = await resRyan30.json();
      if (resModels.ok) foaModelsData = await resModels.json();

      renderSummaryView();
      renderFoaModelsExplorer();
    } catch (e) {
      console.warn('Gagal memuat data summary & FOA Tim SPV Ryan:', e);
    }
  }

  function renderSummaryView() {
    // 1. Update Summary View Switcher Pills
    document.querySelectorAll('.summary-year-pill').forEach(btn => {
      const yr = btn.getAttribute('data-year');
      if (yr === currentYear) {
        btn.classList.add('active');
        if (yr === 'ryan') {
          btn.style.background = '#2563eb';
          btn.style.borderColor = '#2563eb';
          btn.style.color = '#ffffff';
          btn.style.fontWeight = '800';
          btn.style.boxShadow = '0 2px 4px rgba(37,99,235,0.25)';
        } else {
          btn.style.background = '#0f172a';
          btn.style.borderColor = '#0f172a';
          btn.style.color = '#ffffff';
          btn.style.fontWeight = '800';
          btn.style.boxShadow = 'none';
        }
      } else {
        btn.classList.remove('active');
        btn.style.background = '#f8fafc';
        btn.style.color = '#475569';
        btn.style.borderColor = '#cbd5e1';
        btn.style.fontWeight = '700';
        btn.style.boxShadow = 'none';
      }
    });

    const viewRyanEl = document.getElementById('view-summary-ryan');
    const viewCabangEl = document.getElementById('view-summary-cabang');
    const badgeYearSync = document.getElementById('sum-filter-sync-badge');
    const subTitle = document.getElementById('sum-header-subtitle');
    const sumSheetBtn = document.getElementById('sum-btn-sheet-link');

    // Selalu tampilkan data Tim SPV Ryan, dengan link spreadsheet ke Summary 2026 (gid=2109739455)
    if (viewRyanEl) viewRyanEl.style.display = 'block';
    if (viewCabangEl) viewCabangEl.style.display = 'none';
    if (badgeYearSync) {
      badgeYearSync.innerHTML = '<i class="fa-solid fa-user-tie" style="color: #2563eb;"></i> Data Khusus Tim SPV Ryan (Feryanto)';
    }
    if (subTitle) {
      subTitle.textContent = 'Pencapaian KPI & Focus Operational Area (FOA) khusus Tim SPV Ryan (Feryanto) — Referensi Sheet Summary 2026';
    }
    if (sumSheetBtn) {
      sumSheetBtn.href = 'https://docs.google.com/spreadsheets/d/1fvam5FfR1AIKKmv68RGf0dKy2lNpUv-dWc7sbqAe4k4/edit#gid=2109739455';
      sumSheetBtn.title = 'Buka Sheet Summary 2026 di Google Sheets';
    }
    renderRyanView();

    // Render Table 3: Monitoring Kecamatan FOA
    renderDistrictsTable();
  }

  function renderRyanView() {
    if (!summaryRyanData) return;

    // Toggle button styling for KPI Business Sales (2026 vs 2025)
    const btnKpi26 = document.getElementById('btn-ryan-kpi-2026');
    const btnKpi25 = document.getElementById('btn-ryan-kpi-2025');
    [
      { btn: btnKpi26, active: ryanKpiYear === '2026' },
      { btn: btnKpi25, active: ryanKpiYear === '2025' }
    ].forEach(item => {
      if (!item.btn) return;
      if (item.active) {
        item.btn.classList.add('active');
        item.btn.style.background = '#2563eb';
        item.btn.style.borderColor = '#2563eb';
        item.btn.style.color = '#ffffff';
      } else {
        item.btn.classList.remove('active');
        item.btn.style.background = '#f8fafc';
        item.btn.style.borderColor = '#cbd5e1';
        item.btn.style.color = '#64748b';
      }
    });

    // 1. Live stats override from Dashboard SPV Ryan (synced through Nov/Dec)
    const liveStats = window.RYAN_SUMMARY_STATS || null;
    if (liveStats && liveStats.ryanRs > 0) {
      const elRs = document.getElementById('ryan-kpi-rs');
      const elRsTgt = document.getElementById('ryan-kpi-rs-target');
      const elRsSub = document.getElementById('ryan-kpi-rs-sub');
      const elFoa = document.getElementById('ryan-kpi-foa-units');
      const elFoaShare = document.getElementById('ryan-kpi-foa-share');
      const elFoaSub = document.getElementById('ryan-kpi-foa-sub');
      const elFoaRatio = document.getElementById('ryan-kpi-foa-ratio');
      const elFoaRatioSub = document.getElementById('ryan-kpi-foa-ratio-sub');
      const cabRsTgt = liveStats.cabangRsTarget || (summaryData && summaryData.summary2026 && summaryData.summary2026.kpis && summaryData.summary2026.kpis.rsTarget) || 711;
      const cabFoaTgt = liveStats.cabangFoaTarget || (summaryData && summaryData.summary2026 && summaryData.summary2026.kpis && summaryData.summary2026.kpis.targetFoaUnits) || 556;
      if (elRs) elRs.textContent = liveStats.ryanRs;
      if (elRsTgt) elRsTgt.textContent = `Unit / Target ${liveStats.ryanRsTarget || 299}`;
      if (elRsSub) {
        const diffCab = liveStats.cabangRs - cabRsTgt;
        elRsSub.innerHTML = `<i class="fa-solid fa-circle-check"></i> Cabang ${liveStats.cabangRs} / Target ${cabRsTgt} (${diffCab >= 0 ? '+' : ''}${diffCab})`;
      }
      if (elFoa) elFoa.textContent = liveStats.ryanFoa;
      if (elFoaShare) elFoaShare.textContent = `Unit (${liveStats.ryanShareFoa}% Share)`;
      if (elFoaSub) elFoaSub.innerHTML = `<i class="fa-solid fa-map-pin"></i> Dari Total ${liveStats.cabangFoa} Unit FOA Cabang`;
      if (elFoaRatio) elFoaRatio.textContent = `${liveStats.ryanFoaRatio}%`;
      if (elFoaRatioSub) {
        const diffRatio = liveStats.ryanFoaRatio - 64;
        elFoaRatioSub.innerHTML = `<i class="fa-solid fa-bullseye"></i> Target Rasio FOA: 64% (${diffRatio >= 0 ? '+' : ''}${diffRatio}%)`;
      }
    }

    // 1b. Render KPI Business Sales Table (#tbody-ryan-kpi)
    const tbodyKpi = document.getElementById('tbody-ryan-kpi');
    let kpiRows = ryanKpiYear === '2025' ? (summaryRyanData.kpi2025 || []) : (summaryRyanData.kpi2026 || []);
    if (ryanKpiYear === '2026' && liveStats && liveStats.ryanRs > 0) {
      const cabRsTgt = liveStats.cabangRsTarget || (summaryData && summaryData.summary2026 && summaryData.summary2026.kpis && summaryData.summary2026.kpis.rsTarget) || 711;
      const cabFoaTgt = liveStats.cabangFoaTarget || (summaryData && summaryData.summary2026 && summaryData.summary2026.kpis && summaryData.summary2026.kpis.targetFoaUnits) || 556;
      kpiRows = kpiRows.map(row => {
        if (row.kpi === 'RS (Outlet Sales Area)') {
          const diff = liveStats.cabangRs - cabRsTgt;
          return { ...row, target: String(cabRsTgt), actual: String(liveStats.cabangRs), gap: `${diff >= 0 ? '+' : ''}${diff} unit`, actRyan: `${liveStats.ryanRs} unit` };
        }
        if (row.kpi === 'Ratio Sales in FOA') {
          const diff = liveStats.cabangFoaRatio - 64;
          const ryanFoaShareVal = liveStats.ryanShareFoa !== undefined ? liveStats.ryanShareFoa : 48;
          return { ...row, actual: `${liveStats.cabangFoaRatio}%`, gap: `${diff >= 0 ? '+' : ''}${diff}%`, actRyan: `${ryanFoaShareVal}%` };
        }
        if (row.kpi === 'Sales in FOA') {
          const diff = liveStats.cabangFoa - cabFoaTgt;
          return { ...row, target: String(cabFoaTgt), actual: String(liveStats.cabangFoa), gap: `${diff >= 0 ? '+' : ''}${diff} unit`, actRyan: `${liveStats.ryanFoa} unit` };
        }
        return row;
      });
    }
    if (tbodyKpi) {
      tbodyKpi.innerHTML = kpiRows.map((row, idx) => {
        const bg = idx % 2 === 1 ? 'background: #f8fafc;' : '';
        const isNegativeGap = (row.gap || '').trim().startsWith('-');
        const gapStyle = isNegativeGap
          ? 'color: #dc2626; font-weight: 800;'
          : 'color: #059669; font-weight: 800;';
        const isOk = (row.eva || '').trim().toUpperCase() === 'O';
        const evaBadge = isOk
          ? '<span style="background: #dcfce7; color: #15803d; border: 1px solid #86efac; font-weight: 800; font-size: 11px; padding: 2px 8px; border-radius: 12px; display: inline-flex; align-items: center; gap: 3px;"><i class="fa-solid fa-circle-check"></i> O</span>'
          : `<span style="background: #fee2e2; color: #b91c1c; border: 1px solid #fecaca; font-weight: 800; font-size: 11px; padding: 2px 8px; border-radius: 12px;">${row.eva || '-'}</span>`;

        return `
          <tr style="${bg}">
            <td style="font-weight: 800; color: #0f172a;">${row.kpi}</td>
            <td class="numeric" style="font-weight: 700; color: #64748b;">${row.target}</td>
            <td class="numeric" style="font-weight: 800; color: #1d4ed8; background: #eff6ff;">${row.actual}</td>
            <td class="numeric" style="${gapStyle}">${row.gap}</td>
            <td class="numeric" style="font-weight: 800; color: #15803d; background: #f0fdf4;">${row.actRyan}</td>
            <td style="text-align: center;">${evaBadge}</td>
          </tr>
        `;
      }).join('');
    }

    // 2. Render Team Sales Table (#tbody-ryan-team)
    const tbodyTeam = document.getElementById('tbody-ryan-team');
    const teamRows = summaryRyanData.teamSales || [];
    if (tbodyTeam) {
      tbodyTeam.innerHTML = teamRows.map((member, idx) => {
        const bg = idx % 2 === 1 ? 'background: #f8fafc;' : '';
        const st = (member.status || '').toLowerCase();
        let roleBadge = 'background: #f1f5f9; color: #475569; border: 1px solid #cbd5e1;';
        if (st.includes('senior')) {
          roleBadge = 'background: #fef3c7; color: #92400e; border: 1px solid #fde68a; font-weight: 800;';
        } else if (st.includes('sales executive') && !st.includes('junior')) {
          roleBadge = 'background: #dbeafe; color: #1d4ed8; border: 1px solid #bfdbfe; font-weight: 700;';
        } else if (st.includes('junior')) {
          roleBadge = 'background: #dcfce7; color: #15803d; border: 1px solid #bbf7d0; font-weight: 700;';
        } else if (st.includes('trainee')) {
          roleBadge = 'background: #faf5ff; color: #7e22ce; border: 1px solid #e9d5ff; font-weight: 700;';
        }

        return `
          <tr style="${bg}">
            <td style="text-align: center; font-weight: 700; color: #64748b;">${idx + 1}</td>
            <td style="font-weight: 800; color: #0f172a;">
              <i class="fa-solid fa-user-tie" style="color: #7c3aed; margin-right: 6px;"></i>${member.name}
            </td>
            <td>
              <span style="font-size: 11px; padding: 2px 9px; border-radius: 12px; ${roleBadge}">${member.status}</span>
            </td>
          </tr>
        `;
      }).join('');
    }

    // 3. Render 30 Kecamatan vs Kircon Table (#tbody-ryan-districts)
    const tbodyDist = document.getElementById('tbody-ryan-districts');
    let distList = summaryRyanData.districts || [];
    const live30 = (window.DistrictsMonthlyChart && typeof window.DistrictsMonthlyChart.getDataset === 'function')
      ? window.DistrictsMonthlyChart.getDataset()
      : ryan30KecData;
    const sumDistMap = {};
    if (summaryData && summaryData.summary2026 && Array.isArray(summaryData.summary2026.districts)) {
      summaryData.summary2026.districts.forEach(kd => {
        const k = (kd.kecamatan || '').replace(/^KEC\.\s*/i, '').replace(/\s+/g, '').trim().toUpperCase();
        sumDistMap[k] = kd.rs2026;
      });
    }
    if (live30 && Array.isArray(live30.districts) && live30.districts.length >= 25) {
      distList = distList.map(d => {
        const keyNorm = (d.name || '').replace(/^KEC\.\s*/i, '').replace(/\s+/g, '').trim().toUpperCase();
        const liveMatch = live30.districts.find(ld => (ld.name || '').replace(/^KEC\.\s*/i, '').replace(/\s+/g, '').trim().toUpperCase() === keyNorm);
        const ryanVal = liveMatch ? liveMatch.total : d.ryan;
        const kirVal = sumDistMap[keyNorm] !== undefined ? sumDistMap[keyNorm] : d.kircon;
        const pctVal = kirVal > 0 ? Math.round((ryanVal / kirVal) * 100) : 0;
        return { ...d, kircon: kirVal, ryan: ryanVal, pct: pctVal };
      });
    }
    const totalKirDist = distList.reduce((s, d) => s + (Number(d.kircon) || 0), 0);
    const totalRyanDist = distList.reduce((s, d) => s + (Number(d.ryan) || 0), 0);
    const totalPctDist = totalKirDist > 0 ? Math.round((totalRyanDist / totalKirDist) * 100) : 0;
    const badgeDist = document.getElementById('ryan-districts-summary-badge');
    const tfKir = document.getElementById('tfoot-ryan-districts-kircon');
    const tfRy = document.getElementById('tfoot-ryan-districts-ryan');
    const tfPct = document.getElementById('tfoot-ryan-districts-pct');
    const tfBar = document.getElementById('tfoot-ryan-districts-bar');
    if (badgeDist) badgeDist.innerHTML = `<i class="fa-solid fa-trophy"></i> Total FOA: Cabang ${totalKirDist} Unit &bull; Tim Ryan ${totalRyanDist} Unit (${totalPctDist}%)`;
    if (tfKir) tfKir.textContent = `${totalKirDist} Unit`;
    if (tfRy) tfRy.textContent = `${totalRyanDist} Unit`;
    if (tfPct) tfPct.textContent = `${totalPctDist}%`;
    if (tfBar) tfBar.style.width = `${Math.min(100, totalPctDist)}%`;

    if (ryanDistSearch.trim()) {
      const q = ryanDistSearch.toLowerCase().trim();
      distList = distList.filter(d => d.name.toLowerCase().includes(q));
    }

    if (tbodyDist) {
      if (distList.length === 0) {
        tbodyDist.innerHTML = `<tr><td colspan="6" style="text-align: center; padding: 24px; color: #94a3b8;">Tidak ditemukan kecamatan yang cocok dengan pencarian "${ryanDistSearch}".</td></tr>`;
      } else {
        tbodyDist.innerHTML = distList.map((d, idx) => {
          const cleanName = d.name.replace(/^KEC\.\s*/i, '').trim().toUpperCase();
          const isFoa = FOA_8_KEYS.some(f => cleanName.includes(f));
          const rowBg = isFoa ? 'background: #fffbeb; border-left: 4px solid #f59e0b;' : (idx % 2 === 1 ? 'background: #f8fafc;' : '');
          const sharePct = Math.min(100, parseFloat(d.pct) || 0);
          const barColor = sharePct >= 50 ? '#16a34a' : (sharePct >= 30 ? '#2563eb' : '#d97706');
          const foaStar = isFoa
            ? '<i class="fa-solid fa-star" style="color: #d97706; margin-right: 5px;" title="8 Fokus FOA Utama"></i>'
            : '<i class="fa-solid fa-location-dot" style="color: #94a3b8; margin-right: 6px;"></i>';
          const foaTag = isFoa
            ? '<span style="margin-left: 6px; font-size: 9.5px; font-weight: 800; padding: 1px 6px; border-radius: 4px; background: #fef3c7; color: #92400e; border: 1px solid #fde68a;">8 FOA</span>'
            : '';

          return `
            <tr style="${rowBg}">
              <td style="text-align: center; font-weight: 700; color: #64748b;">${idx + 1}</td>
              <td style="font-weight: ${isFoa ? '800' : '700'}; color: #0f172a;">${foaStar}${d.name}${foaTag}</td>
              <td class="numeric" style="font-weight: 700; color: #1d4ed8; background: #eff6ff;">${d.kircon} Unit</td>
              <td class="numeric" style="font-weight: 800; color: #15803d; background: #f0fdf4;">${d.ryan} Unit</td>
              <td style="text-align: center;">
                <span style="font-weight: 800; font-size: 11.5px; padding: 2px 8px; border-radius: 6px; background: ${sharePct >= 50 ? '#ecfdf5' : '#eff6ff'}; color: ${barColor};">${d.pct}%</span>
              </td>
              <td>
                <div style="display: flex; align-items: center; gap: 8px;">
                  <div style="flex: 1; background: #e2e8f0; height: 7px; border-radius: 4px; overflow: hidden;">
                    <div style="width: ${sharePct}%; height: 100%; background: ${barColor}; border-radius: 4px;"></div>
                  </div>
                </div>
              </td>
            </tr>
          `;
        }).join('');
      }
    }
  }

  function renderCabangTables() {
    if (!summaryData) return;
    const data = currentYear === '2025' ? summaryData.summary2025 : summaryData.summary2026;
    if (!data) return;

    const kpis = data.kpis;
    const elRsTotal = document.getElementById('sum-kpi-rs-total');
    const elRsTarget = document.getElementById('sum-kpi-rs-target');
    const elAchv = document.getElementById('sum-kpi-achv');
    const elFoaPen = document.getElementById('sum-kpi-foa');

    if (elRsTotal) elRsTotal.textContent = kpis.rsTotal.toLocaleString('id-ID');
    if (elRsTarget) elRsTarget.textContent = kpis.rsTarget.toLocaleString('id-ID');

    const achvPct = kpis.rsTarget > 0 ? ((kpis.rsTotal / kpis.rsTarget) * 100).toFixed(1) : '100.0';
    if (elAchv) {
      elAchv.textContent = `${achvPct}%`;
      elAchv.style.color = parseFloat(achvPct) >= 100 ? '#15803d' : '#dc2626';
    }

    if (elFoaPen) {
      elFoaPen.textContent = `${kpis.actualFoaUnits} Unit (${kpis.actualFoaPercent.toFixed(1)}%)`;
    }

    // Render Table 1 (5 columns in SPV Ryan HTML: Sumber Prospek | Target | Aktual RS | % Achv | Ryan)
    const tbodyRS = document.getElementById('tbody-sum-rs');
    if (tbodyRS) {
      tbodyRS.innerHTML = (data.sourcesRS || []).map((s, idx) => {
        const isTotal = s.kpi.toUpperCase() === 'RS';
        const rowStyle = isTotal
          ? 'background: #f1f5f9; font-weight: 800; border-top: 2px solid #cbd5e1;'
          : (idx % 2 === 1 ? 'background: #f8fafc;' : '');

        const achv = s.targetCabang > 0 ? ((s.actualRS / s.targetCabang) * 100).toFixed(1) : (s.actualRS > 0 ? '100.0' : '0.0');
        const badgeStyle = parseFloat(achv) >= 100
          ? 'background: #ecfdf5; color: #047857; font-weight: 800; padding: 2px 7px; border-radius: 5px;'
          : 'background: #fee2e2; color: #b91c1c; font-weight: 800; padding: 2px 7px; border-radius: 5px;';

        return `
          <tr style="${rowStyle}">
            <td style="font-weight: 800; color: #0f172a;">${s.kpi}</td>
            <td class="numeric" style="font-weight: 700; color: #475569;">${s.targetCabang > 0 ? s.targetCabang.toLocaleString('id-ID') : '-'}</td>
            <td class="numeric" style="font-weight: 800; color: #1d4ed8; background: #eff6ff;">${s.actualRS.toLocaleString('id-ID')}</td>
            <td style="text-align: center;"><span style="${badgeStyle}">${achv}%</span></td>
            <td class="numeric" style="color: #6d28d9; font-weight: 800; background: #faf5ff;">${(s.actualRyan || 0).toLocaleString('id-ID')}</td>
          </tr>
        `;
      }).join('');
    }

    // Render Table 2 (5 columns in SPV Ryan HTML: Sumber Prospek | Target FOA | Aktual FOA | % Achv | Ryan)
    const tbodyFOA = document.getElementById('tbody-sum-foa');
    if (tbodyFOA) {
      tbodyFOA.innerHTML = (data.sourcesFOA || []).map((s, idx) => {
        const isTotal = s.kpi.toUpperCase() === 'RS';
        const rowStyle = isTotal
          ? 'background: #f1f5f9; font-weight: 800; border-top: 2px solid #cbd5e1;'
          : (idx % 2 === 1 ? 'background: #f8fafc;' : '');

        const achv = s.targetFoa > 0 ? ((s.actualFoa / s.targetFoa) * 100).toFixed(1) : (s.actualFoa > 0 ? '100.0' : '0.0');
        const badgeStyle = parseFloat(achv) >= 100
          ? 'background: #ecfdf5; color: #047857; font-weight: 800; padding: 2px 7px; border-radius: 5px;'
          : 'background: #fee2e2; color: #b91c1c; font-weight: 800; padding: 2px 7px; border-radius: 5px;';

        return `
          <tr style="${rowStyle}">
            <td style="font-weight: 800; color: #0f172a;">${s.kpi}</td>
            <td class="numeric" style="font-weight: 700; color: #475569;">${s.targetFoa > 0 ? s.targetFoa.toLocaleString('id-ID') : '-'}</td>
            <td class="numeric" style="font-weight: 800; color: #0891b2; background: #ecfeff;">${s.actualFoa.toLocaleString('id-ID')}</td>
            <td style="text-align: center;"><span style="${badgeStyle}">${achv}%</span></td>
            <td class="numeric" style="color: #6d28d9; font-weight: 800; background: #faf5ff;">${(s.actualRyan || 0).toLocaleString('id-ID')}</td>
          </tr>
        `;
      }).join('');
    }
  }

  function renderDistrictsTable() {
    const thead = document.getElementById('thead-sum-districts');
    const tbody = document.getElementById('tbody-sum-districts');
    const tfoot = document.getElementById('tfoot-sum-districts');
    const titleText = document.getElementById('sum-districts-title-text');
    const subtitle = document.getElementById('sum-districts-subtitle');
    const badge = document.getElementById('sum-districts-badge');

    // Update filter buttons styling
    document.querySelectorAll('.sum-dist-filter-btn').forEach(btn => {
      const f = btn.getAttribute('data-filter');
      if (f === sumDistFilter) {
        btn.classList.add('active');
        btn.style.background = f === 'foa8' ? '#d97706' : '#0f172a';
        btn.style.color = '#ffffff';
        btn.style.borderColor = f === 'foa8' ? '#d97706' : '#0f172a';
        btn.style.fontWeight = '800';
      } else {
        btn.classList.remove('active');
        btn.style.background = '#ffffff';
        btn.style.color = '#334155';
        btn.style.borderColor = '#cbd5e1';
        btn.style.fontWeight = '700';
      }
    });

    // When Summary SPV Ryan is active: use Ryan's 30 kecamatan dataset & Target 0.5 Unit/bln
    const activeRyan30 = (window.DistrictsMonthlyChart && typeof window.DistrictsMonthlyChart.getDataset === 'function' && window.DistrictsMonthlyChart.getDataset()) || ryan30KecData;
    if (currentYear === 'ryan' && activeRyan30 && activeRyan30.districts) {
      const activeMonths = activeRyan30.activeMonths || ((window.RYAN_SUMMARY_STATS && window.RYAN_SUMMARY_STATS.activeMonths) || 11);
      const tgtPerKec = 0.5 * activeMonths;
      const tgtTotal8Foa = 8 * tgtPerKec;
      let list = [...activeRyan30.districts];
      if (sumDistFilter === 'foa8') {
        list = list.filter(d => d.isFoa);
      } else if (sumDistFilter === 'other22') {
        list = list.filter(d => !d.isFoa);
      }
      if (sumDistSearch) {
        const q = sumDistSearch.toLowerCase().trim();
        list = list.filter(d => d.name.toLowerCase().includes(q));
      }

      if (titleText) titleText.textContent = 'MONITORING KINERJA KECAMATAN FOA & KOTA BANDUNG — TIM SPV RYAN (2026)';
      if (subtitle) subtitle.textContent = `Evaluasi realisasi penjualan unit Tim SPV Ryan per kecamatan & 8 fokus FOA (Target Tim Ryan: 0.5 Unit / Bulan = ${tgtPerKec} Unit YTD)`;
      if (badge) {
        badge.className = '';
        badge.style.cssText = 'font-size: 12px; font-weight: 800; background: #ecfdf5; color: #047857; padding: 4px 12px; border-radius: 20px; border: 1px solid #a7f3d0;';
        badge.innerHTML = `<i class="fa-solid fa-bullseye" style="color: #059669;"></i> Realisasi 8 FOA Tim Ryan: ${activeRyan30.foa8Total} Unit / Target ${tgtTotal8Foa} Unit (${activeRyan30.foa8AchvPct}% &bull; Target 0.5 Unit/bln per kec)`;
      }

      if (thead) {
        thead.innerHTML = `
          <tr>
            <th style="width: 45px; text-align: center;">Rank</th>
            <th style="min-width: 170px;">Kecamatan Kota Bandung</th>
            <th style="text-align: center; width: 130px;">Kategori Wilayah</th>
            <th class="numeric" style="background: #f0fdf4; color: #15803d; font-weight: 800; min-width: 110px;">Realisasi Tim Ryan</th>
            <th class="numeric" style="background: #f8fafc; color: #475569; min-width: 110px;">Cabang (KirCon)</th>
            <th class="numeric" style="background: #ecfdf5; color: #166534; font-weight: 800; min-width: 135px; text-align: center;">Target FOA (0.5/bln)</th>
            <th class="numeric" style="min-width: 100px;">Surplus / Gap</th>
            <th style="text-align: center; min-width: 120px;">Status Target</th>
          </tr>
        `;
      }

      if (tbody) {
        if (list.length === 0) {
          tbody.innerHTML = `<tr><td colspan="8" style="text-align: center; padding: 30px; color: #94a3b8;">Tidak ditemukan kecamatan dengan kata kunci "${sumDistSearch}".</td></tr>`;
        } else {
          tbody.innerHTML = list.map((d, idx) => {
            const isFoa = !!d.isFoa;
            const kirconMatch = (summaryRyanData && summaryRyanData.districts || []).find(k =>
              k.name.replace(/^KEC\.\s*/i, '').replace(/\s+/g, '').trim().toUpperCase() === d.name.replace(/^KEC\.\s*/i, '').replace(/\s+/g, '').trim().toUpperCase()
            );
            const kirconVol = kirconMatch ? kirconMatch.kircon : '-';

            const isFoaBadge = isFoa
              ? '<span style="background: #fef3c7; color: #92400e; font-weight: 800; font-size: 11px; padding: 4px 10px; border-radius: 20px; border: 1.5px solid #f59e0b; display: inline-flex; align-items: center; gap: 5px; white-space: nowrap;"><i class="fa-solid fa-star" style="color: #d97706;"></i> 8 FOA (0.5/bln)</span>'
              : '<span style="background: #f1f5f9; color: #64748b; font-weight: 600; font-size: 10.5px; padding: 3px 8px; border-radius: 12px; border: 1px solid #e2e8f0; white-space: nowrap;">Kota Bandung</span>';

            const rowStyle = isFoa
              ? 'background: #fffbeb; border-left: 4px solid #f59e0b;'
              : (idx % 2 === 1 ? 'background: #f8fafc;' : 'background: #ffffff;');

            const kecCell = isFoa
              ? `<div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
                   <span style="display: inline-flex; align-items: center; gap: 6px; font-weight: 800; color: #0f172a; font-size: 12.5px;">
                     <i class="fa-solid fa-star" style="color: #f59e0b; font-size: 13px;"></i> KEC. ${d.name}
                   </span>
                   <span style="background: linear-gradient(135deg, #f59e0b, #d97706); color: #ffffff; font-size: 9.5px; font-weight: 800; padding: 2px 7px; border-radius: 4px; white-space: nowrap;">
                     <i class="fa-solid fa-bullseye" style="color: #fef08a; font-size: 10px; margin-right: 2px;"></i> TARGET: 0.5/BLN
                   </span>
                 </div>`
              : `<span style="font-weight: 700; color: #334155;"><i class="fa-solid fa-location-dot" style="color: #94a3b8; margin-right: 6px;"></i>KEC. ${d.name}</span>`;

            let targetCell = '<td style="text-align: center; color: #94a3b8; font-size: 11px;">-</td>';
            let surplusCell = '<td class="numeric" style="color: #94a3b8;">-</td>';
            let statusCell = '<td style="text-align: center;"><span style="background: #eff6ff; color: #1d4ed8; font-weight: 700; padding: 2px 8px; border-radius: 6px; font-size: 11px;">ACTIVE</span></td>';

            if (isFoa) {
              const tgt = tgtPerKec;
              const isAchieved = d.total >= tgt;
              const diff = +(d.total - tgt).toFixed(1);
              targetCell = `
                <td class="numeric" style="text-align: center; background: ${isAchieved ? '#ecfdf5' : '#fef2f2'}; border: 1px solid #e2e8f0;">
                  <span style="font-weight: 800; color: ${isAchieved ? '#15803d' : '#b91c1c'};">${tgt} Unit</span>
                  <span style="font-size: 10px; font-weight: 700; padding: 1px 5px; border-radius: 4px; margin-left: 4px; ${isAchieved ? 'background: #dcfce7; color: #166534;' : 'background: #fee2e2; color: #991b1b;'}">${d.achvPct}%</span>
                </td>
              `;
              surplusCell = `<td class="numeric" style="font-weight: 800; color: ${diff >= 0 ? '#15803d' : '#dc2626'};">${diff >= 0 ? '+' : ''}${diff} Unit</td>`;
              statusCell = isAchieved
                ? '<td style="text-align: center;"><span style="background: #ecfdf5; color: #047857; font-weight: 800; padding: 3px 8px; border-radius: 6px; border: 1px solid #a7f3d0;"><i class="fa-solid fa-circle-check"></i> MELAMPAUI</span></td>'
                : '<td style="text-align: center;"><span style="background: #fffbeb; color: #b45309; font-weight: 800; padding: 3px 8px; border-radius: 6px; border: 1px solid #fde68a;"><i class="fa-solid fa-clock"></i> PERLU AKSELERASI</span></td>';
            }

            return `
              <tr style="${rowStyle}">
                <td style="text-align: center; font-weight: 700; color: #64748b;">#${d.rank}</td>
                <td>${kecCell}</td>
                <td style="text-align: center;">${isFoaBadge}</td>
                <td class="numeric" style="font-weight: 800; color: #15803d; background: ${isFoa ? '#fef3c7' : '#f0fdf4'};">${d.total} Unit</td>
                <td class="numeric" style="font-weight: 700; color: #1d4ed8;">${kirconVol} Unit</td>
                ${targetCell}
                ${surplusCell}
                ${statusCell}
              </tr>
            `;
          }).join('');
        }
      }

      if (tfoot) {
        let totRyan = 0;
        let totTgtFoa = 0;
        let foaCount = 0;
        let foaActual = 0;
        list.forEach(d => {
          totRyan += (d.total || 0);
          if (d.isFoa) {
            totTgtFoa += tgtPerKec;
            foaActual += (d.total || 0);
            foaCount++;
          }
        });
        const totKirFiltered = list.reduce((s, d) => {
          const normKey = (d.name || '').replace(/^KEC\.\s*/i, '').replace(/\s+/g, '').trim().toUpperCase();
          const km = (summaryRyanData && summaryRyanData.districts || []).find(k =>
            k.name.replace(/^KEC\.\s*/i, '').replace(/\s+/g, '').trim().toUpperCase() === normKey
          );
          return s + (km ? (Number(km.kircon) || 0) : 0);
        }, 0);
        const tgtSummaryStr = foaCount > 0 ? `${totTgtFoa} Unit (${((foaActual / totTgtFoa) * 100).toFixed(1)}%)` : '-';
        const foaDiff = +(foaActual - totTgtFoa).toFixed(1);
        const foaDiffStr = foaCount > 0 ? `${foaDiff >= 0 ? '+' : ''}${foaDiff} Unit` : '-';

        tfoot.innerHTML = `
          <tr style="background: #0f172a; color: #ffffff; font-weight: 800; font-size: 12px;">
            <td colspan="3" style="padding: 10px 14px;">TOTAL WILAYAH TERPILIH (${list.length} KECAMATAN)</td>
            <td class="numeric" style="color: #4ade80; font-weight: 800;">${totRyan} Unit</td>
            <td class="numeric" style="color: #60a5fa; font-weight: 700;">${totKirFiltered || (window.RYAN_SUMMARY_STATS?.cabangFoa || 601)} Unit (Cabang)</td>
            <td class="numeric" style="color: #4ade80; font-weight: 800; text-align: center;">${tgtSummaryStr}</td>
            <td class="numeric" style="color: #fde047; font-weight: 800;">${foaDiffStr}</td>
            <td style="text-align: center;"><span style="background: #166534; color: #86efac; padding: 2px 8px; border-radius: 4px; font-size: 11px;">ACHIEVED</span></td>
          </tr>
        `;
      }
      return;
    }

    // Fallback: Cabang 2025 or 2026 Comparison
    if (!summaryData) return;
    const data = currentYear === '2025' ? summaryData.summary2025 : summaryData.summary2026;
    if (!data || !data.districts) return;

    let list = data.districts;
    if (sumDistFilter === 'foa8') list = list.filter(d => d.isFoa);
    else if (sumDistFilter === 'other22') list = list.filter(d => !d.isFoa);
    if (sumDistSearch) {
      const q = sumDistSearch.toLowerCase().trim();
      list = list.filter(d => d.kecamatan.toLowerCase().includes(q));
    }

    if (currentYear === '2025') {
      if (titleText) titleText.textContent = 'DATA 30 KECAMATAN KOTA BANDUNG (POLREG & SUMMARY 2025)';
      if (subtitle) subtitle.textContent = 'Pencapaian volume penjualan unit, Market Share Toyota, Kontribusi Cabang, dan Service Retention (Tahun 2025)';
      if (badge) {
        badge.style.cssText = 'font-size: 12px; font-weight: 800; background: #eff6ff; color: #1d4ed8; padding: 4px 12px; border-radius: 20px; border: 1px solid #bfdbfe;';
        badge.innerHTML = '<i class="fa-solid fa-chart-pie"></i> 30 Kecamatan Terdata | Rata-rata MS: 32% | Retention: 80%';
      }
      if (thead) {
        thead.innerHTML = `
          <tr>
            <th style="width: 45px; text-align: center;">No</th>
            <th style="min-width: 170px;">Kecamatan Kota Bandung</th>
            <th style="text-align: center; width: 120px;">Kategori Wilayah</th>
            <th class="numeric" style="background: #eff6ff; color: #1d4ed8; font-weight: 800;">Volume 2025</th>
            <th class="numeric" style="background: #f0fdf4; color: #15803d; font-weight: 800;">Market Share Toyota</th>
            <th class="numeric" style="color: #64748b;">MS Non-Toyota</th>
            <th class="numeric" style="color: #0369a1; font-weight: 700;">Cont. Tunas KC</th>
            <th class="numeric" style="background: #faf5ff; color: #7e22ce; font-weight: 700;">Retention</th>
            <th>Sumber Prospek</th>
          </tr>
        `;
      }
      if (tbody) {
        tbody.innerHTML = list.map((d, idx) => {
          const isFoa = !!d.isFoa;
          const rowStyle = isFoa ? 'background: #fffbeb; border-left: 4px solid #f59e0b;' : (idx % 2 === 1 ? 'background: #f8fafc;' : '');
          return `
            <tr style="${rowStyle}">
              <td style="text-align: center; font-weight: 700; color: #64748b;">${idx + 1}</td>
              <td style="font-weight: 700;">${isFoa ? '⭐ ' : ''}KEC. ${d.kecamatan}</td>
              <td style="text-align: center;">${isFoa ? '8 FOA Utama' : 'Kota Bandung'}</td>
              <td class="numeric" style="font-weight: 800; color: #1d4ed8;">${d.rsUnits} Unit</td>
              <td class="numeric" style="text-align: center;">${d.msToyota}</td>
              <td class="numeric">${d.msNonToyota}</td>
              <td class="numeric">${d.contTunas}</td>
              <td class="numeric" style="text-align: center;">${d.retention}</td>
              <td>${d.sourceName || '-'}</td>
            </tr>
          `;
        }).join('');
      }
      if (tfoot) {
        let tot = 0;
        list.forEach(d => tot += (d.rsUnits || 0));
        tfoot.innerHTML = `<tr style="background: #0f172a; color: #ffffff; font-weight: 800;"><td colspan="3" style="padding: 10px 14px;">TOTAL (${list.length} KECAMATAN)</td><td class="numeric">${tot} Unit</td><td colspan="5"></td></tr>`;
      }
    } else {
      if (titleText) titleText.textContent = 'MONITORING KINERJA KECAMATAN FOA & KOTA BANDUNG (CABANG 2025 VS 2026)';
      if (subtitle) subtitle.textContent = 'Evaluasi perbandingan pertumbuhan volume penjualan cabang 2025 vs 2026 (Target FOA Cabang: 1 Unit / Bulan)';
      if (badge) {
        badge.style.cssText = 'font-size: 12px; font-weight: 800; background: #ecfdf5; color: #047857; padding: 4px 12px; border-radius: 20px; border: 1px solid #a7f3d0;';
        badge.innerHTML = '<i class="fa-solid fa-bullseye"></i> Realisasi 8 FOA Cabang: 139 Unit / Target 80 Unit (173.8%)';
      }
      if (thead) {
        thead.innerHTML = `
          <tr>
            <th style="width: 45px; text-align: center;">No</th>
            <th>Kecamatan Kota Bandung</th>
            <th style="text-align: center;">Kategori Wilayah</th>
            <th class="numeric">Volume 2025</th>
            <th class="numeric" style="background: #eff6ff; color: #1d4ed8;">Volume 2026</th>
            <th class="numeric" style="background: #f0fdf4; color: #166534;">Target FOA (1/bln)</th>
            <th class="numeric">Pertumbuhan</th>
            <th style="text-align: center;">Status</th>
            <th>Sumber Prospek</th>
          </tr>
        `;
      }
      if (tbody) {
        tbody.innerHTML = list.map((d, idx) => {
          const isFoa = !!d.isFoa;
          const rowStyle = isFoa ? 'background: #fffbeb; border-left: 4px solid #f59e0b;' : (idx % 2 === 1 ? 'background: #f8fafc;' : '');
          const diff = d.diff !== undefined ? d.diff : (d.rs2026 - d.rs2025);
          return `
            <tr style="${rowStyle}">
              <td style="text-align: center; font-weight: 700;">${idx + 1}</td>
              <td style="font-weight: 800;">${isFoa ? '⭐ ' : ''}KEC. ${d.kecamatan}</td>
              <td style="text-align: center;">${isFoa ? '8 FOA (1/bln)' : 'Kota Bandung'}</td>
              <td class="numeric">${d.rs2025} Unit</td>
              <td class="numeric" style="font-weight: 800; color: #1d4ed8;">${d.rs2026} Unit</td>
              <td class="numeric" style="text-align: center;">${isFoa ? '10 Unit' : '-'}</td>
              <td class="numeric" style="color: ${diff >= 0 ? '#15803d' : '#dc2626'}; font-weight: 800;">${diff >= 0 ? '+' : ''}${diff} Unit</td>
              <td style="text-align: center;">${d.status || 'GROWTH'}</td>
              <td>${d.sourceName || '-'}</td>
            </tr>
          `;
        }).join('');
      }
      if (tfoot) {
        let t25 = 0, t26 = 0;
        list.forEach(d => { t25 += (d.rs2025 || 0); t26 += (d.rs2026 || 0); });
        tfoot.innerHTML = `<tr style="background: #0f172a; color: #ffffff; font-weight: 800;"><td colspan="3" style="padding: 10px 14px;">TOTAL (${list.length} KECAMATAN)</td><td class="numeric">${t25} Unit</td><td class="numeric">${t26} Unit</td><td colspan="4"></td></tr>`;
      }
    }
  }

    // FOA & 30 KECAMATAN MODEL FAVORIT EXPLORER
  // -------------------------------------------------------------
  function getFilteredDistricts() {
    if (!foaModelsData || !foaModelsData.districts) return [];

    let list = foaModelsData.districts;

    // Filter by Region Category
    if (foaActiveFilter === 'foa8') {
      list = list.filter(d => d.isFoa);
    } else if (foaActiveFilter === 'other22') {
      list = list.filter(d => !d.isFoa);
    }

    // Filter by Search Term
    if (foaSearchTerm) {
      const q = foaSearchTerm.toLowerCase().trim();
      list = list.filter(d => {
        const inName = d.name.toLowerCase().includes(q);
        const inTopCar = d.topCarOverall && d.topCarOverall.name.toLowerCase().includes(q);
        const inTopToyota = d.topToyotaCar && d.topToyotaCar.name.toLowerCase().includes(q);
        const inModels = (d.topModels || []).some(m => m.name.toLowerCase().includes(q));
        return inName || inTopCar || inTopToyota || inModels;
      });
    }

    return list;
  }

  function renderFoaModelsExplorer() {
    const list = getFilteredDistricts();

    // Update Counter
    const counterEl = document.getElementById('foa-showing-counter');
    if (counterEl) {
      counterEl.textContent = `Menampilkan ${list.length} dari 30 Kecamatan`;
    }

    // Update Active Filter Button Styles
    document.querySelectorAll('.foa-filter-btn').forEach(btn => {
      const f = btn.getAttribute('data-filter');
      if (f === foaActiveFilter) {
        btn.classList.add('active');
        btn.style.background = f === 'foa8' ? '#d97706' : '#0f172a';
        btn.style.color = '#ffffff';
        btn.style.borderColor = f === 'foa8' ? '#d97706' : '#0f172a';
        btn.style.fontWeight = '800';
      } else {
        btn.classList.remove('active');
        btn.style.background = '#ffffff';
        btn.style.color = '#334155';
        btn.style.borderColor = '#cbd5e1';
        btn.style.fontWeight = '700';
      }
    });

    // View Switcher Buttons
    const btnGrid = document.getElementById('btn-foa-view-grid');
    const btnTable = document.getElementById('btn-foa-view-table');
    const gridView = document.getElementById('foa-model-grid-view');
    const tableView = document.getElementById('foa-model-table-view');

    if (foaViewMode === 'grid') {
      if (btnGrid) {
        btnGrid.style.background = '#0f172a';
        btnGrid.style.color = '#ffffff';
      }
      if (btnTable) {
        btnTable.style.background = '#ffffff';
        btnTable.style.color = '#64748b';
      }
      if (gridView) gridView.style.display = 'grid';
      if (tableView) tableView.style.display = 'none';
      renderDistrictCards(list);
    } else {
      if (btnGrid) {
        btnGrid.style.background = '#ffffff';
        btnGrid.style.color = '#64748b';
      }
      if (btnTable) {
        btnTable.style.background = '#0f172a';
        btnTable.style.color = '#ffffff';
      }
      if (gridView) gridView.style.display = 'none';
      if (tableView) tableView.style.display = 'block';
      renderDistrictTable(list);
    }
  }

  function renderDistrictCards(list) {
    const gridEl = document.getElementById('foa-model-grid-view');
    if (!gridEl) return;

    if (list.length === 0) {
      gridEl.innerHTML = `
        <div style="grid-column: 1 / -1; padding: 40px 20px; text-align: center; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 12px;">
          <i class="fa-solid fa-car-side" style="font-size: 32px; color: #94a3b8; margin-bottom: 10px;"></i>
          <h4 style="margin: 0; color: #334155; font-size: 15px; font-weight: 700;">Tidak ditemukan kecamatan dengan kata kunci "${foaSearchTerm}"</h4>
          <p style="margin: 6px 0 0 0; color: #64748b; font-size: 13px;">Coba gunakan nama kecamatan lain atau hapus filter pencarian.</p>
        </div>
      `;
      return;
    }

    gridEl.innerHTML = list.map(d => {
      // FOA Distinction
      const cardStyle = d.isFoa
        ? 'border: 2px solid #f59e0b; background: linear-gradient(180deg, #fffdf5 0%, #ffffff 50px); box-shadow: 0 4px 12px rgba(245, 158, 11, 0.09);'
        : 'border: 1px solid #e2e8f0; background: #ffffff; box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);';

      const badgeHtml = d.isFoa
        ? `<span style="background: #fef3c7; color: #92400e; border: 1px solid #fde68a; font-weight: 800; font-size: 10.5px; padding: 3px 10px; border-radius: 20px; display: inline-flex; align-items: center; gap: 5px;">
            <i class="fa-solid fa-star" style="color: #d97706;"></i> 8 FOKUS FOA CABANG
           </span>`
        : `<span style="background: #f1f5f9; color: #475569; font-weight: 700; font-size: 10.5px; padding: 3px 10px; border-radius: 20px; display: inline-flex; align-items: center; gap: 5px;">
            <i class="fa-solid fa-city" style="color: #64748b;"></i> KOTA BANDUNG
           </span>`;

      // Top Car Hero Box
      const topCar = d.topCarOverall || { name: 'Data Belum Tersedia', units: 0, share: 0, merk: 'TOYOTA', isToyota: true };
      const isTopToyota = topCar.isToyota;
      const topCarBoxBg = isTopToyota ? '#f0fdf4' : '#fff7ed';
      const topCarBoxBorder = isTopToyota ? '#bbf7d0' : '#fed7aa';
      const topCarBoxColor = isTopToyota ? '#15803d' : '#c2410c';
      const topCarIcon = isTopToyota ? '<i class="fa-solid fa-crown" style="color: #16a34a;"></i>' : '<i class="fa-solid fa-fire" style="color: #ea580c;"></i>';

      // Top Toyota Car
      const topToyota = d.topToyotaCar || { name: '-', units: 0, share: 0 };

      // Mini Breakdown of Top 3 Models
      const top3 = (d.topModels || []).slice(0, 3);
      const top3BarsHtml = top3.map(m => {
        const isToy = m.isToyota;
        const barColor = isToy ? '#2563eb' : '#94a3b8';
        const brandBadge = isToy
          ? '<span style="font-size: 9.5px; font-weight: 800; color: #ffffff; background: #dc2626; padding: 1px 5px; border-radius: 4px;">TOYOTA</span>'
          : `<span style="font-size: 9.5px; font-weight: 700; color: #475569; background: #e2e8f0; padding: 1px 5px; border-radius: 4px;">${m.merk}</span>`;

        return `
          <div style="margin-bottom: 6px;">
            <div style="display: flex; justify-content: space-between; align-items: center; font-size: 11px; margin-bottom: 2px;">
              <span style="font-weight: 700; color: #1e293b; display: inline-flex; align-items: center; gap: 5px; max-width: 70%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                ${brandBadge} ${m.name}
              </span>
              <span style="font-weight: 800; color: #0f172a;">${m.units} Unit <span style="font-weight: 600; color: #64748b;">(${m.share}%)</span></span>
            </div>
            <div style="height: 5px; width: 100%; background: #f1f5f9; border-radius: 10px; overflow: hidden;">
              <div style="height: 100%; width: ${Math.min(100, (m.share * 3))}%; background: ${barColor}; border-radius: 10px;"></div>
            </div>
          </div>
        `;
      }).join('');

      return `
        <div class="district-model-card" style="border-radius: 12px; padding: 18px; display: flex; flex-direction: column; justify-content: space-between; transition: transform 0.2s, box-shadow 0.2s; ${cardStyle}">
          <div>
            <!-- Card Header -->
            <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; margin-bottom: 10px;">
              <div>
                ${badgeHtml}
                <h4 style="margin: 8px 0 0 0; font-size: 15px; font-weight: 800; color: #0f172a; display: flex; align-items: center; gap: 6px;">
                  <i class="fa-solid fa-location-dot" style="color: ${d.isFoa ? '#d97706' : '#dc2626'}; font-size: 13px;"></i>
                  KEC. ${d.name.toUpperCase()}
                </h4>
              </div>
              <div style="text-align: right;">
                <span style="font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; display: block;">Total Pasar Polreg</span>
                <span style="font-size: 13px; font-weight: 800; color: #0f172a;">${d.totalMarket.toLocaleString('id-ID')} <span style="font-size: 10.5px; font-weight: 600; color: #64748b;">Unit</span></span>
              </div>
            </div>

            <!-- Stats Bar -->
            <div style="display: flex; align-items: center; justify-content: space-between; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 7px 12px; margin-bottom: 12px; font-size: 11px;">
              <div>
                <span style="color: #64748b;">Toyota Share:</span>
                <strong style="color: #1d4ed8; margin-left: 4px;">${d.toyotaShare.toFixed(1)}%</strong>
              </div>
              <div style="border-left: 1px solid #cbd5e1; height: 14px; margin: 0 8px;"></div>
              <div>
                <span style="color: #64748b;">Tunas KC Sales:</span>
                <strong style="color: #047857; margin-left: 4px;">${d.tunasKcTotalDeliveries} Unit</strong>
              </div>
            </div>

            <!-- Hero Top Model #1 Box -->
            <div style="background: ${topCarBoxBg}; border: 1px solid ${topCarBoxBorder}; border-radius: 8px; padding: 10px 12px; margin-bottom: 12px;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 3px;">
                <span style="font-size: 10px; font-weight: 800; color: ${topCarBoxColor}; text-transform: uppercase; letter-spacing: 0.5px; display: inline-flex; align-items: center; gap: 4px;">
                  ${topCarIcon} MODEL FAVORIT #1 WILAYAH
                </span>
                <span style="font-size: 10.5px; font-weight: 800; color: ${topCarBoxColor}; background: rgba(255,255,255,0.7); padding: 1px 6px; border-radius: 4px;">
                  ${topCar.units} Unit (${topCar.share}%)
                </span>
              </div>
              <div style="font-size: 13px; font-weight: 800; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${topCar.name}">
                ${topCar.name}
              </div>
            </div>

            <!-- Top Toyota Model Box -->
            <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 8px 12px; margin-bottom: 14px;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2px;">
                <span style="font-size: 10px; font-weight: 800; color: #1d4ed8; text-transform: uppercase; letter-spacing: 0.4px;">
                  <i class="fa-solid fa-car" style="color: #2563eb; margin-right: 3px;"></i> TOYOTA TERLARIS
                </span>
                <span style="font-size: 10.5px; font-weight: 800; color: #1d4ed8;">
                  ${topToyota.units} Unit (${topToyota.share}%)
                </span>
              </div>
              <div style="font-size: 12px; font-weight: 800; color: #1e293b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${topToyota.name}">
                ${topToyota.name}
              </div>
            </div>

            <!-- Top 3 Model Breakdown -->
            <div style="margin-bottom: 14px;">
              <span style="font-size: 10.5px; font-weight: 700; color: #64748b; text-transform: uppercase; display: block; margin-bottom: 6px;">
                Dominasi 3 Model Teratas:
              </span>
              ${top3BarsHtml}
            </div>
          </div>

          <!-- Card Action Button -->
          <button type="button" class="btn-open-district-detail" data-id="${d.id}"
            style="width: 100%; padding: 8px 12px; border: 1px solid ${d.isFoa ? '#d97706' : '#cbd5e1'}; background: ${d.isFoa ? '#fffbeb' : '#f8fafc'}; color: ${d.isFoa ? '#92400e' : '#1e293b'}; border-radius: 8px; font-size: 11.5px; font-weight: 800; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; transition: all 0.2s;">
            <span>Lihat Rincian Seluruh Model</span>
            <i class="fa-solid fa-chevron-right" style="font-size: 10px;"></i>
          </button>
        </div>
      `;
    }).join('');

    // Attach click events
    gridEl.querySelectorAll('.btn-open-district-detail').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        if (id) openDistrictModal(id);
      });
    });
  }

  function renderDistrictTable(list) {
    const tbody = document.getElementById('tbody-foa-model-matrix');
    if (!tbody) return;

    if (list.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="10" style="text-align: center; padding: 30px; color: #64748b;">
            Tidak ditemukan kecamatan yang sesuai dengan kriteria pencarian.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = list.map((d, idx) => {
      const isFoa = !!d.isFoa;
      const rowBg = isFoa ? 'background: #fffbeb; border-left: 4px solid #f59e0b;' : (idx % 2 === 1 ? 'background: #f8fafc;' : 'background: #ffffff;');
      const badge = isFoa
        ? `<span style="background: #fef3c7; color: #92400e; border: 1.5px solid #f59e0b; font-weight: 800; font-size: 10.5px; padding: 3px 8px; border-radius: 12px; white-space: nowrap; display: inline-flex; align-items: center; gap: 4px; box-shadow: 0 1px 2px rgba(245,158,11,0.15);"><i class="fa-solid fa-star" style="color: #d97706;"></i> 8 FOA UTAMA</span>`
        : `<span style="background: #f1f5f9; color: #64748b; font-weight: 600; font-size: 10px; padding: 2px 7px; border-radius: 12px; white-space: nowrap;">Kota Bandung</span>`;

      const topCar = d.topCarOverall || { name: '-', units: 0, share: 0, isToyota: true };
      const topCarStyle = topCar.isToyota
        ? 'color: #15803d; font-weight: 800;'
        : 'color: #c2410c; font-weight: 800;';

      const topToyota = d.topToyotaCar || { name: '-', units: 0, share: 0 };
      const top3Text = (d.topModels || []).slice(0, 3).map(m => `${m.name} (${m.units}u)`).join(', ');

      const noCell = isFoa
        ? `<span style="background: #fef3c7; color: #92400e; font-weight: 800; border: 1px solid #fde68a; border-radius: 4px; padding: 2px 6px; font-size: 11px;">#${idx + 1}</span>`
        : `${idx + 1}`;

      const nameCell = isFoa
        ? `<div style="display: flex; align-items: center; gap: 6px;">
             <i class="fa-solid fa-star" style="color: #f59e0b; font-size: 12px;"></i>
             <span style="font-weight: 800; color: #0f172a;">${d.name}</span>
             <span style="background: linear-gradient(135deg, #f59e0b, #d97706); color: #fff; font-size: 9px; padding: 1px 5px; border-radius: 3px; font-weight: 800;">FOA</span>
           </div>`
        : `<span style="font-weight: 700; color: #334155;"><i class="fa-solid fa-location-dot" style="color: #94a3b8; margin-right: 5px;"></i>${d.name}</span>`;

      return `
        <tr class="${isFoa ? 'row-foa-district' : ''}" style="${rowBg}">
          <td style="text-align: center; font-weight: 700; color: #64748b;">${noCell}</td>
          <td style="text-align: center;">${badge}</td>
          <td style="white-space: nowrap;">
            ${nameCell}
          </td>
          <td class="numeric" style="font-weight: 700;">${d.totalMarket.toLocaleString('id-ID')} Unit</td>
          <td class="numeric" style="font-weight: 800; color: #1d4ed8;">${d.toyotaShare.toFixed(1)}%</td>
          <td style="${topCarStyle} white-space: nowrap;">
            ${topCar.name} <span style="font-size: 11px; font-weight: 600; color: #64748b;">(${topCar.units}u / ${topCar.share}%)</span>
          </td>
          <td style="font-weight: 700; color: #1e293b; white-space: nowrap;">
            ${topToyota.name} <span style="font-size: 11px; color: #64748b;">(${topToyota.units}u)</span>
          </td>
          <td style="font-size: 11px; color: #475569; max-width: 260px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${top3Text}">
            ${top3Text || '-'}
          </td>
          <td class="numeric" style="font-weight: 800; color: #047857;">${d.tunasKcTotalDeliveries} Unit</td>
          <td style="text-align: center;">
            <button type="button" class="btn-table-district-detail" data-id="${d.id}"
              style="padding: 4px 9px; font-size: 11px; font-weight: 700; border: 1px solid #cbd5e1; background: #ffffff; color: #1e293b; border-radius: 6px; cursor: pointer;">
              <i class="fa-solid fa-eye"></i> Detail
            </button>
          </td>
        </tr>
      `;
    }).join('');

    tbody.querySelectorAll('.btn-table-district-detail').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        if (id) openDistrictModal(id);
      });
    });
  }

  // -------------------------------------------------------------
  // MODAL DETAIL MODEL KECAMATAN
  // -------------------------------------------------------------
  function openDistrictModal(districtId) {
    if (!foaModelsData || !foaModelsData.districts) return;

    const d = foaModelsData.districts.find(item => item.id === districtId);
    if (!d) return;

    const modal = document.getElementById('modal-district-model-detail');
    const badgeEl = document.getElementById('modal-district-badge');
    const titleEl = document.getElementById('modal-district-title');
    const subtitleEl = document.getElementById('modal-district-subtitle');
    const bodyEl = document.getElementById('modal-district-body');

    if (!modal || !bodyEl) return;

    if (badgeEl) {
      badgeEl.innerHTML = d.isFoa
        ? '<i class="fa-solid fa-star" style="color: #d97706;"></i> ⭐ 8 FOKUS FOA CABANG'
        : '<i class="fa-solid fa-city"></i> KOTA BANDUNG';
      badgeEl.style.background = d.isFoa ? '#fef3c7' : '#f1f5f9';
      badgeEl.style.color = d.isFoa ? '#92400e' : '#475569';
    }

    if (titleEl) {
      titleEl.textContent = `KECAMATAN ${d.name.toUpperCase()}`;
    }

    if (subtitleEl) {
      subtitleEl.textContent = d.isFoa
        ? `Wilayah Prioritas Penjualan Cabang Kiara Condong &bull; Total Pasar: ${d.totalMarket.toLocaleString('id-ID')} Unit`
        : `Wilayah Kota Bandung &bull; Total Pasar Polreg: ${d.totalMarket.toLocaleString('id-ID')} Unit`;
    }

    // Top 10 Table Rows
    const models = d.topModels || [];
    const modelsRowsHtml = models.map((m, idx) => {
      const isToy = m.isToyota;
      const rankBadge = idx === 0
        ? '<span style="background: #fef3c7; color: #b45309; font-weight: 800; padding: 2px 7px; border-radius: 10px;">#1</span>'
        : `<span style="color: #64748b; font-weight: 700;">#${idx + 1}</span>`;

      const merkBadge = isToy
        ? '<span style="background: #fee2e2; color: #b91c1c; font-weight: 800; font-size: 10px; padding: 2px 6px; border-radius: 4px;">TOYOTA</span>'
        : `<span style="background: #f1f5f9; color: #475569; font-weight: 700; font-size: 10px; padding: 2px 6px; border-radius: 4px;">${m.merk}</span>`;

      return `
        <tr>
          <td style="text-align: center;">${rankBadge}</td>
          <td>${merkBadge}</td>
          <td style="font-weight: 800; color: #0f172a;">${m.name}</td>
          <td class="numeric" style="font-weight: 800; color: ${isToy ? '#1d4ed8' : '#334155'};">${m.units} Unit</td>
          <td class="numeric" style="font-weight: 700;">${m.share}%</td>
        </tr>
      `;
    }).join('');

    // Tunas KC Performance in this district
    const kcTop = (d.tunasKcTopModels || []).map(m => `
      <span style="background: #f0fdf4; border: 1px solid #bbf7d0; color: #166534; font-size: 11.5px; font-weight: 700; padding: 3px 9px; border-radius: 6px; display: inline-flex; align-items: center; gap: 4px;">
        <strong>${m.model}:</strong> ${m.units} Unit
      </span>
    `).join(' ') || '<span style="color: #64748b; font-size: 12px;">Belum ada pengiriman terdata</span>';

    // Sales Recommendation based on Top Car
    let recommendation = 'Tingkatkan penawaran produk Toyota dengan mengoptimalkan penetrasi segmen dominan di wilayah ini.';
    const topCarName = (d.topCarOverall?.name || '').toLowerCase();
    if (topCarName.includes('brio')) {
      recommendation = '💡 <strong>Strategi Rekomendasi:</strong> Segmen City Car/Hatchback LCGC sangat kuat (Brio memimpin). Fokuskan penetrasi pada <strong>Toyota All New Agya GR Sport</strong> & <strong>Calya</strong> dengan program DP hemat dan cicilan terjangkau.';
    } else if (topCarName.includes('xpander') || topCarName.includes('stargazer')) {
      recommendation = '💡 <strong>Strategi Rekomendasi:</strong> Segmen Low MPV menjadi medan tempur utama. Gencarkan promosi <strong>Toyota Avanza 1.5 G CVT</strong> & <strong>Veloz Q CVT</strong> dengan highlight fitur TSS & resale value Toyota.';
    } else if (topCarName.includes('sigra')) {
      recommendation = '💡 <strong>Strategi Rekomendasi:</strong> Pasar Entry MPV LCGC mendominasi. Maksimalkan penawaran <strong>Toyota Calya 1.2 G/E</strong> untuk kebutuhan keluarga muda & operasional wirausaha.';
    } else if (topCarName.includes('hiace')) {
      recommendation = '💡 <strong>Strategi Rekomendasi:</strong> Wilayah strategis bisnis travel, shuttle & logistik. Perkuat armada niaga penumpang dengan <strong>Toyota Hiace Commuter & Premio</strong> via paket kredit fleet TAFS/ACC.';
    } else if (topCarName.includes('zenix') || topCarName.includes('innova')) {
      recommendation = '💡 <strong>Strategi Rekomendasi:</strong> Wilayah kelas menengah atas dengan adopsi hybrid tinggi. Pertahankan dominasi <strong>Kijang Innova Zenix Hybrid (V & Q TSS)</strong> dengan ketersediaan unit cepat.';
    } else if (topCarName.includes('hr-v') || topCarName.includes('creta') || topCarName.includes('wr-v')) {
      recommendation = '💡 <strong>Strategi Rekomendasi:</strong> Peminat Compact SUV/Crossover sangat tinggi. Tampilkan display & test drive <strong>Toyota Yaris Cross HEV</strong> & <strong>Raize 1.0T GR Sport</strong> di pameran lokal.';
    }

    bodyEl.innerHTML = `
      <!-- Stats Summary 3 Cards -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; margin-bottom: 18px;">
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px;">
          <span style="font-size: 11px; color: #64748b; font-weight: 700; text-transform: uppercase;">Total Pasar Wilayah</span>
          <div style="font-size: 20px; font-weight: 800; color: #0f172a; margin-top: 2px;">
            ${d.totalMarket.toLocaleString('id-ID')} <span style="font-size: 11px; color: #64748b; font-weight: 600;">Unit</span>
          </div>
        </div>
        <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 12px;">
          <span style="font-size: 11px; color: #1d4ed8; font-weight: 700; text-transform: uppercase;">Toyota Market Share</span>
          <div style="font-size: 20px; font-weight: 800; color: #1d4ed8; margin-top: 2px;">
            ${d.toyotaShare.toFixed(1)}%
          </div>
        </div>
        <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 12px;">
          <span style="font-size: 11px; color: #047857; font-weight: 700; text-transform: uppercase;">Delivery Tunas KC</span>
          <div style="font-size: 20px; font-weight: 800; color: #047857; margin-top: 2px;">
            ${d.tunasKcTotalDeliveries} <span style="font-size: 11px; color: #047857; font-weight: 600;">Unit</span>
          </div>
        </div>
      </div>

      <!-- Recommendation Box -->
      <div style="background: #fefce8; border: 1px solid #fef08a; border-radius: 8px; padding: 12px 14px; margin-bottom: 18px; font-size: 12.5px; color: #854d0e; line-height: 1.5;">
        ${recommendation}
      </div>

      <!-- Tunas KC Delivered Models -->
      <div style="margin-bottom: 18px;">
        <span style="font-size: 11.5px; font-weight: 800; color: #334155; text-transform: uppercase; display: block; margin-bottom: 6px;">
          <i class="fa-solid fa-truck-ramp-box" style="color: #16a34a; margin-right: 4px;"></i> Penjualan Tunas Kiara Condong di Wilayah Ini:
        </span>
        <div style="display: flex; flex-wrap: wrap; gap: 6px;">
          ${kcTop}
        </div>
      </div>

      <!-- Top 10 Models Table -->
      <div>
        <span style="font-size: 11.5px; font-weight: 800; color: #0f172a; text-transform: uppercase; display: block; margin-bottom: 8px;">
          <i class="fa-solid fa-ranking-star" style="color: #f59e0b; margin-right: 4px;"></i> Top 10 Model Terlaris di Pasar Kecamatan:
        </span>
        <div style="overflow-x: auto; border: 1px solid #e2e8f0; border-radius: 8px;">
          <table class="corporate-data-table" style="width: 100%; font-size: 11.5px;">
            <thead>
              <tr>
                <th style="width: 40px; text-align: center;">Rank</th>
                <th>Brand</th>
                <th>Nama Model</th>
                <th class="numeric">Volume</th>
                <th class="numeric">Share (%)</th>
              </tr>
            </thead>
            <tbody>
              ${modelsRowsHtml}
            </tbody>
          </table>
        </div>
      </div>
    `;

    modal.style.display = 'flex';
  }

  function closeDistrictModal() {
    const modal = document.getElementById('modal-district-model-detail');
    if (modal) modal.style.display = 'none';
  }


  function initSummaryEvents() {
    if (eventsInitialized) return;
    eventsInitialized = true;

    // Summary View Switcher Pills ('ryan', '2026', '2025')
    document.querySelectorAll('.summary-year-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        const yr = btn.getAttribute('data-year');
        if (yr && yr !== currentYear) {
          currentYear = yr;
          renderSummaryView();
        }
      });
    });

    // Ryan KPI year toggle buttons ('btn-ryan-kpi-2026', 'btn-ryan-kpi-2025')
    const btnKpi26 = document.getElementById('btn-ryan-kpi-2026');
    const btnKpi25 = document.getElementById('btn-ryan-kpi-2025');
    if (btnKpi26) {
      btnKpi26.addEventListener('click', () => {
        ryanKpiYear = '2026';
        renderRyanView();
      });
    }
    if (btnKpi25) {
      btnKpi25.addEventListener('click', () => {
        ryanKpiYear = '2025';
        renderRyanView();
      });
    }

    // Ryan 30 Districts search input
    const ryanSearchInput = document.getElementById('search-ryan-districts');
    if (ryanSearchInput) {
      ryanSearchInput.addEventListener('input', (e) => {
        ryanDistSearch = e.target.value;
        renderRyanView();
      });
    }

    // Monitoring Districts filter buttons
    document.querySelectorAll('.sum-dist-filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const f = btn.getAttribute('data-filter');
        if (f && f !== sumDistFilter) {
          sumDistFilter = f;
          renderDistrictsTable();
        }
      });
    });

    // Monitoring Districts search input
    const distSearchInput = document.getElementById('sum-dist-search');
    if (distSearchInput) {
      distSearchInput.addEventListener('input', (e) => {
        sumDistSearch = e.target.value;
        renderDistrictsTable();
      });
    }

    // FOA filter pills
    document.querySelectorAll('.foa-filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const f = btn.getAttribute('data-filter');
        if (f && f !== foaActiveFilter) {
          foaActiveFilter = f;
          renderFoaModelsExplorer();
        }
      });
    });

    // FOA Model Search input
    const searchInput = document.getElementById('foa-model-search');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        foaSearchTerm = e.target.value;
        renderFoaModelsExplorer();
      });
    }

    // FOA View Mode buttons
    const btnGrid = document.getElementById('btn-foa-view-grid');
    const btnTable = document.getElementById('btn-foa-view-table');
    if (btnGrid) {
      btnGrid.addEventListener('click', () => {
        foaViewMode = 'grid';
        renderFoaModelsExplorer();
      });
    }
    if (btnTable) {
      btnTable.addEventListener('click', () => {
        foaViewMode = 'table';
        renderFoaModelsExplorer();
      });
    }

    // Modal close events
    const closeBtn = document.getElementById('btn-close-district-modal');
    if (closeBtn) {
      closeBtn.addEventListener('click', closeDistrictModal);
    }
    const modal = document.getElementById('modal-district-model-detail');
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeDistrictModal();
      });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeDistrictModal();
    });

    // Global filter sync
    window.addEventListener('filterChanged', () => {
      renderSummaryView();
    });
  }

  // Init
  const bootSummary = () => {
    initSummaryEvents();
    loadSummaryData();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootSummary);
  } else {
    bootSummary();
  }

  window.SummaryFOA = {
    refresh: () => {
      if (summaryRyanData) renderSummaryView();
    }
  };

  window.initSummaryFOA = function () {
    initSummaryEvents();
    if (!summaryRyanData || !summaryData) {
      loadSummaryData();
    } else {
      renderSummaryView();
      renderFoaModelsExplorer();
    }
  };
})();
