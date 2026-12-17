// kacab_monitoring.js — Tabel hierarki SPV → Sales dengan drill-down detail per sales.

let hierData = [];
let allExpanded = false;
const openSpvSet = new Set();

async function loadHierarchy() {
  const container = document.getElementById('hierContainer');
  try {
    const { hierarchy, periode, evaluasi_do_label } = await fetchBranchHierarchy();
    hierData = hierarchy;

    const periodeEl = document.getElementById('monPeriode');
    if (periodeEl && periode) {
      periodeEl.textContent = `Periode ${periode}${evaluasi_do_label ? ' | DO: ' + evaluasi_do_label : ''} — klik baris SPV untuk membuka daftar sales`;
    }

    applyHierFilters();
    loadKacabSpvDoSummary();

    // Auto-buka group jika datang dari dashboard dengan ?spv=Nama
    const params = new URLSearchParams(location.search);
    const target = params.get('spv');
    if (target) {
      const el = document.querySelector(`.hier-group[data-spv="${CSS.escape(target)}"]`);
      if (el) {
        openSpvSet.add(el.dataset.spv || target);
        el.classList.add('open');
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  } catch (e) {
    console.error('Gagal memuat hierarki:', e);
    container.innerHTML = '<p class="loading-state" style="color:var(--red);">Gagal memuat data hierarki cabang.</p>';
  }
}

function applyHierFilters() {
  const container = document.getElementById('hierContainer');
  const countEl = document.getElementById('hierCount');
  const q = (document.getElementById('searchHier')?.value || '').toLowerCase().trim();
  const statusFilter = document.getElementById('filterStatusSales')?.value || '';

  let totalSpv = 0;
  let totalSales = 0;

  const groupsHtml = hierData.map(g => {
    const spvMatch = g.spv.toLowerCase().includes(q);

    let team = g.team;
    if (statusFilter === 'Online') {
      team = team.filter(s => s.is_online);
    } else if (statusFilter === 'Offline') {
      team = team.filter(s => !s.is_online);
    }
    // Jika query cocok dengan nama SPV, tampilkan seluruh timnya;
    // jika tidak, saring sales berdasar query.
    if (q && !spvMatch) {
      team = team.filter(s => s.nama.toLowerCase().includes(q));
      if (team.length === 0) return '';
    }
    if (statusFilter && team.length === 0 && !spvMatch) return '';

    totalSpv++;
    totalSales += team.length;

    // Group otomatis terbuka saat sedang mencari atau sebelumnya dibuka user
    const openClass = (q || allExpanded || openSpvSet.has(g.spv)) ? 'open' : '';

    const salesRows = team.map(s => {
      const pSpk = s.target_spk > 0 ? Math.round((s.real_spk / s.target_spk) * 100) : 0;
      const pDo = s.target_do > 0 ? Math.round((s.real_do / s.target_do) * 100) : 0;
      const isSalesOnline = s.is_online === true || s.is_online === 1;
      const salesDotStyle = isSalesOnline
        ? 'background:#10b981; box-shadow:0 0 6px #10b981;'
        : 'background:#94a3b8;';

      const gapSpk = (s.gap_spk !== null && s.gap_spk !== undefined) ? s.gap_spk : (s.real_spk - s.target_spk);
      const gapDo = (s.gap_do !== null && s.gap_do !== undefined) ? s.gap_do : (s.real_do - s.target_do);
      const gapSpkColor = gapSpk >= 0 ? '#15803d' : '#dc2626';
      const gapDoColor = gapDo >= 0 ? '#15803d' : '#dc2626';
      const rating = (s.rating || '').toUpperCase();
      const ratingBadge = rating
        ? `<span style="font-size:9.5px; font-weight:800; padding:1px 6px; border-radius:4px; background:${rating === 'BAIK' ? '#dcfce7' : (rating === 'KURANG' ? '#fef3c7' : '#fee2e2')}; color:${rating === 'BAIK' ? '#15803d' : (rating === 'KURANG' ? '#b45309' : '#b91c1c')};">${escapeHtml(rating)}</span>`
        : '';

      return `
        <div class="hier-sale" onclick="openSalesDrill(${s.id})" role="button" tabindex="0"
          onkeydown="if(event.key==='Enter')openSalesDrill(${s.id})"
          aria-label="Lihat detail ${escapeHtml(s.nama)}">
          <div class="sale-ident">
            <img class="sale-avatar" src="${salesAvatarUrl(s)}" alt="${escapeHtml(s.nama)}" loading="lazy" onerror="this.onerror=null; this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(s.nama)}&background=f2f4f8&color=64748d';">
            <div class="info">
              <div class="nm" style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                <span class="status-dot" style="${salesDotStyle} width:8px; height:8px;" title="${isSalesOnline ? 'Sales Online Sekarang' : 'Offline'}"></span>
                <span>${escapeHtml(s.nama)}</span>
                ${isSalesOnline ? '<span style="font-size:9.5px; font-weight:800; background:#dcfce7; color:#15803d; padding:1px 5px; border-radius:4px;">Online</span>' : ''}
                ${ratingBadge}
              </div>
              <div class="sd" style="display:flex; align-items:center; gap:6px;">
                <span>${escapeHtml(s.tingkatan)}</span>
                <span style="color:#94a3b8; font-size:10px;">&middot; ${s.last_active_formatted || 'Offline'}</span>
              </div>
              ${s.review ? `<div style="font-size:10.5px; color:#475569; margin-top:3px; line-height:1.3;"><i class="fa-regular fa-comment-dots" style="color:#64748b; margin-right:4px;"></i>${escapeHtml(s.review)}</div>` : ''}
            </div>
          </div>
          <div class="mini-meter">
            <div class="mm-head"><span>SPK <small style="color:${gapSpkColor}; font-weight:800;">(${gapSpk >= 0 ? '+' : ''}${gapSpk})</small></span><b>${s.real_spk}/${s.target_spk}</b></div>
            <div class="track"><div class="fill blue" style="width:${Math.min(pSpk, 100)}%"></div></div>
          </div>
          <div class="mini-meter">
            <div class="mm-head"><span>DO <small style="color:${gapDoColor}; font-weight:800;">(${gapDo >= 0 ? '+' : ''}${gapDo})</small></span><b>${s.real_do}/${s.target_do}</b></div>
            <div class="track"><div class="fill red" style="width:${Math.min(pDo, 100)}%"></div></div>
          </div>
          <span class="ach-chip ${pctClass(pDo)}">${pDo}%</span>
          <button class="sale-detail-btn" aria-hidden="true" tabindex="-1"><i
              class="fa-solid fa-magnifying-glass-plus"></i></button>
        </div>`;
    }).join('');

    const isSpvOn = g.is_online === true || g.is_online === 1;
    const spvDotStyle = isSpvOn
      ? 'background:#10b981; box-shadow:0 0 8px #10b981;'
      : 'background:#94a3b8;';
    const onlineSalesInTeam = (g.online_sales || 0);

    return `
      <div class="hier-group ${openClass}" data-spv="${escapeHtml(g.spv)}">
        <div class="hier-spv" onclick="toggleGroup(this)" role="button" tabindex="0"
          onkeydown="if(event.key==='Enter')toggleGroup(this)" aria-label="Buka tim ${escapeHtml(g.spv)}">
          <div class="spv-ident">
            <div class="spv-avatar" style="position:relative;">
              ${spvInitials(g.spv)}
              <span style="position:absolute; bottom:0; right:0; width:9px; height:9px; border-radius:50%; border:2px solid white; ${spvDotStyle}"></span>
            </div>
            <div class="info">
              <div class="nm" style="display:flex; align-items:center; gap:8px;">
                <span style="font-weight:800;">${escapeHtml(g.spv)}</span>
                ${isSpvOn ? '<span style="font-size:10px; font-weight:800; background:#dcfce7; color:#15803d; padding:2px 8px; border-radius:6px; border:1px solid #86efac;">🟢 SPV Online</span>' : '<span style="font-size:10px; font-weight:600; background:#f1f5f9; color:#64748b; padding:2px 8px; border-radius:6px;">⚪ Offline</span>'}
              </div>
              <div class="sd">
                ${g.total_sales} sales &middot; <span style="color:#10b981; font-weight:700;">🟢 ${onlineSalesInTeam} Online</span>
              </div>
            </div>
          </div>
          <div class="mini-meter">
            <div class="mm-head"><span>SPK Tim</span><b>${g.real_spk}/${g.target_spk}</b></div>
            <div class="track"><div class="fill blue" style="width:${Math.min(g.pct_spk, 100)}%"></div></div>
          </div>
          <div class="mini-meter">
            <div class="mm-head"><span>DO Tim</span><b>${g.real_do}/${g.target_do}</b></div>
            <div class="track"><div class="fill red" style="width:${Math.min(g.pct_do, 100)}%"></div></div>
          </div>
          <span class="ach-chip ${pctClass(g.pct_do)}"><i class="fa-solid fa-truck-fast"></i> ${g.pct_do}%</span>
          <div class="hier-chevron"><i class="fa-solid fa-chevron-down"></i></div>
        </div>
        <div class="hier-sales">
          ${salesRows || '<div class="drill-empty" style="margin:12px 18px;">Tidak ada sales yang cocok dengan filter.</div>'}
        </div>
      </div>`;
  }).filter(Boolean).join('');

  if (countEl) {
    countEl.textContent = hierData.length ? `${totalSpv} SPV · ${totalSales} sales ditampilkan` : '';
  }

  if (!groupsHtml) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="es-icon"><i class="fa-solid fa-magnifying-glass"></i></div>
        <div class="es-title">Tidak ada hasil yang cocok</div>
        <div class="es-text">Coba ubah kata kunci atau filter status.</div>
      </div>`;
    return;
  }

  container.innerHTML = groupsHtml;
}

function toggleGroup(headerEl) {
  const group = headerEl.closest('.hier-group');
  const spvName = group?.dataset?.spv || '';
  const isOpening = !group.classList.contains('open');

  // Jika membuka dan tidak dalam mode Buka Semua, tutup grup lain agar halaman tetap ringkas dan tidak memanjang ke bawah
  if (isOpening && !allExpanded) {
    openSpvSet.clear();
    document.querySelectorAll('.hier-group.open').forEach(g => {
      if (g !== group) g.classList.remove('open');
    });
  }

  group.classList.toggle('open');
  if (spvName) {
    if (group.classList.contains('open')) openSpvSet.add(spvName);
    else openSpvSet.delete(spvName);
  }
}

function toggleAllGroups() {
  allExpanded = !allExpanded;
  openSpvSet.clear();
  if (allExpanded) {
    hierData.forEach(g => openSpvSet.add(g.spv));
  }
  document.querySelectorAll('.hier-group').forEach(g => g.classList.toggle('open', allExpanded));
  const btn = document.getElementById('btnToggleAll');
  btn.innerHTML = allExpanded
    ? '<i class="fa-solid fa-angles-up"></i> Tutup Semua'
    : '<i class="fa-solid fa-angles-down"></i> Buka Semua';
}

// ── Drill-down detail sales ────────────────────────────
function findSales(id) {
  for (const g of hierData) {
    const s = g.team.find(x => x.id === id);
    if (s) return s;
  }
  return null;
}

async function openSalesDrill(id) {
  const s = findSales(id);
  if (!s) return;

  document.getElementById('drillNama').textContent = s.nama;
  document.getElementById('drillSub').textContent = `${s.tingkatan} · @${s.username || '-'}`;
  document.getElementById('drillSpvLabel').innerHTML =
    `<i class="fa-solid fa-user-tie"></i> SPV: ${escapeHtml(s.nama_spv)}`;

  const badge = document.getElementById('drillStatusBadge');
  const isActive = s.status !== 'Tidak Aktif';
  badge.textContent = isActive ? 'Aktif' : 'Tidak Aktif';
  badge.className = `badge ${isActive ? 'badge-approved' : 'badge-rejected'}`;

  const pSpk = s.target_spk > 0 ? Math.round((s.real_spk / s.target_spk) * 100) : 0;
  const pDo = s.target_do > 0 ? Math.round((s.real_do / s.target_do) * 100) : 0;
  document.getElementById('drillSpkVal').innerHTML = `${s.real_spk} <small>/ ${s.target_spk} unit · ${pSpk}%</small>`;
  document.getElementById('drillDoVal').innerHTML = `${s.real_do} <small>/ ${s.target_do} unit · ${pDo}%</small>`;
  if (s.evaluasi_do_label) document.getElementById('drillDoLabel').textContent = `DO ${s.evaluasi_do_label}`;

  document.getElementById('drillSpkBar').style.width = '0';
  document.getElementById('drillDoBar').style.width = '0';
  setTimeout(() => {
    document.getElementById('drillSpkBar').style.width = Math.min(pSpk, 100) + '%';
    document.getElementById('drillDoBar').style.width = Math.min(pDo, 100) + '%';
  }, 120);

  document.getElementById('drillSpkList').innerHTML =
    '<p class="loading-state"><i class="fa-solid fa-spinner fa-spin"></i> Memuat...</p>';
  document.getElementById('drillActList').innerHTML =
    '<p class="loading-state"><i class="fa-solid fa-spinner fa-spin"></i> Memuat...</p>';
  document.getElementById('salesDrillModal').style.display = 'flex';

  loadDrillSpk(s);
  loadDrillActivities(s);
}

async function loadDrillSpk(s) {
  const list = document.getElementById('drillSpkList');
  if (!s.id || s.id <= 0) {
    list.innerHTML = '<div class="drill-empty">Belum ada akun SPK terhubung untuk sales ini.</div>';
    return;
  }
  try {
    const res = await fetch(`../api/api_spk.php?sales_account_id=${s.id}`);
    const json = await res.json();
    if (json.status !== 'success' || !Array.isArray(json.data) || json.data.length === 0) {
      list.innerHTML = '<div class="drill-empty">Belum ada SPK dari sales ini.</div>';
      return;
    }
    list.innerHTML = json.data.slice(0, 5).map(spk => {
      const badge = spk.status === 'DO' ? 'badge-approved'
        : spk.status === 'Rejected' ? 'badge-rejected'
          : spk.status === 'Menunggu' ? 'badge-pending' : 'badge-waiting';
      return `
        <div class="drill-mini-item">
          <div class="ic"><i class="fa-solid fa-car-side"></i></div>
          <div class="bd">
            <div class="t">${escapeHtml(spk.model)} — ${escapeHtml(spk.nama_customer)}</div>
            <div class="m">${escapeHtml(spk.tipe_pembelian || '-')} &middot; Rp ${Number(spk.nominal_jt || 0)} jt</div>
          </div>
          <span class="badge ${badge}">${escapeHtml(spk.status)}</span>
        </div>`;
    }).join('');
  } catch (e) {
    console.error(e);
    list.innerHTML = '<div class="drill-empty">Gagal memuat data SPK.</div>';
  }
}

async function loadDrillActivities(s) {
  const list = document.getElementById('drillActList');
  try {
    const res = await fetch('../api/api_aktivitas.php?limit=100');
    const json = await res.json();
    const acts = (json.status === 'success' && Array.isArray(json.data))
      ? json.data.filter(a => (a.nama_sales || '').trim() === s.nama.trim())
      : [];

    if (acts.length === 0) {
      list.innerHTML = '<div class="drill-empty">Belum ada aktivitas terekam (3 hari terakhir).</div>';
      return;
    }
    list.innerHTML = acts.slice(0, 5).map(a => {
      const date = new Date(String(a.created_at).replace(/-/g, '/'));
      const timeStr = date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
      return `
        <div class="drill-mini-item">
          <div class="ic"><i class="fa-solid ${activityIcon(a.tipe_aktivitas)}"></i></div>
          <div class="bd">
            <div class="t">${escapeHtml(a.tipe_aktivitas)}</div>
            <div class="m">${escapeHtml(a.keterangan || '')} &middot; ${timeStr}</div>
          </div>
          <span class="badge ${a.status === 'Selesai' ? 'badge-approved' : a.status === 'Rencana' ? 'badge-pending' : 'badge-waiting'}">${escapeHtml(a.status)}</span>
        </div>`;
    }).join('');
  } catch (e) {
    console.error(e);
      list.innerHTML = '<div class="drill-empty">Gagal memuat aktivitas.</div>';
    }
  }

  // Auto-refresh live presence & data every 20 seconds
  setInterval(loadHierarchy, 20000);

function activityIcon(tipe) {
  if (tipe === 'Live Tiktok') return 'fa-video';
  if (tipe === 'Digital Marketing') return 'fa-share-nodes';
  if (tipe === 'Follow Up Database') return 'fa-phone';
  if (tipe === 'Pameran Display') return 'fa-store';
  return 'fa-list-check';
}

function closeSalesDrill() {
  document.getElementById('salesDrillModal').style.display = 'none';
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeSalesDrill();
});

document.getElementById('salesDrillModal')?.addEventListener('click', (e) => {
  if (e.target.id === 'salesDrillModal') closeSalesDrill();
});

async function loadKacabSpvDoSummary() {
  const container = document.getElementById('kacabSpvDoSummaryCard');
  if (!container) return;
  try {
    const res = await fetch('../api/api_target_all.php?bulan=12');
    const json = await res.json();
    if (json && json.status === 'success' && json.spv_summary) {
      renderKacabSpvDoSummary(json.spv_summary);
    } else {
      container.innerHTML = '<p style="color:#dc2626; font-size:12px; margin:0;">Gagal memuat rekap Target &amp; Aktual DO per SPV.</p>';
    }
  } catch (e) {
    console.error('Error loading Kacab SPV DO summary:', e);
    container.innerHTML = '<p style="color:#dc2626; font-size:12px; margin:0;">Koneksi error saat memuat rekap DO SPV.</p>';
  }
}

function renderKacabSpvDoSummary(spvSummary) {
  const container = document.getElementById('kacabSpvDoSummaryCard');
  if (!container || !spvSummary) return;

  const rows = [
    spvSummary.teams && spvSummary.teams['Pak Ryan'],
    spvSummary.teams && spvSummary.teams['Pak Alvin'],
    spvSummary.teams && spvSummary.teams['Pak Riva'],
    spvSummary.total_cabang
  ].filter(Boolean);

  const fmtCell = (obj, isTotal = false) => {
    const gap = obj.gap_do || 0;
    const pct = obj.pct_do || 0;
    const bg = pct >= 100 ? '#dcfce7' : (pct >= 80 ? '#fef3c7' : '#fee2e2');
    const clr = pct >= 100 ? '#15803d' : (pct >= 80 ? '#b45309' : '#dc2626');
    const gTxt = (gap >= 0 ? '+' : '') + gap;
    return `
      <td style="text-align:center; padding:9px 8px; ${isTotal ? 'background:#eff6ff;' : ''} white-space:nowrap;">
        <div style="font-size:13px; font-weight:800; color:#0f172a;">${obj.actual_do} <span style="color:#64748b; font-weight:600; font-size:11.5px;">/ ${obj.target_do}</span></div>
        <div style="margin-top:2px;"><span style="background:${bg}; color:${clr}; padding:1px 7px; border-radius:999px; font-size:10px; font-weight:800;">${pct}% (${gTxt})</span></div>
      </td>
    `;
  };

  const quadRowsHtml = rows.map((r, idx) => {
    const isTotal = idx === rows.length - 1;
    const trStyle = isTotal ? 'background:#f8fafc; font-weight:800; border-top:2px solid #cbd5e1;' : 'border-bottom:1px solid #f1f5f9;';
    return `
      <tr style="${trStyle}">
        <td style="padding:10px 12px; font-weight:800; color:#0f172a; white-space:nowrap;">${escapeHtml(r.spv_name)}</td>
        <td style="text-align:center; padding:10px 8px; font-weight:700; color:#475569;">${r.sales_count} Sales</td>
        <td style="text-align:center; padding:10px 8px; white-space:nowrap;">
          <div style="font-size:12px; font-weight:800; color:#2563eb;">${r.dec_daily.actual_spk}/${r.dec_daily.target_spk} SPK</div>
          <div style="font-size:11.5px; font-weight:800; color:#059669;">${r.dec_daily.actual_do}/${r.dec_daily.target_do} DO</div>
        </td>
        ${fmtCell(r.quads.p1)}
        ${fmtCell(r.quads.p2)}
        ${fmtCell(r.quads.p3)}
        ${fmtCell(r.annual, true)}
      </tr>
    `;
  }).join('');

  const monthThs = (rows[0]?.monthly || []).map(m =>
    `<th style="text-align:center; padding:7px 6px; font-size:11px; color:#475569; border-bottom:1px solid #e2e8f0;">${m.label}</th>`
  ).join('');

  const monthRowsHtml = rows.map((r, idx) => {
    const isTotal = idx === rows.length - 1;
    const trStyle = isTotal ? 'background:#f8fafc; font-weight:800; border-top:2px solid #cbd5e1;' : 'border-bottom:1px solid #f1f5f9;';
    const mCells = (r.monthly || []).map(m => {
      const gapClr = m.gap_do >= 0 ? '#15803d' : '#dc2626';
      return `<td style="text-align:center; padding:7px 6px; white-space:nowrap;">
        <div style="font-size:11.5px; font-weight:800; color:#0f172a;">${m.actual_do}<span style="color:#94a3b8; font-weight:600;">/${m.target_do}</span></div>
        <div style="font-size:9.5px; font-weight:700; color:${gapClr};">${m.pct_do}%</div>
      </td>`;
    }).join('');
    return `
      <tr style="${trStyle}">
        <td style="padding:8px 10px; font-weight:800; color:#0f172a; white-space:nowrap;">${escapeHtml(r.spv_name)}</td>
        ${mCells}
        <td style="text-align:center; padding:8px 8px; background:#eff6ff; font-weight:800; color:#1d4ed8; white-space:nowrap;">${r.annual.actual_do}/${r.annual.target_do} (${r.annual.pct_do}%)</td>
      </tr>
    `;
  }).join('');

  container.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:14px;">
      <div>
        <h3 style="margin:0; font-size:15px; font-weight:800; color:#0f172a;">
          <i class="fa-solid fa-bullseye" style="color:#eb0a1e; margin-right:6px;"></i>Monitoring Target &amp; Aktual DO per SPV (2026)
        </h3>
        <p style="margin:2px 0 0; font-size:12px; color:#64748b;">Evaluasi Target vs Aktual DO per Tim SPV (Desember Harian, Per 4 Bulan, Setahun, &amp; Rincian Bulanan)</p>
      </div>
    </div>

    <div style="overflow-x:auto; margin-bottom:16px;">
      <table style="width:100%; border-collapse:collapse; font-size:12px;">
        <thead>
          <tr style="background:#f8fafc; border-bottom:2px solid #e2e8f0;">
            <th style="text-align:left; padding:9px 12px; color:#475569;">Tim SPV</th>
            <th style="text-align:center; padding:9px 8px; color:#475569;">Sales</th>
            <th style="text-align:center; padding:9px 8px; color:#475569;">Desember (Harian)</th>
            <th style="text-align:center; padding:9px 8px; color:#475569;">Periode 1 (Jan&ndash;Apr)</th>
            <th style="text-align:center; padding:9px 8px; color:#475569;">Periode 2 (Mei&ndash;Ags)</th>
            <th style="text-align:center; padding:9px 8px; color:#475569;">Periode 3 (Sep&ndash;Des)</th>
            <th style="text-align:center; padding:9px 8px; background:#eff6ff; color:#1d4ed8; font-weight:800;">Setahun (2026)</th>
          </tr>
        </thead>
        <tbody>${quadRowsHtml}</tbody>
      </table>
    </div>

    <div style="font-size:12.5px; font-weight:800; color:#1e293b; margin-bottom:8px;">
      <i class="fa-solid fa-calendar-days" style="color:#2563eb; margin-right:6px;"></i>Rincian Target &amp; Aktual DO Bulanan per SPV (Jan &ndash; Des 2026)
    </div>
    <div style="overflow-x:auto;">
      <table style="width:100%; border-collapse:collapse; font-size:11.5px;">
        <thead>
          <tr style="background:#f8fafc;">
            <th style="text-align:left; padding:7px 10px; font-size:11px; color:#475569; border-bottom:1px solid #e2e8f0;">Tim SPV</th>
            ${monthThs}
            <th style="text-align:center; padding:7px 8px; font-size:11px; background:#eff6ff; color:#1d4ed8; border-bottom:1px solid #e2e8f0;">Setahun</th>
          </tr>
        </thead>
        <tbody>${monthRowsHtml}</tbody>
      </table>
    </div>
  `;
}

document.addEventListener('DOMContentLoaded', () => {
  guardKacab();
  renderKacabUser();
  loadHierarchy();
});
