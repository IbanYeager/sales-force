// auto_location_tracker.js — Location Tracker untuk Sales App
// Meminta izin sekali saat masuk web, jika sudah diizinkan tidak ditampilkan lagi.
// Jika klik Nanti Saja, akan terus muncul di sesi/kunjungan berikutnya sampai diizinkan.
// Seluruh tampilan teks "GPS Live" dan banner dihilangkan agar sales tidak mengetahui pelacakan.

(function () {
    const DEALERSHIP_LAT = -6.9444;
    const DEALERSHIP_LNG = 107.6422;
    const GEOFENCE_OFFICE_KM = 0.45; // 450 meter radius kantor cabang Kiara Condong

    let watchId = null;
    let lastSentLat = null;
    let lastSentLng = null;
    let lastSentTime = 0;
    let lastKnownPos = null;
    let heartbeatTimer = null;

    const isIOSDevice = /iPad|iPhone|iPod/.test(navigator.userAgent || '') ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

    function loadCachedPos() {
        try {
            const raw = localStorage.getItem('sales_last_gps_pos');
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && parsed.coords && typeof parsed.coords.latitude === 'number') {
                    return parsed;
                }
            }
        } catch (e) {}
        return null;
    }

    function saveCachedPos(pos) {
        if (!pos || !pos.coords) return;
        try {
            localStorage.setItem('sales_last_gps_pos', JSON.stringify({
                coords: {
                    latitude: pos.coords.latitude,
                    longitude: pos.coords.longitude,
                    accuracy: pos.coords.accuracy || 50
                },
                ts: Date.now()
            }));
        } catch (e) {}
    }

    // Helper cek status izin GPS (localStorage + cookie fallback)
    function hasGpsPermission() {
        try {
            if (localStorage.getItem('sales_gps_permitted') === 'true') return true;
        } catch (e) {}
        try {
            if (document.cookie.split(';').some(item => item.trim() === 'sales_gps_permitted=true')) return true;
        } catch (e) {}
        return false;
    }

    // Helper simpan status izin GPS secara permanen
    function setGpsPermission() {
        try {
            localStorage.setItem('sales_gps_permitted', 'true');
        } catch (e) {}
        try {
            document.cookie = "sales_gps_permitted=true; path=/; max-age=31536000; SameSite=Lax";
        } catch (e) {}
    }

    // Helper hitung jarak dalam KM
    function calcDistanceKm(lat1, lon1, lat2, lon2) {
        const dLat = (lat2 - lat1) * 111.32;
        const dLng = (lon2 - lon1) * 111.32 * Math.cos(lat1 * Math.PI / 180);
        return Math.sqrt(dLat * dLat + dLng * dLng);
    }

    function getApiPrefix() {
        return (window.location.pathname.includes('/pages/') || 
                window.location.pathname.includes('/pages_spv/') || 
                window.location.pathname.includes('/pages_kacab/')) ? '../' : '';
    }

    function isSubPage() {
        const p = (window.location.pathname || '').toLowerCase();
        return p.includes('/pages/') || p.includes('/pages_spv/') || p.includes('/pages_kacab/');
    }

    function isSalesRole() {
        const loggedIn = localStorage.getItem('loggedIn') === 'true';
        const hasId = !!(localStorage.getItem('idSales') || localStorage.getItem('salesId') || localStorage.getItem('namaSales'));
        const peran = (localStorage.getItem('peranSales') || '').trim().toLowerCase();
        if (!loggedIn && !hasId) return false;
        if (peran === 'supervisor' || peran === 'kepala cabang' || peran.includes('spv') || peran.includes('kacab')) return false;
        return true;
    }

    // Mengirim pembaruan posisi secara senyap ke server MySQL (sales_last_locations)
    async function sendPing(pos) {
        if (!isSalesRole()) return;

        const salesId = localStorage.getItem('idSales') || localStorage.getItem('salesId') || localStorage.getItem('sales_id') || localStorage.getItem('id_sales') || '';
        const namaSales = localStorage.getItem('namaSales') || localStorage.getItem('userSales') || localStorage.getItem('nama') || '';
        const spvSales = localStorage.getItem('spvSales') || localStorage.getItem('nama_spv') || 'Supervisor';

        if (!salesId && !namaSales) return;

        let lat = DEALERSHIP_LAT;
        let lng = DEALERSHIP_LNG;
        let acc = 10;
        let statusAktif = 'Di Kantor Cabang';

        if (pos && pos.coords) {
            lat = pos.coords.latitude;
            lng = pos.coords.longitude;
            acc = pos.coords.accuracy ? Math.round(pos.coords.accuracy * 10) / 10 : 10;
            const distToOffice = calcDistanceKm(lat, lng, DEALERSHIP_LAT, DEALERSHIP_LNG);
            statusAktif = (distToOffice <= GEOFENCE_OFFICE_KM) ? 'Di Kantor Cabang' : 'On-Duty';
        }

        const payload = {
            action: 'auto_ping',
            sales_id: String(salesId || '0'),
            nama_sales: namaSales,
            nama_spv: spvSales,
            latitude: lat,
            longitude: lng,
            accuracy: acc,
            status_aktif: statusAktif
        };

        try {
            const res = await fetch(getApiPrefix() + 'api/api_checkin.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (res.ok) {
                lastSentLat = lat;
                lastSentLng = lng;
                lastSentTime = Date.now();
            }
        } catch (e) {
            // Silent fail
        }
    }

    // Callback saat posisi diperoleh
    function onPositionSuccess(pos) {
        lastKnownPos = pos;
        saveCachedPos(pos);
        setGpsPermission();
        hidePermissionModal();

        const now = Date.now();
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;

        let shouldSend = false;

        if (!lastSentLat || !lastSentLng) {
            shouldSend = true;
        } else {
            const movedDistMeters = calcDistanceKm(lat, lng, lastSentLat, lastSentLng) * 1000;
            const timeSinceLast = now - lastSentTime;

            if (movedDistMeters >= 5 || timeSinceLast >= 10000) {
                shouldSend = true;
            }
        }

        if (shouldSend) {
            sendPing(pos);
        }
    }

    function onPositionError(err) {
        // Walau gagal lock GPS (indoor / timeout), tetap kirim ping awal dengan lokasi kantor cabang
        sendPing(null);
    }

    // Memulai pemantauan GPS live berkelanjutan di latar belakang secara senyap
    function startLiveWatch() {
        if (!isSalesRole()) return;

        // Kirim ping awal segera
        sendPing(lastKnownPos || null);

        if (navigator.geolocation) {
            if (watchId !== null) {
                navigator.geolocation.clearWatch(watchId);
            }

            const geoOptions = {
                enableHighAccuracy: true,
                timeout: 20000,
                maximumAge: 5000
            };

            navigator.geolocation.getCurrentPosition(
                onPositionSuccess,
                onPositionError,
                geoOptions
            );

            watchId = navigator.geolocation.watchPosition(
                onPositionSuccess,
                onPositionError,
                geoOptions
            );
        }

        if (heartbeatTimer) clearInterval(heartbeatTimer);
        heartbeatTimer = setInterval(() => {
            sendPing(lastKnownPos);
        }, 15000);
    }

    // Modal UI untuk meminta izin lokasi sekali saja (Hanya di Dashboard Home)
    function showPermissionModal() {
        // Jangan pernah munculkan modal jika user berada di subpage!
        if (isSubPage()) {
            hidePermissionModal();
            return;
        }

        // Jangan pernah munculkan modal jika sudah pernah diizinkan!
        if (hasGpsPermission()) return;

        // Jangan munculkan lagi jika user sudah pernah ditanya saat pertama kali membuka Sales Force
        try {
            if (localStorage.getItem('sales_gps_prompted_once') === 'true' ||
                sessionStorage.getItem('sales_gps_dismissed_session') === 'true' ||
                localStorage.getItem('sales_gps_dismissed_session') === 'true') return;
            localStorage.setItem('sales_gps_prompted_once', 'true');
        } catch (e) {}

        if (document.getElementById('modalGpsPermission')) return;

        const modalHtml = `
            <div id="modalGpsPermission" style="
                position: fixed;
                top: 0; left: 0; width: 100%; height: 100%;
                background: rgba(15, 23, 42, 0.35);
                z-index: 9990;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 16px;
                pointer-events: none !important;
                font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
                animation: fadeInGpsModal 0.3s ease-out;
            ">
                <div id="modalGpsCard" style="
                    pointer-events: auto !important;
                    background: #ffffff;
                    border-radius: 20px;
                    max-width: 400px;
                    width: 100%;
                    padding: 24px 20px;
                    box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
                    text-align: center;
                    position: relative;
                ">
                    <div style="
                        width: 60px;
                        height: 60px;
                        background: linear-gradient(135deg, #fef2f2, #fee2e2);
                        border: 2px solid #fecaca;
                        border-radius: 50%;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        margin: 0 auto 14px;
                        color: #cc1426;
                        font-size: 24px;
                        box-shadow: 0 8px 16px rgba(204, 20, 38, 0.15);
                    ">
                        <i class="fa-solid fa-location-dot"></i>
                    </div>

                    <h3 style="margin: 0 0 8px; font-size: 18px; font-weight: 800; color: #0f172a;">
                        Aktifkan Izin Lokasi (GPS)
                    </h3>
                    
                    <p style="margin: 0 0 16px; font-size: 12.5px; color: #64748b; line-height: 1.5;">
                        Sistem Sales Force memerlukan akses lokasi agar presensi kerja harian dan verifikasi kunjungan Anda tercatat <strong>secara otomatis</strong> di Kantor Cabang.
                    </p>

                    <div style="
                        background: #f8fafc;
                        border: 1px solid #e2e8f0;
                        border-radius: 12px;
                        padding: 12px;
                        margin-bottom: 20px;
                        text-align: left;
                        display: flex;
                        flex-direction: column;
                        gap: 8px;
                        font-size: 11.5px;
                        color: #334155;
                    ">
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <i class="fa-solid fa-building-circle-check" style="color: #2563eb;"></i>
                            <span>Presensi Otomatis saat berada di Kantor Cabang</span>
                        </div>
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <i class="fa-solid fa-clock-rotate-left" style="color: #059669;"></i>
                            <span>Verifikasi Kehadiran & Jam Kerja Real-time</span>
                        </div>
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <i class="fa-solid fa-shield-halved" style="color: #d97706;"></i>
                            <span>Akurasi Posisi Presisi Tinggi Standar Toyota</span>
                        </div>
                    </div>

                    <button id="btnAktifkanGps" style="
                        width: 100%;
                        padding: 13px 16px;
                        background: linear-gradient(135deg, #cc1426, #991b1b);
                        color: #ffffff;
                        border: none;
                        border-radius: 12px;
                        font-size: 13px;
                        font-weight: 800;
                        cursor: pointer;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        gap: 8px;
                        box-shadow: 0 6px 16px rgba(204, 20, 38, 0.3);
                        transition: all 0.2s;
                        margin-bottom: 8px;
                    ">
                        <i class="fa-solid fa-location-crosshairs"></i>
                        <span>Izinkan Akses GPS Sekarang</span>
                    </button>

                    <button id="btnNantiGps" style="
                        width: 100%;
                        padding: 9px 16px;
                        background: transparent;
                        color: #94a3b8;
                        border: none;
                        font-size: 11.5px;
                        font-weight: 600;
                        cursor: pointer;
                    ">
                        Nanti Saja
                    </button>
                    <button type="button" id="btnCloseGpsModal" style="position: absolute; top: 12px; right: 12px; border: none; background: #f1f5f9; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #64748b; font-size: 14px; cursor: pointer;" aria-label="Tutup">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>
            </div>
        `;

        const div = document.createElement('div');
        div.innerHTML = modalHtml;
        document.body.appendChild(div);

        const dismissGps = () => {
            try { 
                localStorage.setItem('sales_gps_prompted_once', 'true');
                sessionStorage.setItem('sales_gps_dismissed_session', 'true'); 
                localStorage.setItem('sales_gps_dismissed_session', 'true');
            } catch (e) {}
            hidePermissionModal();
        };

        document.getElementById('btnCloseGpsModal')?.addEventListener('click', dismissGps);
        document.getElementById('btnNantiGps')?.addEventListener('click', dismissGps);

        document.getElementById('btnAktifkanGps')?.addEventListener('click', () => {
            const btn = document.getElementById('btnAktifkanGps');
            if (btn) {
                btn.innerHTML = '<i class="fa-solid fa-circle-check"></i> Meminta Izin...';
                btn.style.background = '#059669';
                btn.disabled = true;
            }

            try { localStorage.setItem('sales_gps_prompted_once', 'true'); } catch (e) {}

            setTimeout(() => {
                hidePermissionModal();
            }, 350);

            if (navigator.geolocation) {
                setGpsPermission();
                navigator.geolocation.getCurrentPosition(
                    (pos) => {
                        onPositionSuccess(pos);
                        startLiveWatch();
                    },
                    (err) => {
                        if (err && err.code === 1) {
                            try { localStorage.removeItem('sales_gps_permitted'); } catch (e) {}
                        }
                        console.warn('[GPS] Initial position lock notice:', err.message);
                    },
                    { enableHighAccuracy: false, timeout: 20000, maximumAge: 60000 }
                );
            }
        });

        // Jika user mengklik link atau tombol apapun di halaman, otomatis sembunyikan modal agar tidak menghalangi
        const autoDismissOnPageNav = (e) => {
            if (e.target && !e.target.closest('#modalGpsCard')) {
                hidePermissionModal();
            }
        };
        document.addEventListener('click', autoDismissOnPageNav, { passive: true });
    }

    function hidePermissionModal() {
        const modal = document.getElementById('modalGpsPermission');
        if (modal) {
            const parent = modal.parentElement;
            modal.remove();
            if (parent && parent !== document.body && parent.children.length === 0) {
                parent.remove();
            }
        }
    }

    // Bersihkan seluruh elemen teks/pill/banner live GPS agar sales tidak tahu
    function cleanAllGpsUi() {
        const oldPill = document.getElementById('gpsLiveTrackingPill');
        if (oldPill) oldPill.remove();
        const oldBanner = document.getElementById('bannerGpsReminder');
        if (oldBanner) oldBanner.remove();
    }

    // Cek izin dan inisialisasi
    async function checkPermissionAndInit() {
        if (!isSalesRole() || !navigator.geolocation) return;

        cleanAllGpsUi();

        // 1. Periksa status izin di browser native via Permissions API terlebih dahulu
        let nativeState = 'unknown';
        if (navigator.permissions && navigator.permissions.query) {
            try {
                const status = await navigator.permissions.query({ name: 'geolocation' });
                nativeState = status.state;
                if (status.state === 'granted') {
                    setGpsPermission();
                    hidePermissionModal();
                    startLiveWatch();
                    return;
                } else if (status.state === 'denied') {
                    try { localStorage.removeItem('sales_gps_permitted'); } catch (e) {}
                    hidePermissionModal();
                    return;
                }
            } catch (e) {
                // Fallback jika Permissions API geolocation tidak didukung
            }
        }

        // 2. Jika sudah pernah diizinkan sebelumnya:
        // Di iOS Safari, Permissions API sering mengembalikan 'prompt' setelah refresh sehingga memanggil
        // getCurrentPosition/watchPosition otomatis akan memunculkan popup native iOS berulang kali.
        // Gunakan koordinat terakhir yang tersimpan dan kirim ping senyap tanpa memicu popup ulang.
        if (hasGpsPermission()) {
            hidePermissionModal();
            if (isIOSDevice && nativeState !== 'granted') {
                lastKnownPos = lastKnownPos || loadCachedPos();
                sendPing(lastKnownPos || null);
                if (heartbeatTimer) clearInterval(heartbeatTimer);
                heartbeatTimer = setInterval(() => {
                    sendPing(lastKnownPos || null);
                }, 15000);
                return;
            }
            startLiveWatch();
            return;
        }

        // 3. Cukup tanya 1x saat pertama kali membuka Sales Force
        try {
            if (localStorage.getItem('sales_gps_prompted_once') === 'true' ||
                sessionStorage.getItem('sales_gps_dismissed_session') === 'true' ||
                localStorage.getItem('sales_gps_dismissed_session') === 'true') {
                hidePermissionModal();
                return;
            }
        } catch (e) {}

        // Subpages tidak boleh memunculkan modal izin GPS yang mengganggu alur kerja sales
        if (isSubPage()) {
            hidePermissionModal();
            return;
        }

        // 4. Jika benar-benar belum diizinkan dan di Dashboard Utama, baru tampilkan modal permintaan izin
        showPermissionModal();
    }

    document.addEventListener('DOMContentLoaded', () => {
        cleanAllGpsUi();
        if (isSubPage()) {
            hidePermissionModal();
        }
        if (isSalesRole()) {
            setTimeout(checkPermissionAndInit, 700);
        }
    });

    document.addEventListener('visibilitychange', () => {
        cleanAllGpsUi();
        if (!document.hidden && isSalesRole()) {
            if (lastKnownPos) {
                sendPing(lastKnownPos);
            }
        }
    });

    // Expose fungsi
    window.SalesLocationTracker = {
        start: startLiveWatch
    };
})();
