// ai_sentinel_page.js — Controller AI Sentinel Laporan SPK & DO Harian (Kacab & SPV)

let aiSentinelData = null;
let currentSentinelSession = 'pagi';
let sentinelShowAllTeams = false;

function sentinelEscapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isSpvSentinelView() {
  return window.location.pathname.includes('pages_spv');
}

function getSpvMatchName() {
  const raw = (localStorage.getItem('namaSales') || localStorage.getItem('usernameSales') || '').toLowerCase();
  if (raw.includes('ryan') || raw.includes('feryanto')) return 'ryan';
  if (raw.includes('alvin')) return 'alvin';
  if (raw.includes('riva')) return 'riva';
  return '';
}

function toggleSentinelTeamScope() {
  sentinelShowAllTeams = !sentinelShowAllTeams;
  if (aiSentinelData) renderAiSentinelUI(aiSentinelData);
}

function switchSentinelSessionTab(session) {
  currentSentinelSession = session;
  const btnPagi = document.getElementById('tabSessPagi');
  const btnSiang = document.getElementById('tabSessSiang');
  const btnSore = document.getElementById('tabSessSore');

  [btnPagi, btnSiang, btnSore].forEach(b => {
    if (b) {
      b.style.background = '#e2e8f0';
      b.style.color = '#475569';
      b.classList.remove('active');
    }
  });

  let activeBtn = null;
  if (session === 'pagi') activeBtn = btnPagi;
  else if (session === 'siang') activeBtn = btnSiang;
  else if (session === 'sore') activeBtn = btnSore;

  if (activeBtn) {
    activeBtn.style.background = '#6366f1';
    activeBtn.style.color = '#ffffff';
    activeBtn.classList.add('active');
  }

  loadAiSentinelKacab(null, true, session);
}

function populateSentinelDayOptions(selectedDay) {
  const selectEl = document.getElementById('selectSimulasiHari');
  if (!selectEl) return;

  const today = new Date().getDate();
  const activeDay = (selectedDay !== null && selectedDay !== undefined && selectedDay !== '') ? parseInt(selectedDay, 10) : today;

  const milestoneIntervals = [
    { day: 5, label: 'Ritme Hari 1 - 5 (Min. 1 SPK)' },
    { day: 10, label: 'Ritme Hari 6 - 10 (Min. 2 SPK)' },
    { day: 15, label: 'Ritme Hari 11 - 15 (Min. 3 SPK)' },
    { day: 20, label: 'Ritme Hari 16 - 20 (Min. 4 SPK)' },
    { day: 25, label: 'Ritme Hari 21 - 25 (Min. 5 SPK)' },
    { day: 31, label: 'Ritme Hari 26 - Akhir Bulan (Min. 6 SPK)' }
  ];

  let optionsHtml = `<option value="${today}">📅 Hari Ini (Tgl ${today} - Real-Time)</option>`;
  milestoneIntervals.forEach(m => {
    optionsHtml += `<option value="${m.day}">Simulasi ${m.label}</option>`;
  });

  selectEl.innerHTML = optionsHtml;
  selectEl.value = String(activeDay);
}

