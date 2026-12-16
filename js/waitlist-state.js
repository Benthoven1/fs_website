// waitlist-state.js - every "Join the waitlist" on the site follows the
// visitor's place in it. Once they have started (an email given, the
// questionnaire under way) each reads "Continue the questionnaire"; once
// they have finished, "You're on the list". The visit's record is
// waitlist.js's, kept in sessionStorage under "mulvium-waitlist", so this
// holds across the site's pages for the visit. On the home page waitlist.js
// announces each change ("mulvium:waitlist") and the labels follow at once.
(function () {
  "use strict";

  var KEY = "mulvium-waitlist";
  var JOIN = "Join the waitlist";
  var LABEL = { started: "Continue the questionnaire", done: "You’re on the list" };
  // Buttons and pills with no arrow of their own take one while it continues
  var BARE = ".nav-cta, .lnav-join, .hint-join";

  function where() {
    try {
      var rec = JSON.parse(sessionStorage.getItem(KEY)) || {};
      if (rec.finished) return "done";
      if (rec.email || rec.pending) return "started";
    } catch (e) { /* private mode */ }
    return "new";
  }

  // The text node that says "Join the waitlist" in each, found once
  var spots = null;
  function find() {
    spots = [];
    document.querySelectorAll('a[href$="#waitlist"], .hint-join').forEach(function (el) {
      var walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (var n = walk.nextNode(); n; n = walk.nextNode()) {
        if (n.nodeValue.indexOf(JOIN) >= 0) {
          spots.push({ el: el, node: n, text: n.nodeValue, bare: el.matches(BARE) });
          break;
        }
      }
    });
  }

  function paint() {
    if (!spots) find();
    var at = where();
    document.documentElement.setAttribute("data-waitlist", at);
    spots.forEach(function (s) {
      var label = LABEL[at];
      if (!label) { s.node.nodeValue = s.text; return; }
      if (at === "started" && s.bare) label += " →";
      s.node.nodeValue = s.text.replace(JOIN, label);
    });
  }

  document.addEventListener("mulvium:waitlist", paint);
  // A return through the back-forward cache
  window.addEventListener("pageshow", paint);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", paint);
  else paint();
})();
