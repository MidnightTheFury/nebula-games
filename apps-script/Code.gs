// =====================================================================
//  NEBULA - Google Apps Script edition (lite)
//  This only serves the page. The games come from GitHub
//  (MidnightTheFury/nebula-games), not from Google Drive.
//  Files in this project: Code.gs (this file) and Index.html.
// =====================================================================

const ICONS = 'https://raw.githubusercontent.com/MidnightTheFury/nebula-games/main/icons/';

function doGet() {
  const out = HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('​')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  try { out.setFaviconUrl(ICONS + tabIcon_() + '.png'); } catch (e) {}
  return out;
}

// Tab icon by date: Christmas Dec 1-26, Halloween Oct 15-31, otherwise the normal one.
function tabIcon_() {
  const d = new Date(), m = d.getMonth(), day = d.getDate();
  if (m === 11 && day <= 26) return 'christmas';
  if (m === 9 && day >= 15) return 'halloween';
  return 'base';
}
