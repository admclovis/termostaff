/* Analytics do Termo STAFF: páginas virtuais e eventos sem conteúdo dos campos. */
(() => {
  "use strict";
  const id = "G-8EWR73ZP5C";
  const base = location.origin + "/termostaff/";
  const stages = {
    intro: [base, "Termo STAFF — Início"],
    terms: [base + "leitura", "Termo STAFF — Leitura"],
    signature: [base + "assinatura", "Termo STAFF — Assinatura"]
  };
  const names = new Set(["staff_pdf_generated","staff_pdf_download","staff_pdf_open","staff_model_open","staff_term_part2"]);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag("set", "allow_google_signals", false);
  window.gtag("set", "allow_ad_personalization_signals", false);
  window.gtag("js", new Date());
  window.gtag("config", id, {send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false, page_location: base, page_title: stages.intro[1], page_referrer: ""});
  const tag = document.createElement("script");
  tag.async = true;
  tag.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
  document.head.appendChild(tag);
  let active = "", previous = (() => { try { return new URL(document.referrer).origin + "/"; } catch { return ""; } })();
  window.staffAnalyticsView = stage => {
    if (!Object.hasOwn(stages, stage) || stage === active) return;
    const [url, title] = stages[stage], referrer = previous;
    active = stage; previous = url;
    window.gtag("set", {page_location: url, page_title: title, page_referrer: referrer});
    window.gtag("event", "page_view", {send_to: id, page_location: url, page_title: title, page_referrer: referrer});
  };
  window.staffAnalyticsEvent = name => {
    if (!names.has(name) || !Object.hasOwn(stages, active)) return;
    const [url, title] = stages[active];
    window.gtag("event", name, {send_to: id, page_location: url, page_title: title});
  };
  window.staffAnalyticsView("intro");
  document.addEventListener("click", event => {
    const a = event.target instanceof Element ? event.target.closest("a") : null;
    if (!a) return;
    if (a.id === "open-pdf") window.staffAnalyticsEvent("staff_pdf_open");
    else if (a.classList.contains("original-term")) window.staffAnalyticsEvent("staff_model_open");
  });
})();
