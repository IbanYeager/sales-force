/**
 * SPM FLEET MODULE - TUNAS TOYOTA KIARACONDONG
 * Source: SPM Fleet Format Submission - KIRCON  20 AGUSTUS 2026.xlsx
 * Khusus Dashboard SPV Ryan (Feryanto)
 */

(function () {
  'use strict';

  let rawFleetData = null;
  let allRecords = [];
  let filteredRecords = [];
  let currentPage = 1;
  let pageSize = 25;
  let searchKeyword = '';
  let filterSpv = 'all';
  let filterModel = 'all';
  let filterDoPlan = 'all';

  const FLEET_LS_KEY = 'tunas_ryan_sync_v4_spm_fleet';

  async function loadFleetData(forceRefresh = false) {
    if (rawFleetData && Array.isArray(rawFleetData.records) && !forceRefresh) return rawFleetData;

    if (!forceRefresh) {
      try {
        const cached = localStorage.getItem(FLEET_LS_KEY);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed && parsed.data && Array.isArray(parsed.data.records) && parsed.data.records.length > 0) {
            rawFleetData = parsed.data;
          }
        }
      } catch (eLs) {}
    }

    try {
      const url = '/api/spm-fleet' + (forceRefresh ? '?refresh=1&t=' + Date.now() : '?t=' + Date.now());
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        if (json && Array.isArray(json.records)) {
          rawFleetData = json;
          try { localStorage.setItem(FLEET_LS_KEY, JSON.stringify({ synced_at: Date.now(), data: json })); } catch (eS) {}
          return rawFleetData;
        }
      }
    } catch (e) {
      console.warn('API /api/spm-fleet tidak tersedia, menggunakan fallback lokal:', e.message);
    }

    if (rawFleetData && Array.isArray(rawFleetData.records)) return rawFleetData;

    const pathsToTry = [
      'data/spm_fleet.json',
      './data/spm_fleet.json',
      '../data/spm_fleet.json',
      '/data/spm_fleet.json',
      'data/ryan_spm_fleet.json',
      'ryan/data/spm_fleet.json'
    ];

    for (const p of pathsToTry) {
      try {
        const resLocal = await fetch(p + '?v=' + Date.now());
        if (resLocal.ok) {
          const localJson = await resLocal.json();
          if (localJson && Array.isArray(localJson.records)) {
            rawFleetData = localJson;
            try { localStorage.setItem(FLEET_LS_KEY, JSON.stringify({ synced_at: Date.now(), data: localJson })); } catch (eS2) {}
            return rawFleetData;
          }
        }
      } catch (e2) {}
    }

    return null;
  }

  function renderKpiCards(recs) {
    const totalPlan = recs.reduce((s, r) => s + (r.fleet_plan_qty || 0), 0);
    const totalStock = recs.reduce((s, r) => s + (r.dlr_stock_qty || 0), 0);
    const customerSet = new Set(recs.map(r => r.customer).filter(Boolean));
    const ryanUnits = recs.filter(r => r.is_ryan_team || (r.spv && (r.spv.includes('FERY') || r.spv.includes('RYAN')))).reduce((s, r) => s + (r.fleet_plan_qty || 0), 0);

    const elPlan = document.getElementById('spm-fleet-kpi-total-plan');
    const elCust = document.getElementById('spm-fleet-kpi-total-cust');
    const elStock = document.getElementById('spm-fleet-kpi-total-stock');
    const elRyan = document.getElementById('spm-fleet-kpi-ryan-units');

    if (elPlan) elPlan.textContent = totalPlan + ' Unit';
    if (elCust) elCust.textContent = customerSet.size + ' Perusahaan';
    if (elStock) elStock.textContent = totalStock + ' Unit Ready';
    if (elRyan) elRyan.textContent = ryanUnits + ' Unit';
  }

  function populateFilterOptions(recs) {
    const elSpv = document.getElementById('spm-fleet-filter-spv');
    const elModel = document.getElementById('spm-fleet-filter-model');
    const elDo = document.getElementById('spm-fleet-filter-do');

    if (elSpv && elSpv.options.length <= 1) {
      const spvs = new Set();
      recs.forEach(r => { if (r.spv_display) spvs.add(r.spv_display); });
      spvs.forEach(s => {
        const opt = document.createElement('option');
        opt.value = s;
        opt.textContent = s;
        elSpv.appendChild(opt);
      });
    }

    if (elModel && elModel.options.length <= 1) {
      const models = new Set();
      recs.forEach(r => { if (r.model_group) models.add(r.model_group); });
      models.forEach(m => {
        const opt = document.createElement('option');
        opt.value = m;
        opt.textContent = m;
        elModel.appendChild(opt);
      });
    }

    if (elDo && elDo.options.length <= 1) {
      const dos = new Set();
      recs.forEach(r => { if (r.do_plan) dos.add(r.do_plan); });
      dos.forEach(d => {
        const opt = document.createElement('option');
        opt.value = d;
        opt.textContent = 'DO Plan: ' + d;
        elDo.appendChild(opt);
      });
    }
  }

  function applyFleetFilters() {
    filteredRecords = allRecords.filter(r => {
      // Keyword
      if (searchKeyword) {
        const kw = searchKeyword.toLowerCase();
        const text = [
          r.customer,
          r.model_type,
          r.model_group,
          r.sales_person,
          r.spv_display,
          r.color,
          r.do_plan,
          r.tender_status,
          r.remarks
        ].filter(Boolean).join(' ').toLowerCase();
        if (!text.includes(kw)) return false;
      }

      // SPV
      if (filterSpv !== 'all') {
        if (filterSpv === 'ryan_only') {
          if (!r.is_ryan_team && !(r.spv && (r.spv.includes('FERY') || r.spv.includes('RYAN')))) return false;
        } else if (r.spv_display !== filterSpv) {
          return false;
        }
      }

      // Model
      if (filterModel !== 'all' && r.model_group !== filterModel) {
        return false;
      }

      // DO Plan
      if (filterDoPlan !== 'all' && r.do_plan !== filterDoPlan) {
        return false;
      }

      return true;
    });

    currentPage = 1;
    renderKpiCards(filteredRecords);
    renderFleetTable();
    renderBreakdownPills(filteredRecords);
  }

  function renderBreakdownPills(recs) {
    const elContainer = document.getElementById('spm-fleet-breakdown-container');
    if (!elContainer) return;

    const byModel = {};
    const byDo = {};
    recs.forEach(r => {
      byModel[r.model_group] = (byModel[r.model_group] || 0) + (r.fleet_plan_qty || 1);
      byDo[r.do_plan] = (byDo[r.do_plan] || 0) + (r.fleet_plan_qty || 1);
    });

    let html = `
      <div style="display: flex; gap: 12px; flex-wrap: wrap; margin-bottom: 16px; align-items: center;">
        <span style="font-size: 12px; font-weight: 700; color: #475569; display: flex; align-items: center; gap: 6px;">
          <i class="fa-solid fa-chart-pie" style="color: #0d9488;"></i> Komposisi Model:
        </span>
    `;

    for (const [m, count] of Object.entries(byModel)) {
      html += `
        <span style="background: #f0fdfa; border: 1px solid #ccfbf1; color: #0f766e; font-size: 11px; font-weight: 700; padding: 3px 10px; border-radius: 999px;">
          ${m}: ${count} Unit
        </span>
      `;
    }

    html += `
        <span style="font-size: 12px; font-weight: 700; color: #475569; margin-left: 10px; display: flex; align-items: center; gap: 6px;">
          <i class="fa-solid fa-calendar-check" style="color: #2563eb;"></i> Timeline DO:
        </span>
    `;

    for (const [d, count] of Object.entries(byDo)) {
      html += `
        <span style="background: #eff6ff; border: 1px solid #dbeafe; color: #1e40af; font-size: 11px; font-weight: 700; padding: 3px 10px; border-radius: 999px;">
          ${d}: ${count} Unit
        </span>
      `;
    }

    html += `</div>`;
    elContainer.innerHTML = html;
  }

  function renderFleetTable() {
    const tbody = document.getElementById('spm-fleet-table-tbody');
    const paginationInfo = document.getElementById('spm-fleet-pagination-info');
    if (!tbody) return;

    if (filteredRecords.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="12" style="text-align: center; padding: 36px 16px; color: #64748b; font-size: 13px;">
            <i class="fa-solid fa-inbox" style="font-size: 28px; margin-bottom: 8px; color: #cbd5e1; display: block;"></i>
            Tidak ada data SPM Fleet yang sesuai dengan filter pencarian.
          </td>
        </tr>
      `;
      if (paginationInfo) paginationInfo.textContent = 'Menampilkan 0 data';
      return;
    }

    const total = filteredRecords.length;
    const startIdx = (currentPage - 1) * pageSize;
    const endIdx = Math.min(startIdx + pageSize, total);
    const pageRecords = filteredRecords.slice(startIdx, endIdx);

    let html = '';
    pageRecords.forEach((r, idx) => {
      const isRyan = r.is_ryan_team || (r.spv && (r.spv.includes('FERY') || r.spv.includes('RYAN')));
      const rowBg = isRyan ? 'background-color: #f0fdf4;' : (idx % 2 === 1 ? 'background-color: #f8fafc;' : 'background-color: #ffffff;');
      
      // Tender Status badge
      const isNonTender = (r.tender_status || '').toLowerCase().includes('non');
      const tenderBadge = isNonTender
        ? `<span style="background: #dcfce7; color: #166534; font-size: 11px; font-weight: 700; padding: 3px 8px; border-radius: 6px; display: inline-block;">Non-Tender</span>`
        : `<span style="background: #e0f2fe; color: #0369a1; font-size: 11px; font-weight: 700; padding: 3px 8px; border-radius: 6px; display: inline-block;">Tender</span>`;

      // PO Status badge
      const poBadge = `<span style="background: #fef3c7; color: #92400e; font-size: 11px; font-weight: 700; padding: 3px 8px; border-radius: 6px; display: inline-block;"><i class="fa-regular fa-clock" style="margin-right: 3px;"></i>${r.po_status || 'Plan'}</span>`;

      // SPV / Sales badge
      const salesDisplay = isRyan
        ? `<div style="font-weight: 800; color: #166534;"><i class="fa-solid fa-star" style="color: #eab308; margin-right: 4px; font-size: 10px;"></i>${r.sales_person || '-'}</div><div style="font-size: 11px; color: #15803d; font-weight: 700;">Tim Ryan (Feryanto)</div>`
        : `<div style="font-weight: 700; color: #1e293b;">${r.sales_person || '-'}</div><div style="font-size: 11px; color: #64748b;">${r.spv_display || '-'}</div>`;

      // Stock badge
      const stockBadge = (r.dlr_stock_qty > 0)
        ? `<span style="background: #dbeafe; color: #1e40af; font-size: 11px; font-weight: 800; padding: 2px 7px; border-radius: 4px;"><i class="fa-solid fa-check" style="margin-right: 3px;"></i>${r.dlr_stock_qty} Unit</span>`
        : `<span style="color: #94a3b8; font-size: 11px; font-weight: 600;">Indent</span>`;

      html += `
        <tr style="${rowBg} border-bottom: 1px solid #e2e8f0; transition: background-color 0.15s ease;">
          <td style="padding: 12px 14px; text-align: center; font-weight: 700; color: #475569; font-size: 12px;">${r.no}</td>
          <td style="padding: 12px 14px; font-size: 12px; color: #334155; white-space: nowrap;">
            <div style="font-weight: 700;">${r.date_entry_formatted || r.date_entry}</div>
            <div style="font-size: 10px; color: #94a3b8;">Entry Date</div>
          </td>
          <td style="padding: 12px 14px; font-size: 12px;">
            <div style="font-weight: 800; color: #0f172a;">${r.customer}</div>
            <div style="font-size: 11px; color: #64748b;">${r.tender_name || 'Fleet Corporate'}</div>
          </td>
          <td style="padding: 12px 14px; font-size: 12px;">
            <div style="font-weight: 700; color: #0f766e;">${r.model_type}</div>
            <div style="font-size: 11px; color: #64748b;">Warna: <strong>${r.color}</strong></div>
          </td>
          <td style="padding: 12px 14px; text-align: center;">${tenderBadge}</td>
          <td style="padding: 12px 14px; text-align: center; font-size: 13px; font-weight: 800; color: #0f172a;">${r.fleet_plan_qty} Unit</td>
          <td style="padding: 12px 14px; text-align: center;">${stockBadge}</td>
          <td style="padding: 12px 14px; text-align: center;">${poBadge}</td>
          <td style="padding: 12px 14px; font-size: 12px; text-align: center;">
            <span style="background: #f1f5f9; color: #334155; padding: 3px 8px; border-radius: 6px; font-weight: 700; font-size: 11px;">
              ${r.do_plan}
            </span>
          </td>
          <td style="padding: 12px 14px; font-size: 12px;">${salesDisplay}</td>
          <td style="padding: 12px 14px; font-size: 11px; color: #475569; max-width: 200px;">
            ${r.remarks || '-'}
          </td>
        </tr>
      `;
    });

    tbody.innerHTML = html;

    if (paginationInfo) {
      paginationInfo.textContent = `Menampilkan ${startIdx + 1} - ${endIdx} dari ${total} pengajuan SPM Fleet`;
    }

    const btnPrev = document.getElementById('spm-fleet-btn-prev');
    const btnNext = document.getElementById('spm-fleet-btn-next');
    if (btnPrev) btnPrev.disabled = currentPage <= 1;
    if (btnNext) btnNext.disabled = endIdx >= total;
  }

  function exportFleetCsv() {
    if (filteredRecords.length === 0) {
      alert('Tidak ada data SPM Fleet untuk diekspor.');
      return;
    }

    const headers = [
      'No',
      'Tanggal Entry',
      'Dealer',
      'Cabang',
      'Customer Fleet',
      'Model Kendaraan',
      'Warna',
      'Status Tender',
      'Fleet Plan Qty',
      'Stock Ready',
      'PO Status',
      'DO Plan',
      'Sales Person',
      'SPV',
      'Keterangan'
    ];

    const csvRows = [headers.join(',')];

    filteredRecords.forEach(r => {
      const row = [
        r.no,
        `"${r.date_entry_formatted || r.date_entry}"`,
        `"${r.dealer}"`,
        `"${r.branch}"`,
        `"${r.customer}"`,
        `"${r.model_type}"`,
        `"${r.color}"`,
        `"${r.tender_status}"`,
        r.fleet_plan_qty,
        r.dlr_stock_qty,
        `"${r.po_status}"`,
        `"${r.do_plan}"`,
        `"${r.sales_person}"`,
        `"${r.spv_display}"`,
        `"${(r.remarks || '').replace(/"/g, '""')}"`
      ];
      csvRows.push(row.join(','));
    });

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + encodeURIComponent(csvRows.join('\n'));
    const link = document.createElement('a');
    link.setAttribute('href', csvContent);
    link.setAttribute('download', `SPM_Fleet_Tunas_Toyota_Kircon_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function setupFleetEventListeners() {
    const elSearch = document.getElementById('spm-fleet-search');
    const elSpv = document.getElementById('spm-fleet-filter-spv');
    const elModel = document.getElementById('spm-fleet-filter-model');
    const elDo = document.getElementById('spm-fleet-filter-do');
    const btnRyanQuick = document.getElementById('spm-fleet-btn-ryan-quick');
    const btnReset = document.getElementById('spm-fleet-btn-reset');
    const btnRefresh = document.getElementById('spm-fleet-btn-refresh');
    const btnExport = document.getElementById('spm-fleet-btn-export');
    const btnPrev = document.getElementById('spm-fleet-btn-prev');
    const btnNext = document.getElementById('spm-fleet-btn-next');

    if (elSearch) {
      elSearch.addEventListener('input', (e) => {
        searchKeyword = e.target.value.trim();
        applyFleetFilters();
      });
    }

    if (elSpv) {
      elSpv.addEventListener('change', (e) => {
        filterSpv = e.target.value;
        applyFleetFilters();
      });
    }

    if (elModel) {
      elModel.addEventListener('change', (e) => {
        filterModel = e.target.value;
        applyFleetFilters();
      });
    }

    if (elDo) {
      elDo.addEventListener('change', (e) => {
        filterDoPlan = e.target.value;
        applyFleetFilters();
      });
    }

    if (btnRyanQuick) {
      btnRyanQuick.addEventListener('click', () => {
        filterSpv = 'ryan_only';
        if (elSpv) elSpv.value = 'Tim Ryan (Feryanto)';
        applyFleetFilters();
      });
    }

    if (btnReset) {
      btnReset.addEventListener('click', () => {
        searchKeyword = '';
        filterSpv = 'all';
        filterModel = 'all';
        filterDoPlan = 'all';
        if (elSearch) elSearch.value = '';
        if (elSpv) elSpv.value = 'all';
        if (elModel) elModel.value = 'all';
        if (elDo) elDo.value = 'all';
        applyFleetFilters();
      });
    }

    if (btnRefresh) {
      btnRefresh.addEventListener('click', async () => {
        btnRefresh.disabled = true;
        btnRefresh.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Memuat...`;
        await initSpmFleetModule(true);
        btnRefresh.disabled = false;
        btnRefresh.innerHTML = `<i class="fa-solid fa-rotate"></i> Sinkronkan Fleet`;
      });
    }

    if (btnExport) {
      btnExport.addEventListener('click', exportFleetCsv);
    }

    if (btnPrev) {
      btnPrev.addEventListener('click', () => {
        if (currentPage > 1) {
          currentPage--;
          renderFleetTable();
        }
      });
    }

    if (btnNext) {
      btnNext.addEventListener('click', () => {
        const total = filteredRecords.length;
        if (currentPage * pageSize < total) {
          currentPage++;
          renderFleetTable();
        }
      });
    }

    const syncGlobalFiltersToFleet = () => {
      const globalSpvEl = document.getElementById('filter-spv');
      const globalMonthEl = document.getElementById('filter-month');
      let changed = false;

      if (globalSpvEl) {
        const spvVal = globalSpvEl.value;
        let nextSpv = 'all';
        if (spvVal === 'FERYANTO') nextSpv = 'ryan_only';
        else if (spvVal === 'ALVIN') nextSpv = 'Tim Alvin';
        else if (spvVal === 'RIVA') nextSpv = 'Tim Riva';

        if (filterSpv !== nextSpv) {
          filterSpv = nextSpv;
          if (elSpv) {
            elSpv.value = nextSpv === 'ryan_only' ? 'Tim Ryan (Feryanto)' : nextSpv;
          }
          changed = true;
        }
      }

      if (globalMonthEl) {
        const mVal = globalMonthEl.value;
        const mMap = {
          Jan: 'Januari', Feb: 'Februari', Mar: 'Maret', Apr: 'April',
          May: 'Mei', Jun: 'Juni', Jul: 'Juli', Aug: 'Agustus',
          Sep: 'September', Oct: 'Oktober', Nov: 'November', Dec: 'Desember'
        };
        const nextDo = mVal === 'all' ? 'all' : (mMap[mVal] || 'all');
        if (filterDoPlan !== nextDo) {
          if (nextDo === 'all' || (elDo && Array.from(elDo.options).some(o => o.value === nextDo))) {
            filterDoPlan = nextDo;
            if (elDo) elDo.value = nextDo;
            changed = true;
          }
        }
      }

      if (changed && allRecords.length > 0) {
        applyFleetFilters();
      }
    };

    window.addEventListener('filterChanged', syncGlobalFiltersToFleet);
    syncGlobalFiltersToFleet();
  }

  let isInitialized = false;

  async function initSpmFleetModule(forceRefresh = false) {
    const data = await loadFleetData(forceRefresh);
    if (!data || !data.records) {
      console.warn('SPM Fleet: Gagal memuat data dari API maupun fallback lokal');
      return;
    }

    allRecords = data.records;
    filteredRecords = [...allRecords];

    populateFilterOptions(allRecords);
    renderKpiCards(allRecords);
    renderFleetTable();
    renderBreakdownPills(allRecords);

    if (!isInitialized) {
      setupFleetEventListeners();
      isInitialized = true;
    }
  }

  window.initSpmFleetModule = initSpmFleetModule;

  const checkAutoInitFleet = () => {
    const h = (window.location.hash || '').toLowerCase();
    const pane = document.getElementById('pane-spm-fleet');
    if (h.includes('spm-fleet') || h === '#fleet' || (pane && pane.classList.contains('active'))) {
      initSpmFleetModule();
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(checkAutoInitFleet, 80));
  } else {
    setTimeout(checkAutoInitFleet, 80);
  }
  window.addEventListener('hashchange', checkAutoInitFleet);

})();
