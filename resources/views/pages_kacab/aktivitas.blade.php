<!DOCTYPE html>
<html lang="id">

<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Kacab Desktop - Aktivitas Sales</title>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
  <link rel="stylesheet" href="/css/style_kacab.css?v={{ time() }}">

  <link rel="manifest" href="../manifest.json">
  <meta name="theme-color" content="#0f172a">
  <style>
    .kpi-card.clickable {
      cursor: pointer;
      transition: transform 0.2s, box-shadow 0.2s;
    }
    .kpi-card.clickable:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 18px rgba(0,0,0,0.08);
    }
    .tl-chip.gallery-link {
      background: #eff6ff;
      color: #1d4ed8;
      border: 1px solid #bfdbfe;
      cursor: pointer;
      transition: all 0.2s;
    }
    .tl-chip.gallery-link:hover {
      background: #2563eb;
      color: #ffffff;
    }

    .tl-chip-edit-btn {
      background: #fef3c7;
      color: #92400e;
      border: 1px solid #fde68a;
      border-radius: 6px;
      font-size: 11px;
      font-weight: 700;
      padding: 3px 8px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      transition: all 0.2s ease;
      margin-left: 4px;
    }
    .tl-chip-edit-btn:hover {
      background: #eb0a1e;
      color: #0f172a;
      border-color: #eb0a1e;
      transform: translateY(-1px);
    }
    .btn-detail-edit-btn:hover {
      background: #d97706 !important;
      transform: translateY(-1px);
    }

    .tl-photo {
      width: 68px !important;
      height: 68px !important;
      border-radius: 10px !important;
      object-fit: cover !important;
      border: 1px solid #e2e8f0 !important;
      flex-shrink: 0 !important;
      cursor: zoom-in !important;
      transition: all 0.2s ease !important;
      box-shadow: 0 2px 6px rgba(0,0,0,0.06) !important;
      display: block !important;
      background: #f8fafc;
    }
    .tl-photo:hover {
      transform: scale(1.05) !important;
      box-shadow: 0 6px 14px rgba(0,0,0,0.15) !important;
    }

    /* Kacab Input Aktivitas Button & Modal Styling */
    .btn-input-kacab-primary {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: linear-gradient(135deg, #cc1426, #990f1d);
      color: #ffffff;
      border: 1px solid rgba(255, 255, 255, 0.2);
      padding: 10px 18px;
      border-radius: 12px;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(204, 20, 38, 0.28);
      transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      white-space: nowrap;
    }
    .btn-input-kacab-primary:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 20px rgba(204, 20, 38, 0.4);
      background: linear-gradient(135deg, #e01d31, #b31222);
    }
    .btn-input-kacab-toolbar {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: #cc1426;
      color: #ffffff;
      border: none;
      padding: 8px 14px;
      border-radius: 9px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.2s;
      box-shadow: 0 2px 6px rgba(204, 20, 38, 0.25);
      white-space: nowrap;
    }
    .btn-input-kacab-toolbar:hover {
      background: #a30f1e;
      transform: translateY(-1px);
    }

    /* Modal Overlay & Card */
    .input-modal-overlay {
      display: none;
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.72);
      backdrop-filter: blur(6px);
      -webkit-backdrop-filter: blur(6px);
      z-index: 99998;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }
    .input-modal-card {
      background: #ffffff;
      border-radius: 20px;
      width: 100%;
      max-width: 720px;
      max-height: 90vh;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      box-shadow: 0 25px 60px rgba(0, 0, 0, 0.35);
      border: 1px solid #cbd5e1;
      animation: modalScaleUp 0.25s cubic-bezier(0.16, 1, 0.3, 1);
    }
    @keyframes modalScaleUp {
      from { opacity: 0; transform: scale(0.95) translateY(12px); }
      to { opacity: 1; transform: scale(1) translateY(0); }
    }
    .input-modal-header {
      flex-shrink: 0;
      background: #0f172a;
      color: #ffffff;
      padding: 18px 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid rgba(216, 164, 55, 0.4);
    }
    .input-modal-header-left {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .input-modal-icon {
      width: 42px;
      height: 42px;
      border-radius: 12px;
      background: linear-gradient(135deg, #cc1426, #8a0e1a);
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 19px;
      box-shadow: 0 4px 12px rgba(204, 20, 38, 0.35);
      border: 1px solid rgba(255, 255, 255, 0.15);
      flex-shrink: 0;
    }
    .input-modal-header h3 {
      margin: 0;
      font-size: 17px;
      font-weight: 800;
      letter-spacing: -0.3px;
      color: #ffffff;
    }
    .input-modal-sub {
      font-size: 12px;
      color: #cbd5e1;
      display: block;
      margin-top: 2px;
    }
    .input-modal-close {
      background: rgba(255, 255, 255, 0.12);
      border: none;
      color: #ffffff;
      width: 34px;
      height: 34px;
      border-radius: 50%;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.2s;
    }
    .input-modal-close:hover {
      background: rgba(255, 255, 255, 0.25);
      transform: rotate(90deg);
    }
    #formInputAktivitas {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
      overflow: hidden;
    }
    .input-modal-body {
      padding: 20px 24px;
      overflow-y: auto !important;
      -webkit-overflow-scrolling: touch;
      overscroll-behavior: contain;
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .input-modal-body::-webkit-scrollbar {
      width: 7px;
    }
    .input-modal-body::-webkit-scrollbar-track {
      background: #f1f5f9;
      border-radius: 8px;
    }
    .input-modal-body::-webkit-scrollbar-thumb {
      background: #cbd5e1;
      border-radius: 8px;
    }
    .input-modal-body::-webkit-scrollbar-thumb:hover {
      background: #94a3b8;
    }
    .badge-24jam {
      background: #eff6ff;
      color: #1d4ed8;
      border: 1px solid #bfdbfe;
      padding: 1px 6px;
      border-radius: 4px;
      font-size: 10px;
      font-weight: 700;
      margin-left: 4px;
    }
    .btn-quick-now {
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      color: #1d4ed8;
      font-size: 11px;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: 6px;
      cursor: pointer;
      transition: all 0.15s;
    }
    .btn-quick-now:hover {
      background: #2563eb;
      color: #ffffff;
    }
    .time-picker-indo {
      display: flex;
      align-items: center;
      gap: 6px;
      width: 100%;
    }
    .time-select-wrapper {
      position: relative;
      display: flex;
      align-items: center;
      flex: 1;
    }
    .time-icon {
      position: absolute;
      left: 10px;
      color: #94a3b8;
      font-size: 13px;
      pointer-events: none;
    }
    .form-control-time {
      width: 100%;
      padding: 9px 10px;
      border: 1.5px solid #cbd5e1;
      border-radius: 10px;
      font-size: 12.5px;
      font-weight: 600;
      color: #1e293b;
      background: #ffffff;
      font-family: inherit;
      transition: all 0.2s;
    }
    .time-select-wrapper:first-child .form-control-time {
      padding-left: 32px;
    }
    .form-control-time:focus {
      outline: none;
      border-color: #cc1426;
      box-shadow: 0 0 0 3px rgba(204, 20, 38, 0.12);
    }
    .time-separator {
      font-weight: 800;
      font-size: 16px;
      color: #475569;
    }
    .wib-label {
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      color: #475569;
      font-size: 11.5px;
      font-weight: 800;
      padding: 8px 10px;
      border-radius: 8px;
      white-space: nowrap;
    }
    .time-preview-text {
      font-size: 11px;
      color: #0369a1;
      background: #f0f9ff;
      border: 1px solid #e0f2fe;
      border-radius: 6px;
      padding: 4px 8px;
      margin-top: 4px;
      display: flex;
      align-items: center;
      gap: 5px;
    }
    .kacab-action-banner {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      background: #fdf2f2;
      border: 1px solid #fee2e2;
      border-left: 4px solid #cc1426;
      border-radius: 10px;
      padding: 11px 14px;
      font-size: 12px;
      color: #7f1d1d;
      line-height: 1.5;
    }
    .form-section-title {
      font-size: 12px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #475569;
      margin-top: 6px;
      margin-bottom: 2px;
      display: flex;
      align-items: center;
      gap: 8px;
      border-bottom: 1px dashed #e2e8f0;
      padding-bottom: 5px;
    }
    .form-section-title i {
      color: #cc1426;
    }
    .form-grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
    }
    @media (max-width: 600px) {
      .form-grid-2 {
        grid-template-columns: 1fr;
      }
    }
    .form-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .form-label {
      font-size: 12.5px;
      font-weight: 700;
      color: #1e293b;
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .form-label .req {
      color: #ef4444;
    }
    .form-sublabel {
      font-size: 11px;
      color: #94a3b8;
      font-weight: 500;
    }
    .custom-input-wrapper,
    .custom-select-wrapper {
      position: relative;
      display: flex;
      align-items: center;
      width: 100%;
    }
    .input-icon,
    .select-icon {
      position: absolute;
      left: 12px;
      color: #94a3b8;
      font-size: 14px;
      pointer-events: none;
    }
    .form-control {
      width: 100%;
      padding: 10px 14px;
      border: 1.5px solid #cbd5e1;
      border-radius: 10px;
      font-size: 13px;
      color: #1e293b;
      background: #ffffff;
      font-family: inherit;
      transition: all 0.2s;
      box-sizing: border-box;
    }
    .form-control.with-icon {
      padding-left: 36px;
    }
    .form-control:focus {
      outline: none;
      border-color: #cc1426;
      box-shadow: 0 0 0 3px rgba(204, 20, 38, 0.12);
    }
    .sesi-radio-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
    }
    @media (max-width: 520px) {
      .sesi-radio-grid {
        grid-template-columns: 1fr;
      }
    }
    .sesi-radio-card {
      position: relative;
      cursor: pointer;
      border: 1.5px solid #e2e8f0;
      background: #f8fafc;
      border-radius: 12px;
      padding: 9px 12px;
      transition: all 0.2s;
      display: flex;
      align-items: center;
    }
    .sesi-radio-card input {
      position: absolute;
      opacity: 0;
      pointer-events: none;
    }
    .sesi-content {
      display: flex;
      align-items: center;
      gap: 10px;
      width: 100%;
    }
    .sesi-icon {
      width: 32px;
      height: 32px;
      border-radius: 9px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 15px;
      flex-shrink: 0;
    }
    .sesi-icon.morning {
      background: #fef3c7;
      color: #d97706;
    }
    .sesi-icon.noon {
      background: #ffedd5;
      color: #ea580c;
    }
    .sesi-icon.evening {
      background: #ede9fe;
      color: #7c3aed;
    }
    .sesi-text {
      display: flex;
      flex-direction: column;
    }
    .sesi-title {
      font-weight: 700;
      font-size: 12.5px;
      color: #1e293b;
    }
    .sesi-time {
      font-size: 10.5px;
      color: #64748b;
    }
    .sesi-radio-card.active,
    .sesi-radio-card:has(input:checked) {
      background: #ffffff;
      border-color: #cc1426;
      box-shadow: 0 4px 12px rgba(204, 20, 38, 0.12);
    }
    .sesi-radio-card:has(input:checked) .sesi-title {
      color: #cc1426;
    }
    .upload-dropzone {
      border: 2px dashed #cbd5e1;
      border-radius: 14px;
      background: #f8fafc;
      padding: 16px;
      text-align: center;
      cursor: pointer;
      transition: all 0.2s;
    }
    .upload-dropzone:hover {
      border-color: #cc1426;
      background: #fdf2f2;
    }
    .dropzone-inner {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }
    .dropzone-icon {
      width: 42px;
      height: 42px;
      border-radius: 50%;
      background: #eff6ff;
      color: #2563eb;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 19px;
    }
    .btn-browse-file {
      background: #ffffff;
      border: 1px solid #cbd5e1;
      color: #334155;
      padding: 5px 13px;
      border-radius: 8px;
      font-size: 11px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      cursor: pointer;
    }
    .foto-preview-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(88px, 1fr));
      gap: 10px;
    }
    .foto-thumb-item {
      position: relative;
      border-radius: 10px;
      overflow: hidden;
      height: 88px;
      box-shadow: 0 2px 6px rgba(0,0,0,0.1);
      border: 1px solid #e2e8f0;
    }
    .foto-thumb-item img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .foto-remove-btn {
      position: absolute;
      top: 4px;
      right: 4px;
      background: rgba(220, 38, 38, 0.85);
      color: #ffffff;
      border: none;
      border-radius: 50%;
      width: 22px;
      height: 22px;
      cursor: pointer;
      font-size: 11px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.15s;
    }
    .foto-remove-btn:hover {
      background: #dc2626;
      transform: scale(1.1);
    }
    .btn-clear-photos {
      background: transparent;
      border: none;
      color: #ef4444;
      font-size: 11.5px;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .quick-date-btns {
      display: flex;
      gap: 6px;
    }
    .btn-quick-date {
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      color: #1d4ed8;
      font-size: 11px;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: 6px;
      cursor: pointer;
      transition: all 0.15s;
    }
    .btn-quick-date:hover {
      background: #2563eb;
      color: #ffffff;
    }
    .sales-combobox-wrapper {
      position: relative;
      width: 100%;
    }
    .sales-input-field-wrapper {
      position: relative;
      display: flex;
      align-items: center;
      width: 100%;
    }
    .sales-search-icon {
      position: absolute;
      left: 12px;
      color: #94a3b8;
      font-size: 13px;
      pointer-events: none;
      transition: color 0.2s;
    }
    .sales-input-field-wrapper:focus-within .sales-search-icon {
      color: #cc1426;
    }
    .sales-search-input {
      padding-left: 36px !important;
      padding-right: 36px !important;
      font-weight: 600;
    }
    .btn-clear-sales {
      position: absolute;
      right: 10px;
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      color: #64748b;
      cursor: pointer;
      width: 22px;
      height: 22px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      font-size: 11px;
      transition: all 0.15s;
    }
    .btn-clear-sales:hover {
      background: #fee2e2;
      border-color: #fca5a5;
      color: #dc2626;
    }
    .sales-dropdown-menu {
      position: absolute;
      top: calc(100% + 5px);
      left: 0;
      right: 0;
      background: #ffffff;
      border: 1.5px solid #cbd5e1;
      border-radius: 12px;
      box-shadow: 0 14px 28px -4px rgba(15, 23, 42, 0.16), 0 4px 10px -2px rgba(15, 23, 42, 0.08);
      z-index: 1050;
      max-height: 270px;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      animation: fadeInDropdown 0.15s ease-out;
    }
    @keyframes fadeInDropdown {
      from { opacity: 0; transform: translateY(-4px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .sales-dropdown-header {
      padding: 8px 12px;
      background: #f8fafc;
      border-bottom: 1px solid #e2e8f0;
      font-size: 11px;
      color: #64748b;
      font-weight: 700;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-shrink: 0;
    }
    .sales-dropdown-hint {
      font-size: 10px;
      color: #94a3b8;
    }
    .sales-dropdown-hint kbd {
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 3px;
      padding: 1px 4px;
      font-size: 9.5px;
      font-family: inherit;
    }
    .sales-dropdown-list {
      overflow-y: auto;
      max-height: 225px;
      padding: 6px;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .sales-dropdown-list::-webkit-scrollbar {
      width: 6px;
    }
    .sales-dropdown-list::-webkit-scrollbar-thumb {
      background: #cbd5e1;
      border-radius: 4px;
    }
    .sales-dropdown-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 7px 10px;
      border-radius: 8px;
      cursor: pointer;
      transition: all 0.15s;
      gap: 10px;
      user-select: none;
    }
    .sales-dropdown-item:hover,
    .sales-dropdown-item.is-focused {
      background: #fef2f2;
    }
    .sales-dropdown-item.is-selected {
      background: #fee2e2;
      border-left: 3px solid #cc1426;
    }
    .sales-item-left {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
      flex: 1;
    }
    .sales-item-avatar {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: #fee2e2;
      color: #cc1426;
      font-weight: 800;
      font-size: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .sales-dropdown-item.is-selected .sales-item-avatar {
      background: #cc1426;
      color: #ffffff;
    }
    .sales-item-info {
      min-width: 0;
      flex: 1;
    }
    .sales-item-name {
      font-weight: 700;
      font-size: 12.5px;
      color: #0f172a;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .sales-item-spv {
      font-size: 11px;
      color: #64748b;
      margin-top: 1px;
    }
    .sales-item-right {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }
    .sales-search-highlight {
      background: #fef08a;
      color: #854d0e;
      padding: 0 1px;
      border-radius: 2px;
      font-weight: 800;
    }
    .sales-info-chip {
      display: flex;
      align-items: center;
      gap: 10px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 8px 12px;
      margin-top: 6px;
    }
    .sales-avatar-badge {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      background: #fee2e2;
      color: #cc1426;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 800;
      font-size: 13px;
      flex-shrink: 0;
    }
    .sales-name-chip {
      font-weight: 700;
      font-size: 13px;
      color: #0f172a;
    }
    .sales-spv-chip {
      font-size: 11px;
      color: #64748b;
    }
    .badge-tingkatan {
      background: #e2e8f0;
      color: #334155;
      padding: 1px 6px;
      border-radius: 4px;
      font-size: 10px;
      font-weight: 700;
    }
    .btn-change-sales {
      background: #ffffff;
      border: 1px solid #cbd5e1;
      color: #475569;
      padding: 4px 10px;
      border-radius: 6px;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      transition: all 0.15s;
    }
    .btn-change-sales:hover {
      background: #cc1426;
      border-color: #cc1426;
      color: #ffffff;
    }
    .input-modal-footer {
      padding: 14px 24px;
      background: #f8fafc;
      border-top: 1px solid #e2e8f0;
      display: flex;
      justify-content: flex-end;
      gap: 12px;
    }
    .btn-modal-cancel {
      background: #ffffff;
      border: 1.5px solid #cbd5e1;
      color: #475569;
      padding: 9px 18px;
      border-radius: 10px;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.2s;
    }
    .btn-modal-cancel:hover {
      background: #f1f5f9;
      color: #1e293b;
    }
    .btn-modal-save {
      background: linear-gradient(135deg, #cc1426, #990f1d);
      border: none;
      color: #ffffff;
      padding: 9px 22px;
      border-radius: 10px;
      font-size: 13px;
      font-weight: 800;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      box-shadow: 0 4px 14px rgba(204, 20, 38, 0.3);
      transition: all 0.2s;
    }
    .btn-modal-save:hover {
      transform: translateY(-1px);
      box-shadow: 0 6px 18px rgba(204, 20, 38, 0.4);
      background: linear-gradient(135deg, #e01d31, #b31222);
    }
    /* Detail Activity Modal Enhancement */
    .detail-overlay.open {
      display: flex !important;
      opacity: 1;
    }
    .zoom-overlay.open {
      display: flex !important;
    }
    .badge-sesi-pill {
      background: #fef3c7;
      color: #92400e;
      border: 1px solid #fde68a;
      font-size: 11px;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: 6px;
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }
    .badge-durasi-pill {
      background: #eff6ff;
      color: #1e40af;
      border: 1px solid #bfdbfe;
      font-size: 11px;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: 6px;
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }
    .det-sales-strip {
      display: flex;
      align-items: center;
      gap: 12px;
      background: #f8fafc;
      border: 1.5px solid #e2e8f0;
      border-radius: 12px;
      padding: 10px 14px;
      margin-bottom: 14px;
    }
    .det-sales-avatar {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: #fee2e2;
      color: #cc1426;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 16px;
      font-weight: 800;
      flex-shrink: 0;
    }
    .det-sales-info {
      flex: 1;
      min-width: 0;
    }
    .det-sales-name {
      font-size: 13.5px;
      font-weight: 800;
      color: #0f172a;
    }
    .det-sales-meta {
      font-size: 11.5px;
      color: #64748b;
      margin-top: 2px;
    }
    .detail-photo-area {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-bottom: 16px;
    }
    .detail-photo-main-container {
      position: relative;
      border-radius: 14px;
      overflow: hidden;
      background: #0f172a;
      max-height: 320px;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.12);
    }
    .detail-photo-main-container img {
      width: 100%;
      max-height: 320px;
      object-fit: contain;
      cursor: zoom-in;
      transition: transform 0.2s;
    }
    .btn-zoom-corner {
      position: absolute;
      top: 10px;
      right: 10px;
      background: rgba(15, 23, 42, 0.75);
      backdrop-filter: blur(4px);
      color: #ffffff;
      border: 1px solid rgba(255, 255, 255, 0.3);
      padding: 5px 11px;
      border-radius: 8px;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 5px;
      transition: background 0.15s;
    }
    .btn-zoom-corner:hover {
      background: #cc1426;
    }
    .det-photo-counter {
      position: absolute;
      bottom: 10px;
      left: 10px;
      background: rgba(15, 23, 42, 0.75);
      backdrop-filter: blur(4px);
      color: #ffffff;
      padding: 3px 8px;
      border-radius: 6px;
      font-size: 10.5px;
      font-weight: 700;
    }
    .detail-thumbs {
      display: flex;
      gap: 8px;
      overflow-x: auto;
      padding: 4px 0;
    }
    .detail-thumb-item {
      width: 62px;
      height: 62px;
      border-radius: 10px;
      overflow: hidden;
      border: 2px solid #cbd5e1;
      cursor: pointer;
      flex-shrink: 0;
      transition: all 0.15s;
    }
    .detail-thumb-item:hover {
      border-color: #94a3b8;
    }
    .detail-thumb-item.active {
      border-color: #cc1426;
      box-shadow: 0 0 0 2px rgba(204, 20, 38, 0.35);
    }
    .detail-thumb-item img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .det-keterangan-box {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 12px 14px;
      font-size: 13px;
      line-height: 1.6;
      color: #1e293b;
      white-space: pre-wrap;
      font-weight: 500;
    }
    .detail-modal-footer {
      padding: 12px 22px;
      background: #f8fafc;
      border-top: 1px solid #e2e8f0;
      display: flex;
      justify-content: flex-end;
      align-items: center;
    }
    .btn-detail-close-btn {
      background: #ffffff;
      border: 1.5px solid #cbd5e1;
      color: #334155;
      padding: 8px 18px;
      border-radius: 9px;
      font-size: 12.5px;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.15s;
    }
    .btn-detail-close-btn:hover {
      background: #f1f5f9;
      color: #0f172a;
    }
  </style>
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
            <span class="kcb-breadcrumb-item active">Aktivitas Sales</span>
          </div>
          <h2 id="pageTitle">Aktivitas Sales</h2>
          <p class="page-sub">Monitoring &amp; timeline aktivitas harian seluruh wiraniaga cabang</p>
        </div>
        <div style="display: flex; align-items: center; gap: 10px;">
          <button type="button" class="btn-bulk-upload-kacab" onclick="openBulkUploadModal()" style="background: linear-gradient(135deg, #0f172a, #1e293b); color: #ffffff; border: 1px solid rgba(255,255,255,0.2); padding: 10px 18px; border-radius: 12px; font-size: 13px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; box-shadow: 0 4px 14px rgba(0,0,0,0.15); transition: all 0.2s;">
            <i class="fa-solid fa-cloud-arrow-up" style="color: #eb0a1e;"></i>
            <span>Upload Banyak Foto</span>
          </button>
          <button type="button" class="btn-input-kacab-primary" onclick="openInputAktivitasModal()">
            <i class="fa-solid fa-circle-plus"></i>
            <span>Input Aktivitas Sales</span>
          </button>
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
      </div>

      <!-- KPI Executive Summary Cards -->
      <div class="grid-4" style="margin-bottom: 18px;">
        <div class="kpi-card" style="border-left: 4px solid #eb0a1e;">
          <div class="kpi-head">
            <span class="kpi-title">Total Aktivitas Terpantau</span>
            <div class="kpi-icon gold"><i class="fa-solid fa-list-check"></i></div>
          </div>
          <div class="kpi-value" id="kpiTotalAkt">0</div>
          <div class="kpi-sub" id="kpiAktBreakdown">
            <span style="color:#10b981; font-weight:700;" id="kpiAktSelesai">0 Selesai</span> &middot; 
            <span style="color:#f59e0b; font-weight:700;" id="kpiAktProses">0 Proses</span> &middot; 
            <span style="color:#0284c7; font-weight:700;" id="kpiAktRencana">0 Rencana</span>
          </div>
        </div>

        <div class="kpi-card" style="border-left: 4px solid #10b981;">
          <div class="kpi-head">
            <span class="kpi-title">Sales Aktif Lapor Hari Ini</span>
            <div class="kpi-icon green"><i class="fa-solid fa-user-check"></i></div>
          </div>
          <div class="kpi-value" id="kpiSalesAktifHariIni">0 <small style="font-size:13px; color:#64748b;" id="kpiSalesTotalLabel">/ 50 Sales</small></div>
          <div class="kpi-sub">
            <span style="color:#10b981; font-weight:700;" id="kpiSalesAktifPct">0%</span> wiraniaga telah input kegiatan
          </div>
        </div>

        <div class="kpi-card clickable" onclick="openBelumLaporModal()" style="border-left: 4px solid #ef4444;" title="Klik untuk lihat daftar sales yang belum input hari ini">
          <div class="kpi-head">
            <span class="kpi-title" style="color: #b91c1c;">Belum Lapor Hari Ini <i class="fa-solid fa-arrow-up-right-from-square" style="font-size:10px; margin-left:4px;"></i></span>
            <div class="kpi-icon red"><i class="fa-solid fa-user-clock"></i></div>
          </div>
          <div class="kpi-value" style="color:#b91c1c;" id="kpiSalesBelumLapor">0 <small style="font-size:13px; color:#ef4444;">Sales</small></div>
          <div class="kpi-sub">
            <span style="color:#ef4444; font-weight:700;"><i class="fa-solid fa-circle-exclamation"></i> Klik di sini</span> untuk tegur / ingatkan
          </div>
        </div>

        <div class="kpi-card clickable" onclick="location.href='riwayat_foto_aktivitas.html'" style="border-left: 4px solid #2563eb;" title="Buka Galeri Foto Aktivitas & Pameran">
          <div class="kpi-head">
            <span class="kpi-title">Galeri Foto Pameran</span>
            <div class="kpi-icon blue"><i class="fa-solid fa-images"></i></div>
          </div>
          <div class="kpi-value" id="kpiFotoPameran">108+ <small style="font-size:13px; color:#2563eb;">Foto</small></div>
          <div class="kpi-sub">
            <span style="color:#2563eb; font-weight:700;"><i class="fa-solid fa-camera"></i> Buka Galeri Dokumentasi &rarr;</span>
          </div>
        </div>
      </div>

      <div class="kcb-card">
        <div class="toolbar" style="flex-wrap: wrap; gap: 10px;">
          <div class="search-box" style="min-width: 220px; flex: 1.5;">
            <i class="fa-solid fa-magnifying-glass"></i>
            <input type="text" id="searchActivity" placeholder="Cari nama sales, keterangan, lokasi..."
              oninput="applyTimelineFilters()">
          </div>

          <div class="select-box">
            <i class="fa-solid fa-calendar-days"></i>
            <select id="filterDatePreset" onchange="handleDatePresetChange()">
              <option value="all">Semua Waktu</option>
              <option value="today">Hari Ini</option>
              <option value="yesterday">Kemarin</option>
              <option value="last7">7 Hari Terakhir</option>
              <option value="thisMonth">Bulan Ini</option>
              <option value="custom">Pilih Tanggal...</option>
            </select>
          </div>

          <div id="customDateRangeBox" style="display: none; align-items: center; gap: 6px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 4px 10px;">
            <input type="date" id="dateStart" onchange="applyTimelineFilters()" style="border:none; background:transparent; font-size:12px; font-weight:600; color:#1e293b; outline:none;">
            <span style="color:#94a3b8; font-size:12px;">s/d</span>
            <input type="date" id="dateEnd" onchange="applyTimelineFilters()" style="border:none; background:transparent; font-size:12px; font-weight:600; color:#1e293b; outline:none;">
          </div>

          <div class="select-box">
            <i class="fa-solid fa-user-tie"></i>
            <select id="filterSpv" onchange="onSpvFilterChange()">
              <option value="">Semua SPV</option>
            </select>
          </div>

          <div class="select-box" style="min-width: 170px;">
            <i class="fa-solid fa-users"></i>
            <select id="filterSales" onchange="applyTimelineFilters()">
              <option value="">Semua Wiraniaga</option>
            </select>
          </div>

          <div class="select-box">
            <i class="fa-solid fa-tag"></i>
            <select id="filterTipe" onchange="applyTimelineFilters()">
              <option value="">Semua Tipe</option>
            </select>
          </div>

          <div class="select-box">
            <i class="fa-solid fa-circle-half-stroke"></i>
            <select id="filterStatus" onchange="applyTimelineFilters()">
              <option value="">Semua Status</option>
              <option value="Rencana">Rencana</option>
              <option value="Sedang Dilakukan">Sedang Dilakukan</option>
              <option value="Selesai">Selesai</option>
            </select>
          </div>

          <div class="spacer"></div>
          <button type="button" class="btn-bulk-upload-toolbar" onclick="openBulkUploadModal()" style="background: #0f172a; color: #ffffff; border: 1px solid #334155; padding: 8px 14px; border-radius: 9px; font-size: 12px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; box-shadow: 0 2px 6px rgba(0,0,0,0.1); transition: all 0.2s;">
            <i class="fa-solid fa-cloud-arrow-up" style="color: #eb0a1e;"></i> Upload Banyak Foto
          </button>
          <button type="button" class="btn-input-kacab-toolbar" onclick="openInputAktivitasModal()">
            <i class="fa-solid fa-plus"></i> Input Aktivitas
          </button>
          <span class="result-count" id="activityCount"></span>
        </div>

        <div id="timelineContainer" class="timeline">
          <p class="loading-state"><i class="fa-solid fa-spinner fa-spin"></i> Memuat timeline aktivitas...</p>
        </div>
      </div>
    </main>
  </div>

  <!-- Image Zoom Modal -->
  <div id="imageZoomModal" class="zoom-overlay">
    <button class="zoom-close" onclick="closeImageZoom()" aria-label="Tutup foto"><i
        class="fa-solid fa-xmark"></i></button>
    <img id="zoomedImg" src="" alt="Foto aktivitas">
  </div>

  <!-- Activity Detail Modal -->
  <div id="activityDetailModal" class="detail-overlay" onclick="if(event.target===this)closeActivityDetail()">
    <div class="detail-modal">
      <div class="detail-header">
        <div class="detail-header-left">
          <div class="detail-header-icon"><i id="detIcon" class="fa-solid fa-list-check"></i></div>
          <div>
            <h3 id="detTitle">Detail Aktivitas Wiraniaga</h3>
            <span class="detail-header-sub">Rincian lengkap perekaman kegiatan cabang</span>
          </div>
        </div>
        <button type="button" class="detail-close" onclick="closeActivityDetail()" aria-label="Tutup detail">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <div class="detail-body">
        <!-- Status & Time Bar -->
        <div class="detail-status-row">
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <span id="detStatusBadge" class="badge badge-approved">Selesai</span>
            <span id="detSesiBadge" class="badge-sesi-pill"><i class="fa-solid fa-sun"></i> Sesi Pagi</span>
            <span id="detDurasiBadge" class="badge-durasi-pill"><i class="fa-solid fa-hourglass-half"></i> 1 Jam</span>
          </div>
          <span id="detTime" class="detail-time"><i class="fa-regular fa-clock"></i> -</span>
        </div>

        <!-- Sales Profile Strip -->
        <div class="det-sales-strip">
          <div class="det-sales-avatar" id="detSalesAvatar">S</div>
          <div class="det-sales-info">
            <div class="det-sales-name" id="detNamaSalesVal">-</div>
            <div class="det-sales-meta">
              <span>SPV: <strong id="detSpvVal" style="color:#0f172a;">-</strong></span> &bull; 
              <span id="detTingkatanVal" class="badge-tingkatan">Executive</span>
            </div>
          </div>
          <div id="detSalesContactArea">
            <!-- Dynamic WhatsApp button -->
          </div>
        </div>

        <!-- Photo Documentation Area -->
        <div id="detPhotoArea" class="detail-photo-area">
          <div class="detail-photo-main-container">
            <img id="detMainPhoto" src="" onclick="zoomMainPhoto()" alt="Foto aktivitas" title="Klik untuk memperbesar">
            <button type="button" class="btn-zoom-corner" onclick="zoomMainPhoto()" title="Perbesar Layar Penuh">
              <i class="fa-solid fa-expand"></i> Layar Penuh
            </button>
            <span id="detPhotoCounter" class="det-photo-counter">Foto 1 dari 1</span>
          </div>
          <div id="detThumbs" class="detail-thumbs"></div>
        </div>

        <div id="detNoPhotoBanner" class="detail-no-photo-banner" style="display:none; align-items:center; gap:12px; padding:12px 16px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; margin-bottom:16px; color:#475569; font-size:13px;">
          <div style="width:38px; height:38px; border-radius:8px; background:#eff6ff; color:#2563eb; display:flex; align-items:center; justify-content:center; flex-shrink:0; font-size:18px;">
            <i class="fa-solid fa-phone-volume"></i>
          </div>
          <div style="flex:1;">
            <div style="font-weight:600; color:#1e293b; font-size:13px; margin-bottom:2px;">Aktivitas Telepon / WhatsApp CRM</div>
            <div style="color:#64748b; font-size:12px; line-height:1.4;">Perekaman aktivitas sistem otomatis tanpa lampiran foto fisik.</div>
          </div>
        </div>

        <div class="detail-info-list">
          <div class="detail-info-row">
            <div class="detail-info-icon blue"><i class="fa-solid fa-tag"></i></div>
            <div style="flex:1;">
              <div class="detail-info-label">Tipe Kegiatan</div>
              <div class="detail-info-value" id="detTipeVal" style="font-weight:700; color:#0f172a;">-</div>
            </div>
          </div>

          <div class="detail-info-row" style="flex-direction:column; align-items:stretch; gap:8px;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <div style="display:flex; gap:12px; align-items:center;">
                <div class="detail-info-icon green"><i class="fa-solid fa-location-dot"></i></div>
                <div>
                  <div class="detail-info-label">Lokasi Pelaksanaan</div>
                  <div class="detail-info-value" id="detLokasiVal" style="font-weight:600; color:#1e293b;">-</div>
                </div>
              </div>
              <a id="detMapBtn" href="#" target="_blank" class="detail-map-btn" style="display:none;">
                <i class="fa-solid fa-map-location-dot"></i> Buka Maps
              </a>
            </div>
          </div>

          <div class="detail-info-row" style="flex-direction:column; align-items:stretch; gap:6px;">
            <div style="display:flex; align-items:center; gap:8px;">
              <div class="detail-info-icon blue"><i class="fa-solid fa-align-left"></i></div>
              <div class="detail-info-label" style="font-size:12px; font-weight:700; color:#334155;">Catatan &amp; Keterangan Kegiatan</div>
            </div>
            <div class="det-keterangan-box" id="detKeteranganVal">-</div>
          </div>
        </div>
      </div>

      <div class="detail-modal-footer" style="display:flex; justify-content:space-between; align-items:center; gap:12px;">
        <button type="button" class="btn-detail-edit-btn" onclick="openEditAktivitasFromDetail()" style="background:#0f172a; color:#ffffff; color:#ffffff; font-weight:800; border:none; padding:9px 18px; border-radius:10px; cursor:pointer; display:inline-flex; align-items:center; gap:7px; font-size:13px; box-shadow:0 2px 8px rgba(216,164,55,0.3); transition:all 0.2s;">
          <i class="fa-solid fa-pen-to-square"></i> Edit Aktivitas
        </button>
        <button type="button" class="btn-detail-close-btn" onclick="closeActivityDetail()">
          <i class="fa-solid fa-xmark"></i> Tutup Detail
        </button>
      </div>
    </div>
  </div>

  <!-- Modal Edit Aktivitas oleh Kacab -->
  <div id="editAktivitasModal" class="input-modal-overlay">
    <div class="input-modal-card">
      <div class="input-modal-header">
        <div class="input-modal-header-left">
          <div class="input-modal-icon" style="background: rgba(235,10,30,0.1); color: #eb0a1e;">
            <i class="fa-solid fa-pen-to-square"></i>
          </div>
          <div>
            <h3>Edit Informasi Aktivitas Sales</h3>
            <span class="input-modal-sub">Perbarui nama sales, lokasi tempat, keterangan, atau dokumentasi</span>
          </div>
        </div>
        <button type="button" class="input-modal-close" onclick="closeEditAktivitasModal()" aria-label="Tutup modal">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <form id="formEditAktivitas" onsubmit="submitEditAktivitas(event)" enctype="multipart/form-data">
        <input type="hidden" id="editAktivitasId" name="aktivitas_id">
        <input type="hidden" id="editSalesAccountId" name="sales_account_id">

        <div class="input-modal-body">
          
          <!-- Banner info otorisasi edit kacab -->
          <div class="kacab-action-banner" style="background:#fffbeb; border-color:#fef3c7; color:#92400e;">
            <i class="fa-solid fa-shield-halved" style="font-size:16px; margin-top:2px; color:#d97706;"></i>
            <div>
              <strong>Mode Edit Kepala Cabang:</strong> Anda memiliki otorisasi penuh untuk mengubah nama wiraniaga, tipe kegiatan, tempat lokasi, tanggal/jam, maupun catatan keterangan aktivitas.
            </div>
          </div>

          <!-- Section 1: Sales / Wiraniaga -->
          <div class="form-section-title">
            <i class="fa-solid fa-user-check"></i> 1. Wiraniaga Pelaksana
          </div>
          <div class="form-group">
            <label class="form-label">Nama Wiraniaga / Sales <span class="req">*</span></label>
            <div class="custom-select-wrapper">
              <i class="fa-solid fa-user select-icon"></i>
              <select id="editSelectSales" name="nama_sales" class="form-control with-icon" required onchange="onEditSalesChange(this)">
                <!-- Generated dynamically via JS -->
              </select>
            </div>
          </div>

          <!-- Section 2: Waktu Pelaksanaan -->
          <div class="form-section-title">
            <i class="fa-solid fa-calendar-day"></i> 2. Tanggal, Jam &amp; Sesi Pelaksanaan
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label">Tanggal Kegiatan <span class="req">*</span></label>
              <div class="custom-input-wrapper">
                <i class="fa-solid fa-calendar-days input-icon"></i>
                <input type="date" id="editTanggal" name="tanggal" class="form-control with-icon" required>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Jam Pelaksanaan (WIB)</label>
              <div class="custom-input-wrapper">
                <i class="fa-regular fa-clock input-icon"></i>
                <input type="time" id="editJam" name="jam" class="form-control with-icon" required>
              </div>
            </div>
          </div>

          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label">Sesi Waktu <span class="req">*</span></label>
              <div class="custom-select-wrapper">
                <i class="fa-solid fa-sun select-icon"></i>
                <select id="editSesiWaktu" name="sesi_waktu" class="form-control with-icon" required>
                  <option value="Pagi">Pagi (08:00 - 12:00)</option>
                  <option value="Siang">Siang (12:00 - 15:30)</option>
                  <option value="Sore">Sore (15:30 - 18:30)</option>
                  <option value="Malam">Malam (18:30 - Selesai)</option>
                </select>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Durasi Kegiatan</label>
              <div class="custom-select-wrapper">
                <i class="fa-solid fa-hourglass-half select-icon"></i>
                <select id="editDurasi" name="durasi" class="form-control with-icon">
                  <option value="30 Menit">30 Menit</option>
                  <option value="1 Jam">1 Jam</option>
                  <option value="90 Menit">90 Menit</option>
                  <option value="2 Jam">2 Jam</option>
                  <option value="3 Jam">3 Jam</option>
                  <option value="Full Day (4+ Jam)">Full Day (4+ Jam)</option>
                </select>
              </div>
            </div>
          </div>

          <!-- Section 3: Detail Kegiatan & Lokasi -->
          <div class="form-section-title">
            <i class="fa-solid fa-list-check"></i> 3. Tipe Kegiatan, Lokasi &amp; Status
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label">Tipe Aktivitas <span class="req">*</span></label>
              <div class="custom-select-wrapper">
                <i class="fa-solid fa-tag select-icon"></i>
                <select id="editTipeAktivitas" name="tipe_aktivitas" class="form-control with-icon" required>
                  <option value="Pameran (Exhibition / Booth)">🎪 Pameran (Exhibition / Booth Mall)</option>
                  <option value="Canvassing Lapangan / Door to Door">🚶 Canvassing Lapangan / Door to Door</option>
                  <option value="Pertemuan Prospek / Kantor Customer">🏢 Pertemuan Prospek / Kantor Customer</option>
                  <option value="Flyering & Prospecting">📄 Flyering &amp; Prospecting</option>
                  <option value="Customer Gathering & Event Cabang">🎉 Customer Gathering &amp; Event Cabang</option>
                  <option value="Test Drive Bersama Customer">🚗 Test Drive Bersama Customer</option>
                  <option value="Follow Up Database CRM (Telepon/WA)">📞 Follow Up Database CRM (Telepon/WA)</option>
                  <option value="Digital Marketing / Live TikTok / Medsos">📱 Digital Marketing / Live TikTok / Medsos</option>
                  <option value="Delivery Ceremony / Handover Unit">🔑 Delivery Ceremony / Handover Unit</option>
                  <option value="Aktivitas Lainnya">📝 Aktivitas Lainnya</option>
                </select>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Status Aktivitas <span class="req">*</span></label>
              <div class="custom-select-wrapper">
                <i class="fa-solid fa-circle-check select-icon"></i>
                <select id="editStatus" name="status" class="form-control with-icon" required>
                  <option value="Selesai">✅ Selesai (Hasil Kegiatan Tuntas)</option>
                  <option value="Sedang Dilakukan">⏳ Sedang Dilakukan</option>
                  <option value="Rencana">📋 Rencana (Jadwal Kegiatan)</option>
                </select>
              </div>
            </div>
          </div>

          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label">Tempat / Lokasi Kegiatan <span class="req">*</span></label>
              <div class="custom-input-wrapper">
                <i class="fa-solid fa-location-dot input-icon"></i>
                <input type="text" id="editLokasi" name="lokasi" class="form-control with-icon" placeholder="Contoh: Trans Studio Mall Bandung / Borma / Showroom" required>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Jumlah Prospek Didapat</label>
              <div class="custom-input-wrapper">
                <i class="fa-solid fa-users-viewfinder input-icon"></i>
                <input type="number" id="editJumlahProspek" name="jumlah_prospek" min="0" class="form-control with-icon" placeholder="0">
              </div>
            </div>
          </div>

          <!-- Section 4: Foto Dokumentasi -->
          <div class="form-section-title">
            <i class="fa-solid fa-camera"></i> 4. Dokumentasi Foto
          </div>
          <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:12px 16px; margin-bottom:12px;">
            <div style="font-size:12px; font-weight:700; color:#334155; margin-bottom:6px;">Foto Saat Ini:</div>
            <div id="editFotoCurrentBox" style="display:flex; align-items:center; gap:12px;">
              <img id="editFotoCurrentThumb" src="" alt="Foto saat ini" style="width:54px; height:54px; border-radius:8px; object-fit:cover; border:1px solid #cbd5e1; display:none;">
              <span id="editFotoCurrentName" style="font-size:12px; color:#64748b; word-break:break-all;">Tidak ada foto terlampir</span>
            </div>
            <div style="margin-top:10px;">
              <label class="form-label" style="font-size:11.5px; color:#475569;">Ganti Foto (Opsional):</label>
              <input type="file" id="editFotoInput" name="foto" accept="image/*" class="form-control" style="font-size:12px; padding:6px 10px;">
            </div>
          </div>

          <!-- Section 5: Keterangan & Laporan -->
          <div class="form-section-title">
            <i class="fa-solid fa-clipboard-list"></i> 5. Catatan Keterangan &amp; Laporan Hasil
          </div>
          <div class="form-group">
            <label class="form-label">Keterangan Aktivitas <span class="req">*</span></label>
            <textarea id="editKeterangan" name="keterangan" rows="3" class="form-control" required placeholder="Tuliskan catatan atau keterangan kegiatan sales..."></textarea>
          </div>

          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Laporan Hasil / Catatan Tambahan</label>
            <textarea id="editLaporanHasil" name="laporan_hasil" rows="2" class="form-control" placeholder="Catatan hasil tindak lanjut, komitmen customer, dll..."></textarea>
          </div>

        </div>

        <div class="input-modal-footer">
          <button type="button" class="btn-modal-cancel" onclick="closeEditAktivitasModal()">Batal</button>
          <button type="submit" id="btnSaveEditAktivitas" class="btn-modal-save" style="background:#0f172a; color:#ffffff; color:#ffffff; font-weight:800;">
            <i class="fa-solid fa-floppy-disk"></i>
            <span>Simpan Perubahan</span>
          </button>
        </div>
      </form>
    </div>
  </div>

  <!-- Modal Input Aktivitas oleh Kacab -->
  <div id="inputAktivitasModal" class="input-modal-overlay">
    <div class="input-modal-card">
      <div class="input-modal-header">
        <div class="input-modal-header-left">
          <div class="input-modal-icon">
            <i class="fa-solid fa-clipboard-user"></i>
          </div>
          <div>
            <h3>Input Aktivitas Wiraniaga</h3>
            <span class="input-modal-sub">Catat kegiatan &amp; hasil aktivitas sales langsung oleh Kepala Cabang</span>
          </div>
        </div>
        <button type="button" class="input-modal-close" onclick="closeInputAktivitasModal()" aria-label="Tutup modal">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <form id="formInputAktivitas" onsubmit="submitInputAktivitas(event)" enctype="multipart/form-data">
        <div class="input-modal-body">
          
          <!-- Banner info otorisasi kacab -->
          <div class="kacab-action-banner">
            <i class="fa-solid fa-shield-halved" style="font-size:16px; margin-top:2px;"></i>
            <div>
              <strong>Mode Otorisasi Kepala Cabang:</strong> Anda dapat mencatat aktivitas dan hasil kegiatan atas nama wiraniaga terkait. Data akan otomatis masuk ke timeline, laporan KPI cabang, dan galeri pameran.
            </div>
          </div>

          <!-- Section 1: Sales / Wiraniaga -->
          <div class="form-section-title">
            <i class="fa-solid fa-user-check"></i> 1. Pilih Wiraniaga &amp; Tim
          </div>
          <div class="form-group" style="margin-bottom: 8px;">
            <label class="form-label">Wiraniaga / Sales Pelaksana <span class="req">*</span></label>
            
            <!-- Searchable Combobox Sales -->
            <div class="sales-combobox-wrapper" id="salesComboboxWrapper">
              <div class="sales-input-field-wrapper">
                <i class="fa-solid fa-magnifying-glass sales-search-icon"></i>
                <input type="text" 
                       id="modalSalesSearchInput" 
                       class="form-control sales-search-input" 
                       placeholder="Ketik nama sales atau nama SPV..." 
                       autocomplete="off"
                       onfocus="openSalesDropdown()" 
                       oninput="filterSalesDropdown()"
                       onkeydown="handleSalesKeyDown(event)">
                <button type="button" 
                        id="btnClearSalesSearch" 
                        class="btn-clear-sales" 
                        onclick="clearSalesSearch()" 
                        style="display:none;" 
                        title="Hapus / Reset pencarian">
                  <i class="fa-solid fa-xmark"></i>
                </button>
              </div>

              <!-- Floating Dropdown Hasil Pencarian -->
              <div id="salesDropdownMenu" class="sales-dropdown-menu" style="display:none;">
                <div class="sales-dropdown-header">
                  <span id="salesDropdownCount">Pilih wiraniaga cabang</span>
                  <span class="sales-dropdown-hint"><kbd>↑</kbd><kbd>↓</kbd> Pilih &bull; <kbd>Enter</kbd></span>
                </div>
                <div id="salesDropdownList" class="sales-dropdown-list">
                  <!-- Generated items via JS -->
                </div>
              </div>
            </div>

            <!-- Hidden inputs untuk data POST -->
            <input type="hidden" id="modalInputSales" name="sales_account_id" required>
            <input type="hidden" id="modalInputNamaSales" name="nama_sales">

            <!-- Card Info Sales Terpilih -->
            <div id="salesSelectedInfoCard" class="sales-info-chip" style="display:none;">
              <div class="sales-avatar-badge" id="salesCardAvatar">S</div>
              <div class="sales-meta-chip" style="flex:1;">
                <div class="sales-name-chip" id="salesCardNama">Nama Sales</div>
                <div class="sales-spv-chip">
                  <span>SPV: <strong id="salesCardSpv" style="color:#0f172a;">-</strong></span> &bull; 
                  <span id="salesCardTingkatan" class="badge-tingkatan">Executive</span>
                </div>
              </div>
              <button type="button" class="btn-change-sales" onclick="focusAndChangeSales()" title="Ganti Sales">
                <i class="fa-solid fa-arrows-rotate"></i> Ganti
              </button>
            </div>
          </div>

          <!-- Section 2: Waktu Pelaksanaan -->
          <div class="form-section-title">
            <i class="fa-solid fa-calendar-day"></i> 2. Tanggal &amp; Sesi Waktu Pelaksanaan
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <label class="form-label" style="margin-bottom:0;">Tanggal Kegiatan <span class="req">*</span></label>
                <div class="quick-date-btns">
                  <button type="button" class="btn-quick-date" onclick="setInputDatePreset('today')">Hari Ini</button>
                  <button type="button" class="btn-quick-date" onclick="setInputDatePreset('yesterday')">Kemarin</button>
                </div>
              </div>
              <div class="custom-input-wrapper">
                <i class="fa-solid fa-calendar-days input-icon"></i>
                <input type="date" id="modalInputTanggal" name="tanggal" class="form-control with-icon" required>
              </div>
            </div>

            <div class="form-group">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <label class="form-label" style="margin-bottom:0;">
                  Jam Pelaksanaan <span class="badge-24jam">24 Jam WIB</span>
                </label>
                <button type="button" class="btn-quick-now" onclick="setCurrentTimeIndo()">Jam Sekarang</button>
              </div>
              <div class="time-picker-indo">
                <div class="time-select-wrapper">
                  <i class="fa-regular fa-clock time-icon"></i>
                  <select id="modalSelectJam" class="form-control-time" onchange="onTimeIndoChange()">
                    <option value="06">06:00 (Pagi)</option>
                    <option value="07">07:00 (Pagi)</option>
                    <option value="08">08:00 (Pagi)</option>
                    <option value="09" selected>09:00 (Pagi)</option>
                    <option value="10">10:00 (Pagi)</option>
                    <option value="11">11:00 (Menjelang Siang)</option>
                    <option value="12">12:00 (12 Siang)</option>
                    <option value="13">13:00 (1 Siang)</option>
                    <option value="14">14:00 (2 Siang)</option>
                    <option value="15">15:00 (3 Sore)</option>
                    <option value="16">16:00 (4 Sore)</option>
                    <option value="17">17:00 (5 Sore)</option>
                    <option value="18">18:00 (6 Petang / Maghrib)</option>
                    <option value="19">19:00 (7 Malam)</option>
                    <option value="20">20:00 (8 Malam)</option>
                    <option value="21">21:00 (9 Malam)</option>
                    <option value="22">22:00 (10 Malam)</option>
                    <option value="23">23:00 (11 Malam)</option>
                    <option value="00">00:00 (Tengah Malam)</option>
                    <option value="01">01:00 (Dini Hari)</option>
                    <option value="02">02:00 (Dini Hari)</option>
                    <option value="03">03:00 (Dini Hari)</option>
                    <option value="04">04:00 (Subuh)</option>
                    <option value="05">05:00 (Subuh)</option>
                  </select>
                </div>
                <span class="time-separator">:</span>
                <div class="time-select-wrapper">
                  <select id="modalSelectMenit" class="form-control-time" onchange="onTimeIndoChange()">
                    <option value="00" selected>00</option>
                    <option value="05">05</option>
                    <option value="10">10</option>
                    <option value="15">15</option>
                    <option value="20">20</option>
                    <option value="25">25</option>
                    <option value="30">30</option>
                    <option value="35">35</option>
                    <option value="40">40</option>
                    <option value="45">45</option>
                    <option value="50">50</option>
                    <option value="55">55</option>
                  </select>
                </div>
                <span class="wib-label">WIB</span>
              </div>
              <input type="hidden" id="modalInputJam" name="jam" value="09:00">
              <div id="timePreviewIndo" class="time-preview-text">
                <i class="fa-solid fa-circle-info"></i> Pukul <strong id="timePreviewIndoVal">09:00 WIB (Pagi)</strong>
              </div>
            </div>
          </div>

          <!-- Sesi Waktu -->
          <div class="form-group" style="margin-bottom: 6px;">
            <label class="form-label">Sesi Waktu <span class="req">*</span></label>
            <div class="sesi-radio-grid">
              <label class="sesi-radio-card" id="cardSesiPagi">
                <input type="radio" name="sesi_waktu" value="Pagi" onchange="onSesiRadioChange('Pagi')" checked>
                <div class="sesi-content">
                  <div class="sesi-icon morning"><i class="fa-solid fa-cloud-sun"></i></div>
                  <div class="sesi-text">
                    <span class="sesi-title">Sesi Pagi</span>
                    <span class="sesi-time">08:00 - 12:00</span>
                  </div>
                </div>
              </label>

              <label class="sesi-radio-card" id="cardSesiSiang">
                <input type="radio" name="sesi_waktu" value="Siang" onchange="onSesiRadioChange('Siang')">
                <div class="sesi-content">
                  <div class="sesi-icon noon"><i class="fa-solid fa-sun"></i></div>
                  <div class="sesi-text">
                    <span class="sesi-title">Sesi Siang</span>
                    <span class="sesi-time">12:00 - 15:30</span>
                  </div>
                </div>
              </label>

              <label class="sesi-radio-card" id="cardSesiSore">
                <input type="radio" name="sesi_waktu" value="Sore" onchange="onSesiRadioChange('Sore')">
                <div class="sesi-content">
                  <div class="sesi-icon evening"><i class="fa-solid fa-moon"></i></div>
                  <div class="sesi-text">
                    <span class="sesi-title">Sesi Sore</span>
                    <span class="sesi-time">15:30 - Selesai</span>
                  </div>
                </div>
              </label>
            </div>
          </div>

          <!-- Section 3: Detail Kegiatan -->
          <div class="form-section-title">
            <i class="fa-solid fa-list-check"></i> 3. Detail Aktivitas &amp; Lokasi
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label">Tipe Aktivitas <span class="req">*</span></label>
              <div class="custom-select-wrapper">
                <i class="fa-solid fa-tag select-icon"></i>
                <select id="modalInputTipe" name="tipe_aktivitas" class="form-control with-icon" required onchange="onTipeAktivitasChange()">
                  <option value="Pameran (Exhibition / Booth)">🎪 Pameran (Exhibition / Booth Mall)</option>
                  <option value="Canvassing Lapangan / Door to Door">🚶 Canvassing Lapangan / Door to Door</option>
                  <option value="Follow Up Database CRM (Telepon/WA)">📞 Follow Up Database CRM (Telepon/WA)</option>
                  <option value="Customer Gathering & Event Cabang">🎉 Customer Gathering &amp; Event Cabang</option>
                  <option value="Test Drive Bersama Customer">🚗 Test Drive Bersama Customer</option>
                  <option value="Digital Marketing / Live TikTok / Medsos">📱 Digital Marketing / Live TikTok / Medsos</option>
                  <option value="Delivery Ceremony / Handover Unit">🔑 Delivery Ceremony / Handover Unit</option>
                  <option value="Pertemuan Prospek / Kantor Customer">🏢 Pertemuan Prospek / Kantor Customer</option>
                  <option value="Aktivitas Lainnya">📝 Aktivitas Lainnya</option>
                </select>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Status Aktivitas <span class="req">*</span></label>
              <div class="custom-select-wrapper">
                <i class="fa-solid fa-circle-check select-icon"></i>
                <select id="modalInputStatus" name="status" class="form-control with-icon" required>
                  <option value="Selesai" selected>✅ Selesai (Hasil Kegiatan Tuntas)</option>
                  <option value="Sedang Dilakukan">⏳ Sedang Dilakukan</option>
                  <option value="Rencana">📋 Rencana (Jadwal Kegiatan)</option>
                </select>
              </div>
            </div>
          </div>

          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label">Lokasi Kegiatan</label>
              <div class="custom-input-wrapper">
                <i class="fa-solid fa-location-dot input-icon"></i>
                <input type="text" id="modalInputLokasi" name="lokasi" class="form-control with-icon" placeholder="Contoh: Festival Citylink Bandung / Borma / Showroom">
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Durasi Kegiatan</label>
              <div class="custom-select-wrapper">
                <i class="fa-solid fa-hourglass-half select-icon"></i>
                <select id="modalInputDurasi" name="durasi" class="form-control with-icon">
                  <option value="30 Menit">30 Menit</option>
                  <option value="1 Jam" selected>1 Jam</option>
                  <option value="2 Jam">2 Jam</option>
                  <option value="3 Jam">3 Jam</option>
                  <option value="Full Day (4+ Jam)">Full Day (4+ Jam)</option>
                </select>
              </div>
            </div>
          </div>

          <!-- Section 4: Foto Bukti Aktivitas -->
          <div class="form-section-title">
            <i class="fa-solid fa-camera"></i> 4. Dokumentasi Foto Kegiatan
          </div>
          
          <div class="upload-dropzone" id="uploadDropZone" onclick="document.getElementById('modalInputFoto').click()">
            <input type="file" id="modalInputFoto" name="foto[]" accept="image/*" multiple style="display:none;" onchange="handleFotoUploadChange(this)">
            <div class="dropzone-inner">
              <div class="dropzone-icon">
                <i class="fa-solid fa-cloud-arrow-up"></i>
              </div>
              <div class="dropzone-text">
                <strong style="color:#0f172a; font-size:13.5px;">Klik atau Ambil Foto Dokumentasi Aktivitas</strong>
                <p style="margin:4px 0 0 0; color:#64748b; font-size:11.5px;">Mendukung multi-foto (JPG, PNG, WEBP). Foto pameran/event otomatis terekap ke Galeri Cabang.</p>
              </div>
              <button type="button" class="btn-browse-file">
                <i class="fa-solid fa-folder-open"></i> Pilih File Foto
              </button>
            </div>
          </div>

          <!-- Preview List Foto -->
          <div id="fotoPreviewContainer" style="display:none; margin-top:8px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
              <span style="font-size:12px; font-weight:700; color:#1e293b;" id="fotoCountLabel">0 Foto Terpilih</span>
              <button type="button" class="btn-clear-photos" onclick="clearSelectedPhotos()">
                <i class="fa-solid fa-trash-can"></i> Hapus Semua Foto
              </button>
            </div>
            <div id="fotoPreviewGrid" class="foto-preview-grid"></div>
          </div>

          <!-- Section 5: Keterangan Aktivitas -->
          <div class="form-section-title" style="margin-top:10px;">
            <i class="fa-solid fa-clipboard-list"></i> 5. Catatan Keterangan Aktivitas
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Keterangan Aktivitas <span class="req">*</span></label>
            <textarea id="modalInputKeterangan" name="keterangan" rows="3" class="form-control" required placeholder="Tuliskan catatan atau keterangan lengkap kegiatan aktivitas sales..."></textarea>
          </div>

        </div>

        <div class="input-modal-footer">
          <button type="button" class="btn-modal-cancel" onclick="closeInputAktivitasModal()">Batal</button>
          <button type="submit" id="btnSubmitInputAktivitas" class="btn-modal-save">
            <i class="fa-solid fa-check"></i>
            <span>Simpan Aktivitas Sales</span>
          </button>
        </div>
      </form>
    </div>
  </div>

  <!-- Modal Sales Belum Lapor Hari Ini -->
  <div id="belumLaporModal" style="display:none; align-items:center; justify-content:center; position:fixed; inset:0; background:rgba(0,0,0,0.65); z-index:99999; backdrop-filter:blur(3px);">
    <div style="background:#ffffff; border-radius:18px; max-width:620px; width:92%; max-height:85vh; display:flex; flex-direction:column; overflow:hidden; box-shadow:0 20px 45px rgba(0,0,0,0.3); border:1px solid #cbd5e1;">
      <div style="padding:16px 20px; background:#0f172a; color:#ffffff; display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid rgba(216,164,55,0.3);">
        <div>
          <h3 style="margin:0; font-size:16px; font-weight:800; display:flex; align-items:center; gap:8px;">
            <i class="fa-solid fa-user-clock" style="color:#ef4444;"></i>
            Sales Belum Input Aktivitas Hari Ini
          </h3>
          <span style="font-size:11.5px; color:#cbd5e1;" id="belumLaporSubtitle">Wiraniaga yang belum mencatat kegiatan pada sistem</span>
        </div>
        <button type="button" onclick="closeBelumLaporModal()" style="background:rgba(255,255,255,0.15); border:none; color:#ffffff; font-size:16px; cursor:pointer; width:32px; height:32px; border-radius:50%; display:flex; align-items:center; justify-content:center;">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>
      <div style="padding:12px 20px; background:#fef2f2; border-bottom:1px solid #fee2e2; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <span style="font-size:12px; font-weight:800; color:#991b1b;" id="belumLaporCountBadge">0 Sales Belum Lapor</span>
        <button type="button" onclick="broadcastTeguranSPV()" style="background:#25D366; color:#fff; border:none; font-size:11.5px; font-weight:800; border-radius:8px; padding:6px 12px; display:inline-flex; align-items:center; gap:6px; cursor:pointer; box-shadow: 0 2px 6px rgba(37,211,102,0.3);">
          <i class="fa-brands fa-whatsapp"></i> Broadcast Teguran ke SPV
        </button>
      </div>
      <div id="belumLaporList" style="padding:16px 20px; overflow-y:auto; flex:1; display:flex; flex-direction:column; gap:8px;">
        <!-- Filled dynamically -->
      </div>
    </div>
  </div>

  <!-- Modal Bulk Upload Foto Aktivitas Kacab -->
  @include('pages_kacab.modal_upload_banyak_foto')

  <script src="../custom_alert.js"></script>
  <script src="../js/kacab_global.js"></script>
  <script src="../js/kacab_aktivitas.js?v=20261016_v7"></script>
  <script src="../js/kacab_bulk_upload.js?v={{ time() }}"></script>
  <script src="../js/pwa-app.js?v=20261016_v7"></script>
</body>

</html>
