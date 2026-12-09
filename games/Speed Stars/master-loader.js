"use strict";
// Simplified for running from Google Drive through the site's folder launcher:
// the original worked out its own folder from its web address, which does not work there.
if (!window.config) throw Error("window.config not found");
var sdkScript = document.createElement("script");
sdkScript.src = "./poki-sdk.js";
sdkScript.onload = function () {
  var i = document.createElement("script");
  i.src = "./unity-2020.js";
  document.body.appendChild(i);
};
document.body.appendChild(sdkScript);
