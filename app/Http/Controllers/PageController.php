<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\View;

class PageController extends Controller
{
    /**
     * Dashboard Utama (Sales App)
     */
    public function index()
    {
        return view('index');
    }

    /**
     * Halaman Panduan Alur Kerja
     */
    public function panduan()
    {
        $role = request()->get('role');
        if ($role === 'kacab') {
            return redirect('/pages_kacab/index_kacab.html');
        }
        if ($role === 'spv') {
            return redirect('/pages_spv/index_spv.html');
        }

        return redirect()->route('dashboard');
    }

    /**
     * Halaman Sales (pages/{page})
     */
    public function showSalesPage($page)
    {
        $cleanPage = str_replace('.html', '', $page);

        if ($cleanPage === 'index' || $cleanPage === '' || $cleanPage === 'dashboard' || $cleanPage === 'home') {
            return $this->index();
        }

        $removedPages = [
            'battle_card', 'order_tracker', 'ai_copilot', 'wa_studio', 'digital_card',
            'retention', 'delivery_ceremony', 'approval', 'eco_calculator', 'komparasi',
            'tss-simulator', 'pitstop', 'memory_match', 'game', 'hybrid_flow',
            'valet_park', 'drag_race', 'ao_report'
        ];
        if (in_array($cleanPage, $removedPages)) {
            return redirect('/');
        }

        if ($cleanPage === 'sph') {
            $cleanPage = 'quotation';
        }

        if ($cleanPage === 'mtoyota' || $cleanPage === 'booking_service' || $cleanPage === 'm-toyota') {
            $cleanPage = 'mtoyota_service';
        }

        if ($cleanPage === 'studio_flyer' || $cleanPage === 'poster') {
            $cleanPage = 'flyer';
        }

        if ($cleanPage === 'panduan' || $cleanPage === 'panduan_alur_kerja_sales_app') {
            return $this->panduan();
        }

        if ($cleanPage === 'quotation' || $cleanPage === 'sph') {
            $role = request()->query('role');
            if ($role === 'kacab') {
                return redirect('/pages_kacab/index_kacab.html');
            } elseif ($role === 'spv') {
                return redirect('/pages_spv/index_spv.html');
            }
            return redirect('/pages/kalkulator.html');
        }

        if ($cleanPage === 'ao_report' || $cleanPage === 'ao_report_kacab' || $cleanPage === 'ao_report_spv') {
            $role = request()->query('role');
            if ($role === 'kacab' || $cleanPage === 'ao_report_kacab') {
                return $this->showKacabPage('ao_report_kacab');
            } elseif ($role === 'spv' || $cleanPage === 'ao_report_spv') {
                return $this->showSpvPage('ao_report_spv');
            }
            $cleanPage = 'ao_report';
        }

        if (View::exists("pages.{$cleanPage}")) {
            return view("pages.{$cleanPage}");
        }

        abort(404, "Halaman sales '{$cleanPage}' tidak ditemukan.");
    }

    /**
     * Halaman Portal SPV (pages_spv/{page})
     */
    public function showSpvPage($page = 'index_spv')
    {
        $cleanPage = str_replace('.html', '', $page);

        if ($cleanPage === 'index' || $cleanPage === 'index_spv' || empty($cleanPage)) {
            return view('pages_spv.index_spv');
        }

        // Map legacy SPV URLs directly into the 15 Dashboard Ryan menus
        $paneMap = [
            'target' => '#pane-summary-foa',
            'target_kacab' => '#pane-summary-foa',
            'penjualan_kircon' => '#pane-executive',
            'penjualan_tco' => '#pane-tco',
            'penjualan_merchandise' => '#pane-tco',
            'polreg' => '#pane-area-mapping',
            'peta_canvassing' => '#pane-area-mapping',
            'peta_kunjungan' => '#pane-area-mapping',
            'followup_database' => '#pane-database',
            'ao_report' => '#pane-ao-report',
            'ao_report_cabang' => '#pane-ao-report',
            'ao_report_spv' => '#pane-ao-report',
            'wiraniaga' => '#pane-salesmen',
            'aktivitas' => '#pane-ws-matrix',
            'riwayat_foto_aktivitas' => '#pane-ws-matrix',
            'spv_coaching' => '#pane-salesmen',
            'briefing_generator' => '#pane-executive',
            'approval' => '#pane-spk-outstanding',
            'approval_kacab' => '#pane-spk-outstanding',
            'olx' => '#pane-olx',
            'mtoyota_service' => '#pane-sbi',
            'mtoyota' => '#pane-sbi',
            'booking_service' => '#pane-sbi',
            'm-toyota' => '#pane-sbi',
            'inventory' => '#pane-spk-outstanding',
            'kelola_data' => '#pane-executive',
        ];
        $hash = $paneMap[$cleanPage] ?? '#pane-executive';
        return redirect('/pages_spv/index_spv.html' . $hash);
    }

    /**
     * Halaman Portal Kacab (pages_kacab/{page})
     */
    public function showKacabPage($page = 'index_kacab')
    {
        $cleanPage = str_replace('.html', '', $page);

        if ($cleanPage === 'index' || empty($cleanPage)) {
            $cleanPage = 'index_kacab';
        }

        if ($cleanPage === 'panduan' || $cleanPage === 'panduan_alur_kerja_sales_app') {
            return redirect('/pages_kacab/index_kacab.html');
        }

        if ($cleanPage === 'sph' || $cleanPage === 'quotation') {
            return redirect('/pages_kacab/index_kacab.html');
        }

        if ($cleanPage === 'ao_report' || $cleanPage === 'ao_report_cabang') {
            $cleanPage = 'ao_report_kacab';
        }

        if ($cleanPage === 'aftersales' || $cleanPage === 'bengkel') {
            $cleanPage = 'after_sales';
        }

        if ($cleanPage === 'mtoyota' || $cleanPage === 'booking_service' || $cleanPage === 'm-toyota') {
            $cleanPage = 'mtoyota_service';
        }

        if ($cleanPage === 'approval') {
            $cleanPage = 'approval_kacab';
        }

        if ($cleanPage === 'laporan_eksekutif' || $cleanPage === 'laporan') {
            $cleanPage = 'laporan_kacab';
        }

        if ($cleanPage === 'peta_canvassing' || $cleanPage === 'canvassing') {
            $cleanPage = 'peta_kunjungan';
        }

        if ($cleanPage === 'target') {
            $cleanPage = 'target_kacab';
        }

        if (View::exists("pages_kacab.{$cleanPage}")) {
            return view("pages_kacab.{$cleanPage}");
        }

        abort(404, "Halaman Kacab '{$cleanPage}' tidak ditemukan.");
    }
}

