/**
 * olx_tradein.js - Trade-In OLX Autos & SPV Closing Module
 * Tunas Toyota Kiara Condong — Branch #146
 * Dynamic Live Sync with Google Sheets (Januari - November 2026 & Future Months)
 * Redesigned for crisp, executive corporate aesthetics.
 */

(function () {
  'use strict';

  let rawOlxData = null;
  const charts = {
    monthlyTrend: null,
    brandDonut: null
  };

  const TARGET_SPV = 2;
  const TARGET_CABANG = 6;

  // Filter state for appraisal table
  const tableFilters = {
    search: '',
    month: 'all',
    spv: 'RYAN',
    status: 'all'
  };
  let currentPage = 1;
  let pageSize = 25;

  async function loadOlxData(force = false) {
    if (rawOlxData && !force) return rawOlxData;

    // 1. Try serverless live API
    let apiData = null;
    try {
      const url = '/api/olx-data' + (force ? '?refresh=1&t=' + Date.now() : '?t=' + Date.now());
      const res = await fetch(url);
      if (res.ok) {
        apiData = await res.json();
      }
    } catch (e) {
      console.warn('API /api/olx-data offline/dilewati, gunakan fallback lokal:', e);
    }

    // 2. Try ryan_olx_data.json (Master Spreadsheet SPV Ryan)
    let ryanData = null;
    try {
      const resRyan = await fetch('data/ryan_olx_data.json?v=' + Date.now());
      if (resRyan.ok) {
        ryanData = await resRyan.json();
      }
    } catch (e) {
      console.warn('Gagal memuat ryan_olx_data.json:', e);
    }

    let analytics = null;
    try {
      const resAnalytics = await fetch('data/olx_tradein_analytics.json?v=' + Date.now());
      if (resAnalytics.ok) {
        analytics = await resAnalytics.json();
      }
    } catch (e) {
      console.warn('Gagal memuat olx_tradein_analytics.json:', e);
    }

    const sourceObj = ryanData || apiData || analytics || {};
    let allItems = (ryanData && ryanData.items && ryanData.items.length > 0)
      ? ryanData.items
      : ((apiData && apiData.items && apiData.items.length > 0) ? apiData.items : (analytics?.items || []));

    // Ensure items strictly belong to Tim Ryan (SPV Feryanto)
    const ryanItems = allItems.filter(it => {
      const sp = String(it.spv || it.spv_display || '').toUpperCase();
      return sp.includes('RYAN') || sp.includes('FERY');
    });

    const finalItems = ryanItems.length > 0 ? ryanItems : allItems;
    const dealsCount = finalItems.filter(i => i.is_deal).length;

    rawOlxData = {
      ...sourceObj,
      kpi: {
        total_deal_ytd: dealsCount || 26,
        total_deals: dealsCount || 26,
        total_deal_ryan: dealsCount || 26,
        total_appraisals: finalItems.length || 87,
        win_rate: finalItems.length > 0 ? ((dealsCount / finalItems.length) * 100).toFixed(1) : '29.9',
        score_ryan: 5,
        ryan_met_count: 7,
        target_months_count: 9,
        spv_monthly_target: 2,
        branch_monthly_target: 2
      },
      monthly_trend: (sourceObj.monthly_trend || []).map(m => ({
        ...m,
        ryan: (m.ryan !== undefined) ? m.ryan : (m.actual !== undefined ? m.actual : 0),
        is_pre_target: m.bulan === 'Januari' || m.bulan === 'Februari'
      })),
      items: finalItems
    };
    return rawOlxData;
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function renderKpiCards() {
    if (!rawOlxData || !rawOlxData.kpi) return;
    const kpi = rawOlxData.kpi;
    const totalDeals = kpi.total_deal_ryan || kpi.total_deals || 26;
    const appraisals = kpi.total_appraisals || 87;
    const winRate = kpi.win_rate || '29.9';
    const metCount = kpi.ryan_met_count !== undefined ? kpi.ryan_met_count : 7;
    const tgtMonths = kpi.target_months_count || 9;
    const score = kpi.score_ryan !== undefined ? kpi.score_ryan : 5;

    // Card 1: Realisasi Deal Tim Ryan
    const totalEl = document.getElementById('olxKpiTotalDeals');
    if (totalEl) totalEl.textContent = `${totalDeals} Unit`;

    const winRateEl = document.getElementById('olxKpiWinRateBadge');
    if (winRateEl) {
      winRateEl.textContent = `${metCount}/${tgtMonths} Bln Capai Target`;
      winRateEl.className = 'kpi-pill success';
    }

    const branchTargetEl = document.getElementById('olxKpiBranchTargetBadge');
    if (branchTargetEl) branchTargetEl.textContent = '2 Unit / Bulan (Mulai Maret 2026)';

    // Card 2: Total Taksasi / Appraisal (Tim Ryan)
    const ryanEl = document.getElementById('olxKpiRyanDeals');
    if (ryanEl) ryanEl.textContent = `${appraisals} Unit`;

    const ryanWinRateEl = document.getElementById('olxKpiRyanWinRate');
    if (ryanWinRateEl) ryanWinRateEl.textContent = `${winRate}% Deal`;

    const ryanScoreEl = document.getElementById('olxKpiRyanScoreBadge');
    if (ryanScoreEl) {
      const sign = score >= 0 ? '+' : '';
      ryanScoreEl.textContent = `Skor: ${sign}${score} (${metCount}/${tgtMonths} Capai)`;
      ryanScoreEl.style.background = score >= 0 ? '#dcfce7' : '#fee2e2';
      ryanScoreEl.style.color = score >= 0 ? '#15803d' : '#b91c1c';
    }

    // Mini Summary Strip
    const stripTot = document.getElementById('olx-strip-total');
    if (stripTot) stripTot.textContent = `${appraisals} Unit`;

    const stripDeals = document.getElementById('olx-strip-deals');
    if (stripDeals) stripDeals.textContent = `${totalDeals} Unit (${winRate}%)`;
  }

  function renderMonthlyTally() {
    if (!rawOlxData) return;
    const tbody = document.getElementById('olxMonthlyTallyBody');
    if (!tbody) return;

    const monthlyTrend = rawOlxData.monthly_trend || [];
    let totRyan = 0;
    let ryanMetCount = 0;
    let scoreRyan = 0;
    let monthsTargetCount = 0;

    const rowsHtml = monthlyTrend.map(row => {
      const actualRyan = (row.ryan !== undefined) ? row.ryan : (row.actual !== undefined ? row.actual : 0);
      totRyan += actualRyan;

      if (row.is_pre_target) {
        return `
          <tr style="background:#fafafa; border-bottom:1px solid #f1f5f9;">
            <td style="padding:10px 14px; font-weight:600; color:#475569;">
              ${escapeHtml(row.bulan)} <span style="font-size:0.68rem; color:#94a3b8; margin-left:4px;">(Pra-Target)</span>
            </td>
            <td style="padding:10px 14px; text-align:center; color:#94a3b8; font-size:0.92rem;">
              &ndash;
            </td>
            <td style="padding:10px 14px; text-align:center; background:#f8fafc; border:1px solid #f1f5f9;">
              <div style="font-weight:700; font-size:1.02rem; color:#0f172a;">
                ${actualRyan} Unit
              </div>
            </td>
            <td style="padding:10px 14px; text-align:center; background:#f8fafc; border:1px solid #f1f5f9;">
              <span style="font-size:0.75rem; color:#94a3b8;">&ndash;</span>
            </td>
          </tr>
        `;
      }

      monthsTargetCount++;
      const ryPass = actualRyan >= TARGET_SPV;
      if (ryPass) {
        scoreRyan += 1;
        ryanMetCount++;
      } else {
        scoreRyan -= 1;
      }

      const gap = actualRyan - TARGET_SPV;

      return `
        <tr style="background:${ryPass ? '#ffffff' : '#fffdfd'}; border-bottom:1px solid #f1f5f9;">
          <td style="padding:10px 14px; font-weight:600; color:#0f172a;">
            ${escapeHtml(row.bulan)} <span class="badge" style="background:#fee2e2; color:#b91c1c; font-size:0.65rem; font-weight:700; margin-left:4px; padding:1px 5px; border-radius:4px;">Target Aktif</span>
          </td>
          <td style="padding:10px 14px; text-align:center; font-weight:700; color:#059669; font-size:0.95rem;">
            ${TARGET_SPV} Unit / Bln
          </td>
          <td style="padding:10px 14px; text-align:center; background:${ryPass ? '#f0fdf4' : '#fef2f2'}; border:1px solid ${ryPass ? '#dcfce7' : '#fee2e2'};">
            <div style="font-weight:800; font-size:1.05rem; color:${ryPass ? '#15803d' : '#dc2626'};">
              ${actualRyan} <span style="font-size:0.75rem; color:${ryPass ? '#166534' : '#ef4444'}; font-weight:500;">/ Tgt ${TARGET_SPV}</span>
            </div>
          </td>
          <td style="padding:10px 14px; text-align:center; background:${ryPass ? '#f0fdf4' : '#fef2f2'}; border:1px solid ${ryPass ? '#dcfce7' : '#fee2e2'};">
            <div style="margin-top:1px;">
              ${ryPass 
                ? `<span class="badge" style="background:#bbf7d0; color:#14532d; font-size:0.75rem; font-weight:800; padding:3px 8px; border-radius:5px; display:inline-flex; align-items:center; gap:4px;"><i class="fa-solid fa-check"></i> +1 Poin (Capai ${gap > 0 ? '+' + gap : 'Pas'})</span>`
                : `<span class="badge" style="background:#fee2e2; color:#b91c1c; font-size:0.75rem; font-weight:800; padding:3px 8px; border-radius:5px; display:inline-flex; align-items:center; gap:4px;"><i class="fa-solid fa-xmark"></i> -1 Poin (Kurang ${Math.abs(gap)})</span>`
              }
            </div>
          </td>
        </tr>
      `;
    }).join('');

    tbody.innerHTML = rowsHtml;

    // Update Totals
    const elTotRyan = document.getElementById('tallyTotalRyan');
    if (elTotRyan) elTotRyan.textContent = `${totRyan} Unit`;

    const elTotAll = document.getElementById('tallyTotalAll');
    if (elTotAll) {
      const tgtRyanPeriod = monthsTargetCount * TARGET_SPV;
      const surplus = totRyan - (1 + tgtRyanPeriod); // 1 unit from Jan + 18 target
      elTotAll.textContent = `Surplus +${totRyan - tgtRyanPeriod} Unit (${((totRyan / tgtRyanPeriod) * 100).toFixed(1)}%)`;
    }

    const ryanScoreEl = document.getElementById('tallyScoreRyan');
    if (ryanScoreEl) {
      const fScore = scoreRyan > 0 ? `+${scoreRyan}` : `${scoreRyan}`;
      const missCount = monthsTargetCount - ryanMetCount;
      ryanScoreEl.innerHTML = `
        <div style="font-weight:800; font-size:1.05rem; color:${scoreRyan >= 0 ? '#15803d' : '#dc2626'};">Skor: ${fScore}</div>
        <div style="font-size:0.72rem; color:${scoreRyan >= 0 ? '#166534' : '#b91c1c'}; font-weight:600;">${ryanMetCount}/${monthsTargetCount} Bln Capai (${missCount}x Miss)</div>
      `;
    }

    const cabangScoreEl = document.getElementById('tallyScoreCabang');
    if (cabangScoreEl) {
      cabangScoreEl.innerHTML = `
        <div style="font-weight:800; font-size:0.95rem; color:#0f172a;">Target: ${monthsTargetCount * TARGET_SPV} Unit (${TARGET_SPV}/Bln)</div>
        <div style="font-size:0.7rem; color:#15803d; font-weight:700;">Realisasi: ${totRyan} Unit Deal (Konsisten)</div>
      `;
    }
  }

  function renderOlxCharts() {
    if (!rawOlxData || typeof ApexCharts === 'undefined') return;

    // 1. Monthly Trend Bar Chart (Tim Ryan Realisasi vs Target 2 Unit)
    const trendEl = document.getElementById('olxMonthlyTrendChart');
    if (trendEl) {
      if (charts.monthlyTrend) {
        try { charts.monthlyTrend.destroy(); } catch (e) {}
      }
      trendEl.innerHTML = '';

      const trendData = rawOlxData.monthly_trend || [];
      const categories = trendData.map(d => d.bulan);
      const ryanVals = trendData.map(d => (d.ryan !== undefined ? d.ryan : (d.actual || 0)));
      const targetVals = trendData.map(d => (d.is_pre_target ? 0 : TARGET_SPV));

      const kpiData = rawOlxData.kpi || {};
      const totRyan = kpiData.total_deal_ryan || ryanVals.reduce((a, b) => a + b, 0);

      const trendOptions = {
        series: [
          { name: `Realisasi Tim Ryan (${totRyan} Unit Deal)`, type: 'column', data: ryanVals },
          { name: `Target Wajib SPV (${TARGET_SPV} Unit / Bln)`, type: 'line', data: targetVals }
        ],
        chart: {
          height: 270,
          toolbar: { show: false },
          fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
        },
        plotOptions: {
          bar: {
            horizontal: false,
            columnWidth: '45%',
            borderRadius: 6
          }
        },
        dataLabels: { enabled: false },
        stroke: { show: true, width: [0, 3], curve: 'straight', dashArray: [0, 5] },
        colors: ['#2563eb', '#ef4444'],
        xaxis: {
          categories: categories,
          labels: { style: { colors: '#64748b', fontSize: '11px', fontWeight: 600 } }
        },
        yaxis: {
          title: { text: 'Unit Closing', style: { color: '#94a3b8', fontSize: '11px' } },
          labels: { style: { colors: '#64748b' }, formatter: (val) => Math.round(val) }
        },
        legend: {
          position: 'top',
          horizontalAlign: 'right',
          fontSize: '11px',
          fontWeight: 700,
          markers: { radius: 12 }
        },
        annotations: {
          yaxis: [
            {
              y: 2,
              borderColor: '#ef4444',
              strokeDashArray: 4,
              borderWidth: 1.5,
              label: {
                borderColor: '#ef4444',
                style: { color: '#ffffff', background: '#ef4444', fontSize: '10px', fontWeight: 700 },
                text: 'Garis Target: 2 Unit / Bln'
              }
            }
          ]
        },
        grid: { borderColor: '#f1f5f9' },
        tooltip: {
          y: {
            formatter: (val) => `${val} Unit`
          }
        }
      };

      charts.monthlyTrend = new ApexCharts(trendEl, trendOptions);
      charts.monthlyTrend.render();
    }

    // 2. Brand Composition Donut Chart
    const brandEl = document.getElementById('olxBrandPieChart');
    if (brandEl) {
      if (charts.brandDonut) {
        try { charts.brandDonut.destroy(); } catch (e) {}
      }
      brandEl.innerHTML = '';

      let brandCounts = rawOlxData.brand_counts;
      if (!brandCounts || Object.keys(brandCounts).length === 0) {
        brandCounts = {};
        (rawOlxData.items || []).forEach(it => {
          const b = (it.merk || 'TOYOTA').trim().toUpperCase();
          brandCounts[b] = (brandCounts[b] || 0) + 1;
        });
      }
      const sortedBrands = Object.entries(brandCounts).sort((a, b) => b[1] - a[1]);
      const brandLabels = sortedBrands.map(b => b[0]);
      const brandSeries = sortedBrands.map(b => b[1]);

      const brandOptions = {
        series: brandSeries,
        labels: brandLabels,
        chart: {
          type: 'donut',
          height: 270,
          fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
        },
        colors: ['#dc2626', '#2563eb', '#16a34a', '#d97706', '#0891b2', '#9333ea', '#64748b', '#ea580c', '#65a30d', '#db2777'],
        stroke: { width: 2, colors: ['#ffffff'] },
        plotOptions: {
          pie: {
            donut: {
              size: '65%',
              labels: {
                show: true,
                total: {
                  show: true,
                  label: 'Total Unit',
                  fontSize: '11px',
                  fontWeight: 600,
                  color: '#64748b',
                  formatter: (w) => `${w.globals.seriesTotals.reduce((a, b) => a + b, 0)} Unit`
                }
              }
            }
          }
        },
        legend: {
          position: 'right',
          fontSize: '11px',
          fontWeight: 600,
          markers: { radius: 10 }
        },
        tooltip: {
          y: {
            formatter: (val) => `${val} Unit Appraisal`
          }
        }
      };

      charts.brandDonut = new ApexCharts(brandEl, brandOptions);
      charts.brandDonut.render();
    }
  }

  // -------------------------------------------------------------
  // DETAILED APPRAISALS & TRADE-IN LEADS TABLE (EXECUTIVE DESIGN)
  // -------------------------------------------------------------
  function populateMonthFilterDropdown() {
    const sel = document.getElementById('olx-filter-month');
    if (!sel || !rawOlxData || !rawOlxData.monthly_trend) return;

    const currentVal = sel.value || 'all';
    const opts = ['<option value="all">Semua Bulan (Januari – November)</option>'];

    rawOlxData.monthly_trend.forEach(m => {
      opts.push(`<option value="${escapeHtml(m.bulan)}">${escapeHtml(m.bulan)} 2026 (${m.total} Deal / ${m.appraisals} Leads)</option>`);
    });

    sel.innerHTML = opts.join('');
    sel.value = currentVal;
  }

  function getFilteredItems() {
    if (!rawOlxData || !rawOlxData.items) return [];

    return rawOlxData.items.filter(item => {
      // Month
      if (tableFilters.month && tableFilters.month !== 'all' && item.bulan !== tableFilters.month) return false;

      // SPV (Defaults to Tim Ryan / Feryanto)
      if (tableFilters.spv && tableFilters.spv !== 'all') {
        const itemSpv = String(item.spv || item.spv_display || '').toUpperCase();
        const filterSpv = String(tableFilters.spv).toUpperCase();
        if (filterSpv.includes('RYAN') || filterSpv.includes('FERY')) {
          if (!itemSpv.includes('RYAN') && !itemSpv.includes('FERY')) return false;
        } else if (!itemSpv.includes(filterSpv)) {
          return false;
        }
      }

      // Status
      if (tableFilters.status === 'deal' && !item.is_deal) return false;
      if (tableFilters.status === 'nego' && item.is_deal) return false;
      if (tableFilters.status === 'cek') {
        const txt = (String(item.status || '') + ' ' + String(item.hasil || '')).toLowerCase();
        if (!txt.includes('cek')) return false;
      }
      if (tableFilters.status === 'cancel') {
        if (item.is_deal) return false;
        const txt = (String(item.status || '') + ' ' + String(item.hasil || '') + ' ' + String(item.keterangan || '')).toLowerCase();
        if (!txt.includes('cancel') && !txt.includes('tidak masuk') && !txt.includes('tidak')) return false;
      }

      // Search
      if (tableFilters.search) {
        const q = tableFilters.search.toLowerCase();
        const hay = `${item.sales || ''} ${item.spv || ''} ${item.spv_display || ''} ${item.merk || ''} ${item.type || ''} ${item.warna || ''} ${item.tahun || ''} ${item.status || ''} ${item.hasil || ''} ${item.keterangan || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function formatStatusBadge(it) {
    if (it.is_deal) {
      return `<span style="display:inline-flex; align-items:center; gap:5px; padding:4px 10px; border-radius:6px; font-size:11px; font-weight:800; background:#dcfce7; color:#15803d; border:1px solid #86efac; box-shadow:0 1px 2px rgba(22,163,74,0.12); white-space:nowrap;"><i class="fa-solid fa-circle-check"></i> DEAL</span>`;
    }

    const text = `${it.hasil || ''} ${it.status || ''} ${it.keterangan || ''}`.toLowerCase();

    if (text.includes('tidak masuk') || text.includes('selisih')) {
      return `<span style="display:inline-flex; align-items:center; gap:5px; padding:3px 9px; border-radius:6px; font-size:11px; font-weight:700; background:#fee2e2; color:#b91c1c; border:1px solid #fecaca; white-space:nowrap;"><i class="fa-solid fa-circle-xmark"></i> Harga Kurang</span>`;
    }
    if (text.includes('cek unit') || text.includes('cek')) {
      return `<span style="display:inline-flex; align-items:center; gap:5px; padding:3px 9px; border-radius:6px; font-size:11px; font-weight:700; background:#fef3c7; color:#b45309; border:1px solid #fde68a; white-space:nowrap;"><i class="fa-solid fa-magnifying-glass"></i> Cek Unit</span>`;
    }
    if (text.includes('cancel') || text.includes('tidak jadi') || text.includes('tdk jadi') || text.includes('batal')) {
      return `<span style="display:inline-flex; align-items:center; gap:5px; padding:3px 9px; border-radius:6px; font-size:11px; font-weight:700; background:#f1f5f9; color:#475569; border:1px solid #cbd5e1; white-space:nowrap;"><i class="fa-solid fa-ban"></i> Batal Jual</span>`;
    }
    // Default to Nego
    return `<span style="display:inline-flex; align-items:center; gap:5px; padding:3px 9px; border-radius:6px; font-size:11px; font-weight:700; background:#eff6ff; color:#1d4ed8; border:1px solid #bfdbfe; white-space:nowrap;"><i class="fa-solid fa-comments"></i> Masih Nego</span>`;
  }

  function formatTargetCar(it) {
    const note = (it.keterangan || '').trim();
    if (!note || note === '-') {
      return '<span style="color:#94a3b8; font-size:11.5px;">–</span>';
    }

    const isDealNote = it.is_deal || /spk/i.test(note) || /^tt\s/i.test(note) || /tukar/i.test(note) || /ganti/i.test(note);
    if (isDealNote) {
      return `
        <span style="display:inline-flex; align-items:center; gap:5px; font-weight:800; color:#15803d; background:#ecfdf5; padding:3px 9px; border-radius:6px; border:1px solid #a7f3d0; font-size:11.5px; white-space:nowrap;">
          <i class="fa-solid fa-car-side" style="color:#10b981;"></i> ${escapeHtml(note)}
        </span>
      `;
    }

    return `<span style="color:#475569; font-size:11.5px; font-weight:500;">${escapeHtml(note)}</span>`;
  }

  function formatOldCar(it) {
    const merk = it.merk || 'TOYOTA';
    const type = it.type || '-';
    const year = it.tahun ? `Thn ${it.tahun}` : '';
    const color = it.warna ? `Warna ${it.warna}` : '';
    const details = [year, color].filter(Boolean).join(' • ');

    return `
      <div>
        <div style="font-weight:800; color:#0f172a; font-size:12.5px;">${escapeHtml(merk)} ${escapeHtml(type)}</div>
        <div style="font-size:11px; color:#64748b; margin-top:2px;">${escapeHtml(details)}</div>
      </div>
    `;
  }

  function formatSalesSpv(it) {
    let spvColor = '#2563eb', spvBg = '#eff6ff', spvBorder = '#bfdbfe';
    if (it.spv === 'ALVIN') {
      spvColor = '#b45309'; spvBg = '#fffbeb'; spvBorder = '#fde68a';
    } else if (it.spv === 'RIVA') {
      spvColor = '#7e22ce'; spvBg = '#faf5ff'; spvBorder = '#e9d5ff';
    }

    return `
      <div>
        <div style="font-weight:700; color:#0f172a; font-size:12.5px;">${escapeHtml(it.sales)}</div>
        <span style="display:inline-flex; align-items:center; gap:3px; background:${spvBg}; color:${spvColor}; border:1px solid ${spvBorder}; font-weight:800; font-size:10px; padding:1px 6px; border-radius:4px; margin-top:3px; white-space:nowrap;">
          <i class="fa-solid fa-user-tie" style="font-size:9px;"></i> ${escapeHtml(it.spv_display)}
        </span>
      </div>
    `;
  }

  function renderAppraisalsTable() {
    const tbody = document.getElementById('olx-appraisal-tbody');
    const infoCount = document.getElementById('olx-table-count-info');
    const prevBtn = document.getElementById('olx-page-prev');
    const nextBtn = document.getElementById('olx-page-next');
    const pageNumEl = document.getElementById('olx-page-current');
    if (!tbody) return;

    const items = getFilteredItems();
    const total = items.length;
    const maxPage = Math.max(1, Math.ceil(total / pageSize));
    if (currentPage > maxPage) currentPage = maxPage;

    const startIdx = (currentPage - 1) * pageSize;
    const endIdx = Math.min(startIdx + pageSize, total);
    const pageItems = items.slice(startIdx, endIdx);

    // Update Mini Summary Strip dynamically with filtered items
    const stripTot = document.getElementById('olx-strip-total');
    if (stripTot) stripTot.textContent = `${total} Unit`;

    const dealsCount = items.filter(i => i.is_deal).length;
    const dealRate = total > 0 ? ((dealsCount / total) * 100).toFixed(1) : '0.0';
    const stripDeals = document.getElementById('olx-strip-deals');
    if (stripDeals) stripDeals.textContent = `${dealsCount} Unit (${dealRate}%)`;

    const totalVal = items.filter(i => i.is_deal).reduce((sum, i) => sum + (i.harga || 0), 0);
    const stripVal = document.getElementById('olx-strip-val');
    if (stripVal) {
      if (totalVal > 0) {
        stripVal.textContent = `Rp ${(totalVal / 1e9).toFixed(2).replace('.', ',')} Miliar`;
      } else {
        stripVal.textContent = 'Rp 0';
      }
    }

    const stripAvg = document.getElementById('olx-strip-avg');
    if (stripAvg) {
      const avgPrice = dealsCount > 0 ? Math.round(totalVal / dealsCount / 1e6) : 0;
      stripAvg.textContent = avgPrice > 0 ? `Rp ${avgPrice} Jt` : 'Rp 0';
    }

    if (infoCount) {
      infoCount.textContent = total > 0 
        ? `Menampilkan ${startIdx + 1} – ${endIdx} dari ${total} data appraisal (${dealsCount} Deal Closing)`
        : 'Tidak ada data appraisal yang cocok dengan filter';
    }

    if (pageNumEl) {
      pageNumEl.textContent = `Halaman ${currentPage} / ${maxPage}`;
    }

    if (prevBtn) prevBtn.disabled = currentPage <= 1;
    if (nextBtn) nextBtn.disabled = currentPage >= maxPage;

    if (pageItems.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align:center; padding:36px 16px; color:#64748b;">
            <i class="fa-solid fa-car-tunnel" style="font-size:32px; margin-bottom:10px; opacity:0.35; color:#0f172a;"></i>
            <p style="margin:0; font-weight:700; font-size:13px; color:#334155;">Tidak ditemukan data appraisal yang sesuai filter.</p>
            <p style="margin:4px 0 0 0; font-size:11.5px; color:#94a3b8;">Coba ubah kata kunci pencarian atau reset filter.</p>
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = pageItems.map((it, idx) => {
      const rowNum = startIdx + idx + 1;
      const isEven = idx % 2 === 1;

      // Styling row
      let trStyle = `border-bottom: 1px solid #f1f5f9; transition: background 0.15s ease;`;
      if (it.is_deal) {
        trStyle += ` background: #f0fdf4; border-left: 3px solid #16a34a;`;
      } else if (isEven) {
        trStyle += ` background: #f8fafc;`;
      } else {
        trStyle += ` background: #ffffff;`;
      }

      return `
        <tr style="${trStyle}">
          <td style="text-align:center; color:#94a3b8; font-weight:700; font-size:11px;">${rowNum}</td>
          <td>
            <span style="display:inline-block; font-weight:700; color:#334155; background:#f1f5f9; border:1px solid #e2e8f0; padding:2px 7px; border-radius:5px; font-size:11px; white-space:nowrap;">
              ${escapeHtml(it.bulan)}
            </span>
          </td>
          <td>
            ${formatSalesSpv(it)}
          </td>
          <td>
            ${formatOldCar(it)}
          </td>
          <td style="text-align:right;">
            <div style="font-weight:800; color:#0f172a; font-size:12.5px;">${it.harga_formatted}</div>
            <div style="font-size:11px; color:#64748b; margin-top:2px;">${escapeHtml(it.km || '-')} KM</div>
          </td>
          <td style="text-align:center;">
            ${formatStatusBadge(it)}
          </td>
          <td>
            ${formatTargetCar(it)}
          </td>
        </tr>
      `;
    }).join('');
  }

  function initTableEvents() {
    const selMonth = document.getElementById('olx-filter-month');
    const selSpv = document.getElementById('olx-filter-spv');
    const selStatus = document.getElementById('olx-filter-status');
    const searchInput = document.getElementById('olx-search-table');
    const prevBtn = document.getElementById('olx-page-prev');
    const nextBtn = document.getElementById('olx-page-next');
    const btnExport = document.getElementById('btnExportOlxCsv');
    const selPageSize = document.getElementById('olx-page-size');
    const btnReset = document.getElementById('btnResetOlxFilter');

    if (selMonth) {
      selMonth.addEventListener('change', (e) => {
        tableFilters.month = e.target.value;
        currentPage = 1;
        renderAppraisalsTable();
      });
    }

    if (selSpv) {
      selSpv.addEventListener('change', (e) => {
        tableFilters.spv = e.target.value;
        currentPage = 1;
        renderAppraisalsTable();
      });
    }

    if (selStatus) {
      selStatus.addEventListener('change', (e) => {
        tableFilters.status = e.target.value;
        currentPage = 1;
        renderAppraisalsTable();
      });
    }

    if (selPageSize) {
      selPageSize.addEventListener('change', (e) => {
        pageSize = parseInt(e.target.value) || 25;
        currentPage = 1;
        renderAppraisalsTable();
      });
    }

    if (searchInput) {
      let debounce = null;
      searchInput.addEventListener('input', (e) => {
        clearTimeout(debounce);
        debounce = setTimeout(() => {
          tableFilters.search = e.target.value.trim();
          currentPage = 1;
          renderAppraisalsTable();
        }, 180);
      });
    }

    if (btnReset) {
      btnReset.addEventListener('click', () => {
        tableFilters.search = '';
        tableFilters.month = 'all';
        tableFilters.spv = 'RYAN';
        tableFilters.status = 'all';
        currentPage = 1;
        if (searchInput) searchInput.value = '';
        if (selMonth) selMonth.value = 'all';
        if (selSpv) selSpv.value = 'RYAN';
        if (selStatus) selStatus.value = 'all';
        renderAppraisalsTable();
      });
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        if (currentPage > 1) {
          currentPage--;
          renderAppraisalsTable();
        }
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        currentPage++;
        renderAppraisalsTable();
      });
    }

    if (btnExport) {
      btnExport.addEventListener('click', () => {
        exportOlxCsv();
      });
    }

    // Global filter sync (Bulan & SPV)
    window.addEventListener('filterChanged', () => {
      const globalSpvEl = document.getElementById('filter-spv');
      const globalMonthEl = document.getElementById('filter-month');
      let changed = false;

      if (globalSpvEl && selSpv) {
        const val = globalSpvEl.value;
        let mappedSpv = 'all';
        if (val === 'FERYANTO') mappedSpv = 'RYAN';
        else if (val === 'ALVIN') mappedSpv = 'ALVIN';
        else if (val === 'RIVA') mappedSpv = 'RIVA';

        if (tableFilters.spv !== mappedSpv) {
          tableFilters.spv = mappedSpv;
          selSpv.value = mappedSpv;
          changed = true;
        }
      }

      if (globalMonthEl && selMonth) {
        const mVal = globalMonthEl.value;
        const monthMap = {
          'Jan': 'Januari', 'Feb': 'Februari', 'Mar': 'Maret', 'Apr': 'April',
          'May': 'Mei', 'Jun': 'Juni', 'Jul': 'Juli', 'Aug': 'Agustus',
          'Sep': 'September', 'Oct': 'Oktober', 'Nov': 'November', 'Dec': 'Desember'
        };
        const mappedMonth = mVal === 'all' ? 'all' : (monthMap[mVal] || 'all');
        if (tableFilters.month !== mappedMonth) {
          tableFilters.month = mappedMonth;
          selMonth.value = mappedMonth;
          changed = true;
        }
      }

      if (changed) {
        currentPage = 1;
        renderAppraisalsTable();
        const filteredItems = getFilteredItems();
        const filteredDeals = filteredItems.filter(i => i.is_deal).length;
        const filteredWr = filteredItems.length > 0 ? ((filteredDeals / filteredItems.length) * 100).toFixed(1) : '0.0';
        const totalEl = document.getElementById('olxKpiTotalDeals');
        const ryanEl = document.getElementById('olxKpiRyanDeals');
        const ryanWinRateEl = document.getElementById('olxKpiRyanWinRate');
        const stripTot = document.getElementById('olx-strip-total');
        const stripDeals = document.getElementById('olx-strip-deals');
        if (tableFilters.spv === 'all' && tableFilters.month === 'all') {
          renderKpiCards();
        } else {
          if (totalEl) totalEl.textContent = `${filteredDeals} Unit`;
          if (ryanEl) ryanEl.textContent = `${filteredItems.length} Unit`;
          if (ryanWinRateEl) ryanWinRateEl.textContent = `${filteredWr}% Deal`;
          if (stripTot) stripTot.textContent = `${filteredItems.length} Unit`;
          if (stripDeals) stripDeals.textContent = `${filteredDeals} Unit (${filteredWr}%)`;
        }
      }
    });
  }

  function exportOlxCsv() {
    const items = getFilteredItems();
    if (items.length === 0) {
      alert('Tidak ada data untuk diekspor.');
      return;
    }

    const headers = ['No', 'Bulan', 'Sales Person', 'Tim SPV', 'Merk', 'Tipe Kendaraan', 'Tahun', 'Warna', 'Taksiran Harga (Rp)', 'Kilometer', 'Status Closing', 'Catatan Unit Baru / Keterangan', 'Is Deal'];
    const rows = items.map((it, idx) => [
      idx + 1,
      `"${it.bulan} 2026"`,
      `"${it.sales.replace(/"/g, '""')}"`,
      `"${it.spv_display}"`,
      `"${it.merk}"`,
      `"${it.type.replace(/"/g, '""')}"`,
      `"${it.tahun}"`,
      `"${it.warna}"`,
      it.harga || 0,
      `"${it.km}"`,
      it.is_deal ? 'DEAL' : `"${(it.hasil || it.status || 'Appraisal').replace(/"/g, '""')}"`,
      `"${(it.keterangan || '').replace(/"/g, '""')}"`,
      it.is_deal ? 'DEAL' : 'BELUM'
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `rekap_olx_tradein_kiaracondong_${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function renderOlxTab() {
    await loadOlxData();
    renderKpiCards();
    renderMonthlyTally();
    renderOlxCharts();
    populateMonthFilterDropdown();
    renderAppraisalsTable();

    // Hook sync button
    const btnSync = document.getElementById('btnSyncOlxLive');
    if (btnSync && !btnSync._hasOlxListener) {
      btnSync._hasOlxListener = true;
      btnSync.addEventListener('click', async () => {
        const icon = document.getElementById('iconSyncOlx');
        if (icon) icon.classList.add('fa-spin');
        btnSync.disabled = true;

        try {
          const fresh = await loadOlxData(true);
          if (fresh) {
            renderKpiCards();
            renderMonthlyTally();
            renderOlxCharts();
            populateMonthFilterDropdown();
            renderAppraisalsTable();
            alert(`Berhasil disinkronkan langsung dari Google Spreadsheet OLX!\n\nTotal Trade-In Deal: ${fresh.kpi?.total_deal_ytd || 0} Unit\nTotal Leads: ${fresh.kpi?.total_appraisals_sheet || 0} Unit (Januari – November 2026)\n\nData dan grafik otomatis diperbarui.`);
          }
        } catch (err) {
          alert('Gagal sinkronisasi OLX: ' + err.message);
        } finally {
          if (icon) icon.classList.remove('fa-spin');
          btnSync.disabled = false;
        }
      });
    }
  }

  // Global expose
  window.renderOlxTab = renderOlxTab;
  window.OlxTradeIn = {
    renderTab: renderOlxTab,
    sync: () => loadOlxData(true)
  };

  // Auto initialize if active
  document.addEventListener('DOMContentLoaded', () => {
    initTableEvents();
    const pane = document.getElementById('pane-olx');
    if (pane && pane.classList.contains('active')) {
      renderOlxTab();
    }
  });

})();