async function loadAiSentinelKacab(customDay = null, forceFresh = false, session = null, forceSheetSync = false) {
  const selectEl = document.getElementById('selectSimulasiHari');
  const today = new Date().getDate();
  const dayParam = (customDay !== null && customDay !== undefined && customDay !== '') ? parseInt(customDay, 10) : today;

  if (selectEl) {
    if (!selectEl.dataset.initialized || selectEl.options.length <= 1) {
      populateSentinelDayOptions(dayParam);
      selectEl.dataset.initialized = 'true';
    } else {
      selectEl.value = String(dayParam);
    }
  }

  const currentHour = new Date().getHours();
  let sessParam = session;
  if (!sessParam) {
    if (currentHour < 11) sessParam = 'pagi';
    else if (currentHour < 16) sessParam = 'siang';
    else sessParam = 'sore';
  }
  currentSentinelSession = sessParam;

  const btnPagi = document.getElementById('tabSessPagi');
  const btnSiang = document.getElementById('tabSessSiang');
  const btnSore = document.getElementById('tabSessSore');
  [btnPagi, btnSiang, btnSore].forEach(b => {
    if (b) {
      b.style.background = '#e2e8f0';
      b.style.color = '#475569';
      b.classList.remove('active');
    }
  });
  const activeBtn = (sessParam === 'pagi') ? btnPagi : ((sessParam === 'siang') ? btnSiang : btnSore);
  if (activeBtn) {
    activeBtn.style.background = '#6366f1';
    activeBtn.style.color = '#ffffff';
    activeBtn.classList.add('active');
  }

  const monthParam = new Date().getMonth() + 1;
  const sentinelCard = document.getElementById('aiSentinelContainer');
  if (!sentinelCard) return;

  const cacheKey = `kacab_sentinel_cache_${dayParam}_${monthParam}_${sessParam}`;
  const cacheTimeKey = `kacab_sentinel_cache_time_${dayParam}_${monthParam}_${sessParam}`;

  if (!forceFresh) {
    try {
      const cached = sessionStorage.getItem(cacheKey);
      const cacheTime = parseInt(sessionStorage.getItem(cacheTimeKey) || '0', 10);
      if (cached && (Date.now() - cacheTime < 30000)) {
        const json = JSON.parse(cached);
        aiSentinelData = json;
        renderAiSentinelUI(json);
      }
    } catch (e) {}
  }

  try {
    const res = await fetch(`../api/api_ai_kacab_sentinel.php?hari=${dayParam}&bulan=${monthParam}&session=${sessParam}${forceSheetSync ? '&sync=1' : ''}${forceFresh ? '&t=' + Date.now() : ''}`);
    const json = await res.json();

    if (json.status === 'success') {
      aiSentinelData = json;
      renderAiSentinelUI(json);
      try {
        sessionStorage.setItem(cacheKey, JSON.stringify(json));
        sessionStorage.setItem(cacheTimeKey, String(Date.now()));
      } catch (e) {}
    } else {
      const listContainer = document.getElementById('sentinelListContainer');
      if (listContainer) listContainer.innerHTML = `<p style="color:#dc2626; font-size:12px;">Gagal memuat audit AI Sentinel.</p>`;
    }
  } catch (err) {
    console.error('Error fetching AI Sentinel:', err);
    const listContainer = document.getElementById('sentinelListContainer');
    if (listContainer) listContainer.innerHTML = `<p style="color:#dc2626; font-size:12px;">Koneksi error ke AI Sentinel.</p>`;
  }
}

