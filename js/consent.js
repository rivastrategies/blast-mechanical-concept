/*
 * Consent gate for Blast Mechanical.
 * Non-essential tags stay unloaded until the visitor chooses Accept.
 * Global Privacy Control is treated as a decline unless the visitor
 * later chooses Accept in the banner or Cookie Settings.
 */
(function () {
  var GA_MEASUREMENT_ID = "G-3FYJ43LB42";
  var GOOGLE_ADS_ID = "AW-18440794915";
  var GOOGLE_ADS_PHONE_CONVERSION = "AW-18440794915/yBEUCMqi2q8dEKPmoNlE";
  var METRICOOL_HASH = "25adffbbeb47b7ae7daa91c0a18938e4";
  var META_PIXEL_ID = "2292473968310358";
  var COOKIE_NAME = "bm_cookie_consent";
  var MAX_AGE_SECONDS = 180 * 24 * 60 * 60;
  var PUBLISHED_PHONE = "281-506-4822";

  var choice = readChoice();
  var gpc = navigator.globalPrivacyControl === true;
  var lastTrigger = null;
  var banner = null;

  function isProductionHost() {
    return location.hostname === "blast-mech.com" || location.hostname === "www.blast-mech.com";
  }

  function readChoice() {
    var match = document.cookie.match(/(?:^|; )bm_cookie_consent=([^;]*)/);
    if (!match) return "";
    try {
      var value = decodeURIComponent(match[1]);
      return value === "accept" || value === "decline" ? value : "";
    } catch (error) {
      return "";
    }
  }

  function writeChoice(value) {
    var secure = location.protocol === "https:" ? "; Secure" : "";
    document.cookie = COOKIE_NAME + "=" + value + "; Max-Age=" + MAX_AGE_SECONDS + "; Path=/; SameSite=Lax" + secure;
    choice = value;
  }

  function clearNonEssentialCookies() {
    var names = document.cookie.split(";");
    var host = location.hostname;
    var domains = ["", host];
    if (host.indexOf(".") !== -1) {
      domains.push("." + host);
      domains.push("." + host.replace(/^www\./, ""));
    }
    names.forEach(function (cookie) {
      var name = cookie.split("=")[0].trim();
      if (!name || name === COOKIE_NAME) return;
      var analyticsCookie = /^(?:_ga|_gid|_gat|_gcl|_gac|FPID|FPLC|_dc_gtm|_fbp|_fbc)/.test(name) || /metricool/i.test(name);
      if (!analyticsCookie) return;
      domains.forEach(function (domain) {
        var base = name + "=; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Path=/";
        document.cookie = domain ? base + "; Domain=" + domain : base;
      });
    });
  }

  function onPhoneConversion(formattedNumber, mobileNumber) {
    var digits = String(mobileNumber || "").replace(/\D/g, "");
    if (!formattedNumber || !/^1?\d{10}$/.test(digits)) return;
    var dialNumber = "+" + (digits.length === 10 ? "1" + digits : digits);
    document.querySelectorAll('a[href^="tel:"]').forEach(function (link) {
      var current = (link.getAttribute("href") || "").replace(/\D/g, "");
      if (current !== "12815064822" && current !== "2815064822") return;
      link.setAttribute("href", "tel:" + dialNumber);
      if (link.hasAttribute("aria-label")) {
        link.setAttribute("aria-label", link.getAttribute("aria-label").replace(/281[\s.-]*506[\s.-]*4822/g, formattedNumber));
      }
    });
    if (!document.body) return;
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    var textNode;
    while ((textNode = walker.nextNode())) {
      if (textNode.parentElement && textNode.parentElement.closest("script, style, noscript, textarea")) continue;
      textNode.nodeValue = textNode.nodeValue.replace(/(?:\(281\)|281)[\s.-]*506[\s.-]*4822/g, formattedNumber);
    }
  }

  function loadMetricool() {
    if (window.__bmMetricoolLoaded) return;
    window.__bmMetricoolLoaded = true;
    var script = document.createElement("script");
    script.src = "https://tracker.metricool.com/resources/be.js";
    script.async = true;
    script.onload = function () {
      if (window.beTracker && typeof window.beTracker.t === "function") {
        window.beTracker.t({ hash: METRICOOL_HASH });
      }
    };
    document.head.appendChild(script);
  }

  function loadMetaPixel() {
    if (choice !== "accept") return;
    if (window.__bmMetaPixelLoaded) return;
    window.__bmMetaPixelLoaded = true;
    if (!window.fbq) {
      var fbq = function () {
        fbq.callMethod ? fbq.callMethod.apply(fbq, arguments) : fbq.queue.push(arguments);
      };
      window.fbq = fbq;
      if (!window._fbq) window._fbq = fbq;
      fbq.push = fbq;
      fbq.loaded = true;
      fbq.version = "2.0";
      fbq.queue = [];
      var script = document.createElement("script");
      script.async = true;
      script.src = "https://connect.facebook.net/en_US/fbevents.js";
      document.head.appendChild(script);
    }
    window.fbq("init", META_PIXEL_ID);
    window.fbq("track", "PageView");
  }

  function loadTrackers() {
    if (window.__bmTrackersLoaded) return;
    if (choice !== "accept") return;
    window.__bmTrackersLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", GA_MEASUREMENT_ID);
    if (isProductionHost()) {
      window.gtag("config", GOOGLE_ADS_ID);
      window.gtag("config", GOOGLE_ADS_PHONE_CONVERSION, {
        phone_conversion_number: PUBLISHED_PHONE,
        phone_conversion_callback: onPhoneConversion
      });
      loadMetricool();
    }
    var script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA_MEASUREMENT_ID);
    document.head.appendChild(script);
    loadMetaPixel();
    document.dispatchEvent(new CustomEvent("bm:consent-granted"));
  }

  function trackingAllowed() {
    return choice === "accept";
  }

  function setBannerMessage() {
    var message = document.getElementById("bm-consent-message");
    if (!message) return;
    if (gpc && choice !== "accept") {
      message.textContent = "Your browser's Global Privacy Control signal is set, so analytics and advertising stay off unless you choose Accept. ";
      return;
    }
    message.textContent = "Analytics and advertising cookies stay off unless you choose Accept. Decline keeps them off. ";
  }

  function hideBanner(returnFocus) {
    if (!banner) return;
    banner.hidden = true;
    document.body.classList.remove("bm-consent-open");
    if (!returnFocus) return;
    var target = (lastTrigger && document.contains(lastTrigger)) ? lastTrigger : document.querySelector("[data-cookie-settings]");
    lastTrigger = null;
    if (target) target.focus();
  }

  function showBanner(trigger) {
    if (!banner) return;
    lastTrigger = trigger || null;
    setBannerMessage();
    banner.hidden = false;
    document.body.classList.add("bm-consent-open");
    if (trigger) banner.focus();
  }

  function applyChoice(nextChoice, trigger) {
    var previous = choice;
    if (trigger) lastTrigger = trigger;
    writeChoice(nextChoice);
    if (nextChoice === "accept") {
      hideBanner(true);
      loadTrackers();
      return;
    }
    clearNonEssentialCookies();
    if (previous === "accept" || window.__bmTrackersLoaded) {
      window.location.reload();
      return;
    }
    hideBanner(true);
  }

  function mountBanner() {
    if (document.getElementById("bm-consent")) {
      banner = document.getElementById("bm-consent");
      return;
    }
    banner = document.createElement("div");
    banner.id = "bm-consent";
    banner.className = "bm-consent";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-modal", "false");
    banner.setAttribute("aria-labelledby", "bm-consent-title");
    banner.setAttribute("aria-describedby", "bm-consent-desc");
    banner.tabIndex = -1;
    banner.hidden = true;
    banner.innerHTML =
      '<div class="bm-consent-inner">' +
        '<p id="bm-consent-title" class="bm-consent-title">Cookie Settings</p>' +
        '<p id="bm-consent-desc" class="bm-consent-desc"><span id="bm-consent-message"></span><a href="/privacy/">Privacy Policy</a></p>' +
        '<div class="bm-consent-actions">' +
          '<button type="button" class="bm-consent-choice" id="bm-consent-decline">Decline</button>' +
          '<button type="button" class="bm-consent-choice" id="bm-consent-accept">Accept</button>' +
        "</div>" +
      "</div>";
    var skip = document.querySelector(".skip-link");
    if (skip && skip.parentNode) skip.insertAdjacentElement("afterend", banner);
    else document.body.insertBefore(banner, document.body.firstChild);

    document.getElementById("bm-consent-decline").addEventListener("click", function () {
      applyChoice("decline", lastTrigger);
    });
    document.getElementById("bm-consent-accept").addEventListener("click", function () {
      applyChoice("accept", lastTrigger);
    });
    setBannerMessage();
  }

  function bindCookieSettings() {
    document.addEventListener("click", function (event) {
      var trigger = event.target.closest ? event.target.closest("[data-cookie-settings]") : null;
      if (!trigger) return;
      event.preventDefault();
      showBanner(trigger);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape" || !banner || banner.hidden) return;
      if (!choice) return;
      event.preventDefault();
      hideBanner(true);
    });
  }

  window.BlastConsent = {
    choice: function () { return choice; },
    gpc: function () { return gpc; },
    open: function () { showBanner(document.activeElement); },
    trackingAllowed: trackingAllowed
  };

  if (trackingAllowed()) loadTrackers();

  function start() {
    mountBanner();
    bindCookieSettings();
    if (!choice) showBanner(null);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
