/**
 * Self-contained CSS for the printable / PDF lifestyle report document.
 * Uses plain hex colours and block/table layouts so html2canvas-pro and
 * print rendering stay reliable across browsers.
 */
export const REPORT_DOCUMENT_CSS = `
.sr-doc, .sr-doc * { box-sizing: border-box; }
.sr-doc {
  width: 100%;
  background: #FFFFFF;
  color: #202522;
  font-family: var(--font-manrope, "Manrope"), "Segoe UI", "Noto Sans Devanagari", "Nirmala UI", Arial, sans-serif;
  font-size: 13px;
  line-height: 1.55;
  -webkit-font-smoothing: antialiased;
}
.sr-doc h1, .sr-doc h2, .sr-doc h3, .sr-doc h4 {
  margin: 0;
  font-family: var(--font-serif, "Lora"), "Lora", Georgia, "Noto Serif Devanagari", serif;
  font-weight: 600;
  color: #17413D;
}
.sr-doc p { margin: 0; }
.sr-doc ul { margin: 6px 0 0 0; padding-left: 18px; }
.sr-doc li { margin: 3px 0; }
.sr-block { width: 100%; margin: 0 0 14px 0; }
.sr-header {
  background: #17413D;
  color: #FFFFFF;
  padding: 26px 28px;
  border-radius: 10px;
}
.sr-header-top { font-size: 11px; letter-spacing: 1.8px; text-transform: uppercase; color: #C8BDA7; font-weight: 700; }
.sr-header h1 { color: #FFFFFF; font-size: 30px; line-height: 1.15; margin-top: 8px; }
.sr-header-sub { color: #DCE8E4; font-size: 14px; margin-top: 5px; }
.sr-header-meta { margin-top: 16px; padding-top: 13px; border-top: 1px solid rgba(255,255,255,0.22); font-size: 11.5px; color: #E7EDE8; }
.sr-header-meta span { display: inline-block; margin-right: 18px; }
.sr-section {
  border: 1px solid #DDE3DC;
  border-radius: 10px;
  padding: 18px 20px;
  background: #FFFFFF;
}
.sr-section-head {
  padding: 16px 20px 14px 20px;
  background: #F1F5F1;
  border-left: 4px solid #17413D;
  border-radius: 8px;
}
.sr-kicker { font-size: 10.5px; font-weight: 700; letter-spacing: 1.4px; text-transform: uppercase; color: #65736D; margin-bottom: 3px; }
.sr-section-head h2 { font-size: 21px; line-height: 1.25; }
.sr-section-head p { margin-top: 5px; color: #65736D; font-size: 12px; }
.sr-section h2 { font-size: 21px; margin-bottom: 10px; }
.sr-table { width: 100%; border-collapse: collapse; }
.sr-table td, .sr-table th { padding: 7px 9px; border-bottom: 1px solid #E8ECE7; text-align: left; vertical-align: top; font-size: 12.5px; }
.sr-table tr:last-child td { border-bottom: none; }
.sr-label { font-size: 10.5px; font-weight: 700; letter-spacing: 0.7px; text-transform: uppercase; color: #65736D; }
.sr-value { color: #202522; font-weight: 600; word-break: break-word; }
.sr-info-grid td { width: 50%; border: 1px solid #E8ECE7; background: #FAFBF9; border-radius: 6px; }
.sr-score-wrap { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
.sr-score-wrap td { vertical-align: middle; padding: 0; }
.sr-score-number { font-family: "DM Serif Display", Georgia, serif; font-size: 46px; line-height: 1; color: #17413D; font-weight: 700; }
.sr-score-number small { font-family: "Manrope", Arial, sans-serif; font-size: 14px; color: #65736D; font-weight: 500; }
.sr-score-side { padding-left: 18px; }
.sr-score-percent { font-size: 13px; color: #65736D; }
.sr-cat-badge {
  display: inline-block; margin-top: 5px; padding: 4px 12px; border-radius: 999px;
  font-size: 11px; font-weight: 800; letter-spacing: 0.8px;
}
.sr-cat-green { background: #E3F2EA; color: #1D6A4A; border: 1px solid #B7DECA; }
.sr-cat-yellow { background: #FFF4DB; color: #8A5A12; border: 1px solid #F1D39B; }
.sr-cat-red { background: #FDECEA; color: #A1261D; border: 1px solid #F3C1BC; }
.sr-bar-track { width: 100%; height: 12px; background: #EDF0EC; border-radius: 999px; overflow: hidden; margin: 8px 0 12px 0; }
.sr-bar-fill { height: 12px; border-radius: 999px; }
.sr-bar-green { background: #2F7A5E; }
.sr-bar-yellow { background: #C58A28; }
.sr-bar-red { background: #B42318; }
.sr-scale { width: 100%; border-collapse: separate; border-spacing: 6px 0; margin: 0 -6px 12px -6px; }
.sr-scale td { width: 33.33%; text-align: center; padding: 6px 4px; border-radius: 6px; font-size: 11px; font-weight: 700; border: 1px solid #E1E6E0; color: #65736D; background: #FAFBF9; }
.sr-scale td.active-green { background: #E3F2EA; color: #1D6A4A; border-color: #9FD3BA; }
.sr-scale td.active-yellow { background: #FFF4DB; color: #8A5A12; border-color: #EBC77F; }
.sr-scale td.active-red { background: #FDECEA; color: #A1261D; border-color: #EDA8A1; }
.sr-counts { width: 100%; border-collapse: separate; border-spacing: 8px 0; margin: 0 -8px 12px -8px; }
.sr-counts td { width: 50%; background: #F7F5EF; border: 1px solid #E7E2D7; border-radius: 8px; padding: 9px 11px; }
.sr-counts strong { display: block; font-size: 19px; color: #17413D; line-height: 1.2; margin-top: 2px; }
.sr-explanation { background: #F7F9F7; border-left: 3px solid #91A298; border-radius: 6px; padding: 10px 12px; font-size: 12.5px; }
.sr-card {
  border: 1px solid #DDE3DC;
  border-left: 4px solid #2F7A5E;
  border-radius: 9px;
  padding: 14px 16px;
  background: #FFFFFF;
}
.sr-card-improve-high { border-left-color: #B42318; }
.sr-card-improve-moderate { border-left-color: #C58A28; }
.sr-card-top { width: 100%; border-collapse: collapse; margin-bottom: 7px; }
.sr-card-top td { vertical-align: top; padding: 0; }
.sr-card-title { font-family: "DM Serif Display", "Lora", Georgia, serif; font-size: 17px; color: #17413D; font-weight: 600; line-height: 1.3; }
.sr-num { display: inline-block; min-width: 26px; font-family: "Manrope", Arial, sans-serif; font-size: 11px; color: #65736D; font-weight: 700; }
.sr-badges { text-align: right; white-space: nowrap; padding-left: 10px; }
.sr-badge { display: inline-block; padding: 3px 8px; border-radius: 999px; font-size: 10.5px; font-weight: 700; margin-left: 4px; border: 1px solid transparent; }
.sr-badge-answer { background: #F1F5F1; color: #17413D; border-color: #DDE3DC; }
.sr-badge-green { background: #E3F2EA; color: #1D6A4A; border-color: #B7DECA; }
.sr-badge-yellow { background: #FFF4DB; color: #8A5A12; border-color: #F1D39B; }
.sr-badge-red { background: #FDECEA; color: #A1261D; border-color: #F3C1BC; }
.sr-question { font-size: 11.5px; color: #65736D; margin-bottom: 8px; }
.sr-question strong { color: #3E4A45; }
.sr-assessment { font-weight: 600; color: #202522; margin-bottom: 9px; }
.sr-advice-box { background: #F7F9F7; border-radius: 7px; padding: 9px 11px; margin-bottom: 9px; }
.sr-advice-box p { margin-top: 3px; font-size: 12.5px; }
.sr-subgrid { width: 100%; border-collapse: separate; border-spacing: 10px 0; margin: 0 -10px; }
.sr-subgrid > tbody > tr > td { width: 50%; vertical-align: top; background: #FAFBF9; border: 1px solid #E8ECE7; border-radius: 7px; padding: 9px 11px; }
.sr-subgrid ul { margin-top: 4px; }
.sr-alt-title { font-size: 10.5px; font-weight: 700; letter-spacing: 0.7px; text-transform: uppercase; color: #65736D; }
.sr-benefit { margin-top: 9px; padding: 8px 10px; background: #F1F5F1; border-radius: 6px; font-size: 12px; }
.sr-benefit strong { color: #17413D; }
.sr-priority {
  border: 1px solid #DDE3DC; border-radius: 8px; padding: 11px 13px; margin-bottom: 8px; background: #FFFFFF;
}
.sr-priority-high { border-left: 4px solid #B42318; }
.sr-priority-moderate { border-left: 4px solid #C58A28; }
.sr-priority-head { font-weight: 700; color: #17413D; font-size: 13.5px; }
.sr-priority-rank { display: inline-block; width: 22px; height: 22px; line-height: 22px; text-align: center; border-radius: 999px; background: #17413D; color: #FFFFFF; font-size: 11px; margin-right: 7px; }
.sr-priority p { margin-top: 4px; font-size: 12px; }
.sr-priority .sr-action { color: #17413D; font-weight: 600; }
.sr-prose p { margin: 0 0 6px 0; }
.sr-prose p:last-child { margin-bottom: 0; }
.sr-routine td:first-child { white-space: nowrap; width: 118px; font-weight: 700; color: #17413D; }
.sr-routine td:nth-child(2) { width: 150px; font-weight: 600; }
.sr-week-head { background: #17413D; color: #FFFFFF; border-radius: 8px 8px 0 0; padding: 10px 14px; }
.sr-week-head h3 { color: #FFFFFF; font-size: 16px; }
.sr-week-body { border: 1px solid #DDE3DC; border-top: none; border-radius: 0 0 8px 8px; padding: 11px 14px; background: #FFFFFF; }
.sr-week-focus { font-size: 12px; color: #65736D; font-style: italic; margin-bottom: 6px; }
.sr-summary-table td { padding: 8px 10px; border: 1px solid #E8ECE7; }
.sr-summary-table td:first-child { width: 175px; background: #F7F9F7; font-weight: 700; color: #17413D; }
.sr-resources { margin-top: 2px; }
.sr-resource-link { color: #17413D; font-weight: 600; text-decoration: underline; word-break: break-word; }
.sr-disclaimer { background: #FDF8EC; border: 1px solid #EEDDB8; border-radius: 9px; padding: 13px 16px; font-size: 11.5px; color: #5D4A23; }
.sr-disclaimer h3 { font-size: 15px; color: #6B501E; margin-bottom: 4px; }
.sr-footer { text-align: center; font-size: 10.5px; color: #65736D; padding-top: 4px; }
.sr-empty { padding: 11px 13px; border: 1px dashed #C8D0C8; border-radius: 8px; color: #65736D; background: #FAFBF9; font-size: 12px; }
.sr-score-inline { margin-top: 10px; padding: 10px 12px; border-radius: 8px; background: #F7F9F7; border: 1px solid #E8ECE7; }
.sr-score-inline-value { font-family: "DM Serif Display", "Lora", Georgia, serif; font-size: 26px; line-height: 1; color: #17413D; font-weight: 700; margin-right: 10px; }
.sr-score-inline-value small { font-family: "Manrope", Arial, sans-serif; font-size: 12px; color: #65736D; font-weight: 500; }
.sr-score-inline-meta { font-size: 12px; color: #3E4A45; margin-right: 8px; }
.sr-summary-status { font-size: 12.5px; margin-bottom: 4px; color: #3E4A45; }
.sr-summary-box { margin-top: 10px; margin-bottom: 8px; }
.sr-summary-box p { margin-top: 0; font-size: 12.5px; }
.sr-focus-list { margin-top: 4px; }
.sr-category { margin-bottom: 12px; }
.sr-category-head { background: #F1F5F1; border-left: 4px solid #17413D; border-radius: 8px; padding: 9px 12px; margin-bottom: 8px; }
.sr-category-head h3 { font-size: 17px; line-height: 1.3; }
.sr-action-list { margin-top: 4px; }
.sr-positive-block { background: #F7F9F7; border: 1px solid #DDE3DC; border-radius: 9px; padding: 12px 14px; }
.sr-habit-list { list-style: none; margin: 0; padding: 0; }
.sr-habit-list li { position: relative; padding-left: 20px; margin: 4px 0; font-size: 12.5px; color: #202522; }
.sr-habit-list li:before { content: "✓"; position: absolute; left: 0; top: 0; color: #2F7A5E; font-weight: 700; }
.sr-next-steps { margin: 0; padding-left: 18px; }
.sr-next-steps li { margin: 6px 0; font-size: 12.5px; }
.sr-next-steps li strong { color: #17413D; }
.sr-next-steps li p { margin-top: 2px; }
.sr-followup { margin-top: 8px; font-size: 12.5px; }
.sr-followup .sr-label { margin-bottom: 3px; }
.sr-advice-list { margin: 8px 0 0 0; padding-left: 20px; }
.sr-advice-list li { margin: 7px 0; padding-left: 2px; }
.sr-advice-title { font-weight: 700; color: #17413D; font-size: 12.5px; }
.sr-advice-list p { margin-top: 2px; font-size: 12.5px; color: #202522; }
.sr-circle-group {
  border: 1px solid #DDE3DC;
  border-left-width: 6px;
  border-radius: 10px;
  padding: 14px 16px;
  background: #FFFFFF;
  margin: 0 0 12px 0;
}
.sr-group-red { border-left-color: #C62828; }
.sr-group-green { border-left-color: #2F7A5E; }
.sr-group-yellow { border-left-color: #D4A017; }
.sr-circle-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.sr-circle-title { display: flex; align-items: center; min-width: 0; }
.sr-dot {
  display: inline-block;
  width: 19px;
  height: 19px;
  border-radius: 50%;
  flex: 0 0 auto;
  margin-right: 8px;
  border: 2px solid #FFFFFF;
  vertical-align: middle;
}
.sr-inline-dot {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  vertical-align: middle;
  margin: 0 1px;
}
.sr-inline-dot-red { background: #C62828; }
.sr-inline-dot-green { background: #2F7A5E; }
.sr-inline-dot-yellow { background: #E0A800; }
.sr-dot-red { background: #C62828; box-shadow: 0 0 0 1px #C62828; }
.sr-dot-green { background: #2F7A5E; box-shadow: 0 0 0 1px #2F7A5E; }
.sr-dot-yellow { background: #E0A800; box-shadow: 0 0 0 1px #D4A017; }
.sr-circle-score { text-align: right; font-size: 12px; font-weight: 800; color: #17413D; white-space: nowrap; }
.sr-circle-advice-heading { font-size: 17px; margin: 0; line-height: 1.3; color: #17413D; }
.sr-circle-ack {
  margin-top: 10px;
  padding: 8px 10px;
  border-radius: 6px;
  background: #F7F9F7;
  border: 1px solid #E8ECE7;
  font-size: 12px;
  color: #3E4A45;
}
.sr-circle-ack-good {
  background: #EEF7F1;
  border-color: #CDE5D6;
  color: #1D6A4A;
  font-weight: 600;
}

.sr-info-list { margin: 4px 0 0 0; padding-left: 20px; }
.sr-info-list li { margin: 5px 0; font-size: 12.5px; line-height: 1.55; color: #202522; }
.sr-info-list strong { color: #17413D; }
.sr-group-title { font-size: 16px; line-height: 1.3; color: #17413D; margin: 0 0 4px 0; }
.sr-circle-advice { margin: 6px 0 0 0; font-size: 12.5px; font-weight: 600; color: #202522; }
.sr-circle-items { margin: 4px 0 0 0; padding-left: 20px; }
.sr-circle-items li { margin: 4px 0; font-size: 12.5px; color: #202522; }
.sr-section h2:last-child { margin-bottom: 0; }

@media print {
  @page { size: A4; margin: 13mm 12mm 15mm 12mm; }
  html, body { margin: 0 !important; padding: 0 !important; background: #FFFFFF !important; }
  body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .sr-doc { width: 100% !important; font-size: 10.5pt; }
  .sr-block, .sr-card, .sr-priority, .sr-week-head, .sr-week-body, .sr-section { break-inside: avoid; page-break-inside: avoid; }
  .sr-header { border-radius: 0; }
}
`;