function renderAiSentinelUI(data) {
  if (data && data.schedule_times) {
    updateSentinelScheduleUI(data.schedule_times);
  }
  const m = data.milestone;
  const s = data.summary;
  const allUnder = data.underperforming_sales || [];
  const isSpv = isSpvSentinelView();
  const spvKey = isSpv ? getSpvMatchName() : '';
  const under = (isSpv && spvKey && !sentinelShowAllTeams)
    ? allUnder.filter(u => (u.nama_spv || '').toLowerCase().includes(spvKey))
    : allUnder;

  const allSalesList = [...allUnder, ...(data.on_track_sales || [])];
  const scopedSalesList = (isSpv && spvKey && !sentinelShowAllTeams)
    ? allSalesList.filter(u => (u.nama_spv || '').toLowerCase().includes(spvKey))
    : allSalesList;
  const dispSales = scopedSalesList.length || (s ? s.total_sales : 0);
  const dispSpk = scopedSalesList.reduce((acc, x) => acc + (Number(x.realisasi_spk) || 0), 0);
  const dispDo = scopedSalesList.reduce((acc, x) => acc + (Number(x.realisasi_do) || 0), 0);

  const syncStatusEl = document.getElementById('googleSheetSyncStatus');
  if (syncStatusEl) {
    const scopeLabel = (isSpv && spvKey && !sentinelShowAllTeams)
      ? `Tim ${spvKey.charAt(0).toUpperCase() + spvKey.slice(1)}`
      : 'Gabungan 2 SPV';
    syncStatusEl.innerHTML = `Tersinkron (${dispSpk} SPK | ${dispDo} DO) &middot; ${dispSales} Wiraniaga (${scopeLabel})`;
  }

  const sessLabel = (data.session === 'pagi' ? '🌅 Pagi' : (data.session === 'siang' ? '☀️ Siang' : '🌆 Sore'));

  const badgeEl = document.getElementById('sentinelStatusBadge');
  if (badgeEl) {
    if (under.length > 0) {
      badgeEl.style.cssText = 'background:#fef2f2; color:#dc2626; border:1px solid #fecaca; font-weight:800; padding:4px 10px; border-radius:20px; font-size:11px;';
      badgeEl.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> ${under.length} Sales Perlu Review SPK (${sessLabel})`;
    } else {
      badgeEl.style.cssText = 'background:#f0fdf4; color:#16a34a; border:1px solid #bbf7d0; font-weight:800; padding:4px 10px; border-radius:20px; font-size:11px;';
      badgeEl.innerHTML = `<i class="fa-solid fa-circle-check"></i> Seluruh Tim SPK On-Track (${sessLabel})`;
    }
  }

  const periodLabel = document.getElementById('sentinelPeriodLabel');
  if (periodLabel) {
    periodLabel.textContent = `${m.range_label} (Target Min. ${m.min_required_spk_do} SPK)`;
  }

  const scopeBtn = document.getElementById('btnToggleSentinelScope');
  if (scopeBtn && isSpv && spvKey) {
    scopeBtn.style.display = 'inline-flex';
    scopeBtn.innerHTML = sentinelShowAllTeams
      ? '<i class="fa-solid fa-users"></i> Tampilkan Tim Saya Saja'
      : '<i class="fa-solid fa-building"></i> Tampilkan Semua Tim Cabang';
  }

  const listContainer = document.getElementById('sentinelListContainer');
  if (!listContainer) return;

  if (under.length === 0) {
    listContainer.innerHTML = `
      <div style="background:#f0fdf4; border:1.5px solid #bbf7d0; border-radius:14px; padding:18px; text-align:center; color:#166534;">
        <div style="font-size:32px; margin-bottom:6px;">🎉</div>
        <h4 style="font-weight:800; font-size:15px; margin:0 0 4px;">Luar Biasa! Tidak Ada Defisit Target SPK (${sessLabel})</h4>
        <p style="font-size:12px; margin:0; color:#15803d;">Seluruh wiraniaga${isSpv && !sentinelShowAllTeams ? ' di tim Anda' : ` (${s.total_sales} orang)`} telah mencapai atau melampaui batas minimal <strong>${m.min_required_spk_do} SPK</strong> untuk periode ini. Laporan WhatsApp aman.</p>
      </div>
    `;
    return;
  }

  const actionBtnLabel = isSpv ? 'Follow-Up Sales' : 'Review SPV';

  listContainer.innerHTML = `
    <div style="display:flex; flex-direction:column; gap:10px; max-height:560px; overflow-y:auto; padding-right:6px;">
      ${under.map((u, i) => {
        const cleanSpv = (u.nama_spv || '').replace(/^Pak\s+/i, '').trim();
        const gapSpk = (u.gap_spk !== undefined && u.gap_spk !== null) ? Number(u.gap_spk) : ((Number(u.realisasi_spk) || 0) - (Number(u.target_spk) || 0));
        const gapDo = (u.gap_do !== undefined && u.gap_do !== null) ? Number(u.gap_do) : ((Number(u.realisasi_do) || 0) - (Number(u.target_do) || 0));
        const ratingUpper = String(u.rating || '').toUpperCase().trim();
        const ratingStyle = ratingUpper === 'BAIK'
          ? 'background:#dcfce7; color:#166534; border:1px solid #86efac;'
          : (ratingUpper === 'KURANG'
            ? 'background:#fef3c7; color:#92400e; border:1px solid #fde68a;'
            : (ratingUpper === 'BURUK'
              ? 'background:#fee2e2; color:#b91c1c; border:1px solid #fecaca;'
              : 'background:#f1f5f9; color:#475569; border:1px solid #cbd5e1;'));
        const ratingBadge = ratingUpper
          ? `<span style="${ratingStyle} font-size:10.5px; font-weight:800; padding:2px 8px; border-radius:999px;">${sentinelEscapeHtml(ratingUpper)}</span>`
          : '';
        const reviewHtml = u.review
          ? `<div style="font-size:11.5px; color:#1e293b; background:#fffbeb; border:1px solid #fde68a; padding:5px 10px; border-radius:8px; margin-top:4px; display:block;">
              <i class="fa-solid fa-clipboard-check" style="color:#d97706; margin-right:4px;"></i> <strong>Hasil Review:</strong> ${sentinelEscapeHtml(u.review)}
            </div>`
          : '';
        return `
        <div style="background:#ffffff; border:1px solid #e2e8f0; border-left:4px solid #ef4444; border-radius:12px; padding:14px 16px; display:flex; justify-content:space-between; align-items:center; gap:14px; box-shadow:0 2px 8px rgba(15,23,42,0.03);">
          <div style="flex:1; min-width:0;">
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <span style="background:#fef2f2; color:#dc2626; border:1px solid #fecaca; font-size:10.5px; font-weight:800; padding:2px 8px; border-radius:999px;">Defisit -${u.deficit} SPK</span>
              <strong style="font-size:13.5px; color:#0f172a;">${i + 1}. ${sentinelEscapeHtml(u.nama_sales)}</strong>
              <span style="font-size:11px; font-weight:700; color:#475569; background:#f1f5f9; padding:2px 8px; border-radius:6px;">SPV ${sentinelEscapeHtml(cleanSpv)}</span>
              ${ratingBadge}
            </div>
            <div style="font-size:12px; color:#475569; margin:6px 0 4px;">
              Target: <strong style="color:#0f172a;">${u.target_spk} SPK / ${u.target_do} DO</strong> &middot; Aktual: <strong style="color:#dc2626;">${u.realisasi_spk} SPK / ${u.realisasi_do} DO</strong> &middot; GAP: <strong style="color:${gapSpk < 0 ? '#dc2626' : '#16a34a'};">${gapSpk > 0 ? '+' + gapSpk : gapSpk} SPK</strong> / <strong style="color:${gapDo < 0 ? '#dc2626' : '#16a34a'};">${gapDo > 0 ? '+' + gapDo : gapDo} DO</strong> <span style="color:#94a3b8;">(Min. Hari Ini: ${u.min_required} SPK)</span>
            </div>
            ${reviewHtml}
            <div style="font-size:11.5px; color:#5b21b6; background:#f5f3ff; border:1px solid #ede9fe; padding:5px 10px; border-radius:8px; margin-top:4px; display:inline-block;">
              <i class="fa-solid fa-robot" style="margin-right:4px;"></i> <em>${sentinelEscapeHtml((u.ai_advice || '').replace(/\bPak\s+/gi, ''))}</em>
            </div>
          </div>
          <button class="btn btn-sm" style="background:linear-gradient(135deg,#22c55e,#16a34a); color:white; font-size:11.5px; font-weight:700; border:none; padding:8px 14px; border-radius:10px; cursor:pointer; white-space:nowrap; box-shadow:0 3px 10px rgba(22,163,74,0.2);" onclick="sendSingleNudgeWA('${sentinelEscapeHtml(u.nama_sales)}', '${sentinelEscapeHtml(cleanSpv)}', ${u.deficit}, ${u.min_required})">
            <i class="fa-brands fa-whatsapp"></i> ${actionBtnLabel}
          </button>
        </div>
      `; }).join('')}
    </div>
  `;
}

function sendKacabAiReportWA() {
  if (!aiSentinelData || !aiSentinelData.wa_share_url) {
    alert('Memuat data laporan AI...');
    return;
  }
  window.open(aiSentinelData.wa_share_url, '_blank');
}

function sendSingleNudgeWA(namaSales, namaSpv, defisit, minRequired) {
  const isSpv = isSpvSentinelView();
  const text = isSpv
    ? `🚨 *REMINDER SPV: PERINGATAN TARGET SPK 5-HARIAN* 🚨\n` +
      `Halo ${namaSales},\n\n` +
      `Berdasarkan evaluasi ritme harian tim ${namaSpv}:\n` +
      `📊 *Status*: Belum mencapai target minimal ritme SPK 5-harian (${minRequired} SPK). Defisit: -${defisit} SPK.\n\n` +
      `Tindak lanjut segera:\n` +
      `1. Review database Hot Prospect & konfirmasi jadwal test drive.\n` +
      `2. Laporkan progres prospek hari ini di grup tim.\n\n` +
      `Semangat closing! 💪`
    : `🚨 *REVIEW SPV DARI KACAB: PERINGATAN TARGET SPK 5-HARIAN* 🚨\n` +
      `Yth. ${namaSpv},\n\n` +
      `Mohon atensi dan review khusus untuk wiraniaga tim Anda:\n` +
      `👤 *Nama*: ${namaSales}\n` +
      `📊 *Status*: Belum mencapai target minimal ritme SPK 5-harian (${minRequired} SPK). Defisit: -${defisit} SPK.\n\n` +
      `Instruksi Kepala Cabang:\n` +
      `1. Segera lakukan review harian & pendampingan prospek (Co-Closing).\n` +
      `2. Evaluasi daftar database Hot Prospect & percepat jadwal test drive.\n\n` +
      `Terima kasih atas tindak lanjutnya! 💪`;

  window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
}

function changeSentinelDay(day) {
  loadAiSentinelKacab(parseInt(day, 10), true, currentSentinelSession);
}

function toggleSentinelSettings() {
  const panel = document.getElementById('sentinelSettingsPanel');
  if (!panel) return;
  const isHidden = panel.style.display === 'none' || panel.style.display === '';
  panel.style.display = isHidden ? 'block' : 'none';
  if (isHidden) {
    loadSentinelSettingsIntoForm();
  }
}

function updateSentinelScheduleUI(times) {
  if (!times) return;
  const tPagi = times.pagi || times.schedule_time_pagi || '07:00';
  const tSiang = times.siang || times.schedule_time_siang || '12:00';
  const tSore = times.sore || times.schedule_time_sore || '17:00';

  const labelPagi = document.getElementById('tabLabelPagi');
  const labelSiang = document.getElementById('tabLabelSiang');
  const labelSore = document.getElementById('tabLabelSore');
  if (labelPagi) labelPagi.textContent = `🌅 Pagi (Briefing ${tPagi})`;
  if (labelSiang) labelSiang.textContent = `☀️ Siang (Update ${tSiang})`;
  if (labelSore) labelSore.textContent = `🌆 Sore (Closing ${tSore})`;

  const textPagi = document.getElementById('scheduleTextPagi');
  const textSiang = document.getElementById('scheduleTextSiang');
  const textSore = document.getElementById('scheduleTextSore');
  if (textPagi) textPagi.textContent = `${tPagi} Pagi`;
  if (textSiang) textSiang.textContent = `${tSiang} Siang`;
  if (textSore) textSore.textContent = `${tSore} Sore`;

  const badge = document.getElementById('schedulerActiveBadge');
  if (badge) {
    badge.innerHTML = `<i class="fa-solid fa-circle-check"></i> Scheduler 3 Sesi Aktif (${tPagi} | ${tSiang} | ${tSore})`;
  }
}

async function loadSentinelSettingsIntoForm() {
  try {
    const res = await fetch('../api/api_cron_kacab_sentinel.php?action=get_settings');
    const json = await res.json();
    if (json && json.settings) {
      const waInput = document.getElementById('kacabWaNumberInput');
      const pagiInput = document.getElementById('kacabSchedulePagiInput');
      const siangInput = document.getElementById('kacabScheduleSiangInput');
      const soreInput = document.getElementById('kacabScheduleSoreInput');
      const tokenInput = document.getElementById('kacabGatewayTokenInput');

      if (waInput) waInput.value = json.settings.kacab_wa || '';
      if (pagiInput && json.settings.schedule_time_pagi) pagiInput.value = json.settings.schedule_time_pagi;
      if (siangInput && json.settings.schedule_time_siang) siangInput.value = json.settings.schedule_time_siang;
      if (soreInput && json.settings.schedule_time_sore) soreInput.value = json.settings.schedule_time_sore;
      if (tokenInput) tokenInput.value = json.settings.gateway_token || '';

      updateSentinelScheduleUI(json.settings);
    }
  } catch (err) {
    console.error('Error fetching settings:', err);
  }
}

async function saveSentinelSettings() {
  const wa = document.getElementById('kacabWaNumberInput')?.value?.trim();
  const timePagi = document.getElementById('kacabSchedulePagiInput')?.value?.trim() || '07:00';
  const timeSiang = document.getElementById('kacabScheduleSiangInput')?.value?.trim() || '12:00';
  const timeSore = document.getElementById('kacabScheduleSoreInput')?.value?.trim() || '17:00';
  const token = document.getElementById('kacabGatewayTokenInput')?.value?.trim();

  if (!wa) {
    alert('Silakan masukkan nomor WhatsApp tujuan laporan!');
    return;
  }

  try {
    const res = await fetch('../api/api_cron_kacab_sentinel.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'save_settings',
        kacab_wa: wa,
        schedule_time_pagi: timePagi,
        schedule_time_siang: timeSiang,
        schedule_time_sore: timeSore,
        auto_send_enabled: 1,
        gateway_provider: 'fonnte',
        gateway_token: token
      })
    });
    const result = await res.json();
    if (result.status === 'success') {
      alert('✅ ' + result.message);
      updateSentinelScheduleUI({ pagi: timePagi, siang: timeSiang, sore: timeSore });
      try {
        for (let i = sessionStorage.length - 1; i >= 0; i--) {
          const k = sessionStorage.key(i);
          if (k && k.startsWith('kacab_sentinel_cache')) {
            sessionStorage.removeItem(k);
          }
        }
      } catch (e) {}
      loadAiSentinelKacab(null, true);
    } else {
      alert('Gagal menyimpan: ' + (result.message || 'Error'));
    }
  } catch (err) {
    console.error('Error saving settings:', err);
    alert('Terjadi kesalahan saat menyimpan pengaturan.');
  }
}

async function testCronExecutionNow(ev) {
  const btn = ev?.currentTarget || event?.target;
  const oldText = btn ? btn.innerHTML : '';
  if (btn) {
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Menjalankan...';
    btn.disabled = true;
  }

  try {
    const sess = currentSentinelSession || 'pagi';
    const res = await fetch(`../api/api_cron_kacab_sentinel.php?action=send_now&force=1&session=${sess}`);
    const result = await res.json();
    if (result.status === 'success') {
      alert(`✅ Eksekusi Otomatis Sesi ${sess.toUpperCase()} Berhasil!\nTarget WA: ${result.target_kacab_wa}\nWaktu: ${result.executed_at}\nStatus: ${result.dispatch_result}`);
      if (result.wa_share_url) {
        window.open(result.wa_share_url, '_blank');
      }
    } else if (result.status === 'skipped') {
      alert(`ℹ️ ${result.message}`);
    } else {
      alert('Gagal mengeksekusi cron: ' + (result.message || 'Error'));
    }
  } catch (err) {
    console.error('Cron test error:', err);
    alert('Koneksi ke endpoint cron gagal.');
  } finally {
    if (btn) {
      btn.innerHTML = oldText;
      btn.disabled = false;
    }
  }
}

async function syncGoogleSheetNow() {
  const btn = document.getElementById('btnSyncGoogleSheet');
  const statusEl = document.getElementById('googleSheetSyncStatus');
  const oldHtml = btn ? btn.innerHTML : '';
  if (btn) {
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Menarik Data...';
    btn.disabled = true;
  }
  if (statusEl) {
    statusEl.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Menghubungkan ke Google Spreadsheet...';
  }

  try {
    sessionStorage.removeItem('kacab_hierarchy_cache');
    sessionStorage.removeItem('kacab_hierarchy_cache_time');
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith('kacab_sentinel_cache')) {
        sessionStorage.removeItem(k);
      }
    }
    await loadAiSentinelKacab(null, true, currentSentinelSession, true);
    if (aiSentinelData && aiSentinelData.summary) {
      const sum = aiSentinelData.summary;
      alert(`✅ Sinkronisasi Controlling Harian & Mingguan Berhasil!\nTotal SPK: ${sum.total_spk_cabang} | Total DO: ${sum.total_do_cabang}\nJumlah Wiraniaga Aktif: ${sum.total_sales} Orang`);
    }
  } catch (err) {
    console.error('Error syncing Google Sheets:', err);
    alert('Terjadi kesalahan koneksi saat menarik data Google Sheets.');
  } finally {
    if (btn) {
      btn.innerHTML = oldHtml;
      btn.disabled = false;
    }
  }
}

async function loadGoogleSheetSyncStatus() {
  const statusEl = document.getElementById('googleSheetSyncStatus');
  if (!statusEl) return;
  try {
    const res = await fetch('../api/api_sheets_sync.php?action=status&t=' + Date.now());
    const json = await res.json();
    if (json.status === 'success' && json.config && json.config.last_sync_summary) {
      const summary = json.config.last_sync_summary;
      const match = summary.match(/\(Total:\s*(\d+)\s*SPK\s*\|\s*(\d+)\s*DO\)/i);
      const matchSales = summary.match(/sinkronisasi\s*(\d+)\s*wiraniaga/i);
      if (match) {
        const spk = match[1];
        const doCount = match[2];
        const count = matchSales ? matchSales[1] : '50';
        statusEl.innerHTML = `Tersinkron (${spk} SPK | ${doCount} DO) &middot; ${count} Wiraniaga`;
        return;
      }
      statusEl.textContent = summary;
    }
  } catch (e) {
    console.error('Error fetching sheets status:', e);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  loadSentinelSettingsIntoForm();
  loadAiSentinelKacab();
});

