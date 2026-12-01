/* Ritual kit device runtime.
 * Mounts one direction (an HTML fragment kept in <template id="frag-ID">) into a
 * shadow root so its CSS cannot leak, hydrates <i data-i="name"> icons, and runs
 * the fragment's scripts with (root, host, kit) instead of document globals. */
(function () {
  var ICONS = window.__KIT_ICONS__ || {};
  var SVG_NS = "http://www.w3.org/2000/svg";

  function hydrateIcons(root) {
    root.querySelectorAll("i[data-i]").forEach(function (el) {
      var name = el.getAttribute("data-i");
      var inner = ICONS[name];
      if (!inner) {
        el.setAttribute("data-missing-icon", name);
        return;
      }
      var svg = document.createElementNS(SVG_NS, "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("fill", "none");
      svg.setAttribute("stroke", "currentColor");
      svg.setAttribute("stroke-linecap", "round");
      svg.setAttribute("stroke-linejoin", "round");
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("class", ("ico " + (el.getAttribute("class") || "")).trim());
      if (el.getAttribute("style")) svg.setAttribute("style", el.getAttribute("style"));
      svg.innerHTML = inner;
      el.replaceWith(svg);
    });
  }

  function mount(host, opts) {
    var tpl = document.getElementById("frag-" + opts.id);
    if (!tpl) throw new Error("No direction template: " + opts.id);
    var root = host.shadowRoot || host.attachShadow({ mode: "open" });
    root.innerHTML = "";
    host.dataset.dir = opts.id;
    host.dataset.state = opts.state || "guest";
    host.dataset.theme = opts.theme || "dark";

    var base = document.createElement("style");
    base.textContent = window.__KIT_BASE__ || "";
    root.appendChild(base);

    var frag = tpl.content.cloneNode(true);
    var scripts = Array.prototype.slice.call(frag.querySelectorAll("script"));
    scripts.forEach(function (s) { s.remove(); });
    root.appendChild(frag);
    hydrateIcons(root);

    var kit = {
      /* Switch viewer state from inside a mock (for example after tapping the CTA). */
      setState: function (state) {
        host.dataset.state = state;
        host.dispatchEvent(new CustomEvent("kit:state", { detail: state, bubbles: true }));
      },
      getState: function () { return host.dataset.state; },
      /* Re-run after inserting markup that contains <i data-i>. */
      hydrateIcons: function () { hydrateIcons(root); },
    };

    scripts.forEach(function (s) {
      try {
        new Function("root", "host", "kit", s.textContent)(root, host, kit);
      } catch (err) {
        console.error("[direction " + opts.id + "] script error:", err);
      }
    });
    return root;
  }

  window.RitualDevice = { mount: mount };
})();
