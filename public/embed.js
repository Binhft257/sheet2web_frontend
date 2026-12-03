(function () {
  "use strict";
  // The snippet may occur several times on one page. Share one listener/observer.
  var key = "__sheet2webEmbedV1";
  if (window[key]) {
    window[key].scan();
    return;
  }
  var frames = new Map();
  var scheduled = false;

  function resize(state) {
    if (!state.size || !state.frame.isConnected) return;
    var available = Math.floor(state.container.getBoundingClientRect().width);
    if (available < 1) return;
    var width = Math.max(1, Math.min(state.size.width, available));
    var height = Math.max(1, Math.min(state.size.height, state.maxHeight));
    if (state.frame.style.width !== width + "px")
      state.frame.style.width = width + "px";
    if (state.frame.style.height !== height + "px")
      state.frame.style.height = height + "px";
  }

  function request(state) {
    if (state.frame.contentWindow)
      state.frame.contentWindow.postMessage(
        { type: "sheet2web:embed:init", version: 1 },
        state.origin,
      );
  }

  function scan() {
    scheduled = false;
    frames.forEach(function (state, frame) {
      if (frame.isConnected) return;
      if (state.observer) state.observer.disconnect();
      frame.removeEventListener("load", state.load);
      frames.delete(frame);
    });
    document
      .querySelectorAll("[data-sheet2web-embed] > iframe[data-sheet2web-frame]")
      .forEach(function (frame) {
        if (frames.has(frame)) return;
        var url;
        try {
          url = new URL(frame.src);
        } catch {
          return;
        }
        if (
          !/^https?:$/.test(url.protocol) ||
          !/\/v\/[^/]+\/embed\/?$/.test(url.pathname)
        )
          return;
        var maxHeight = Number(frame.getAttribute("data-max-height") || 800);
        if (!Number.isInteger(maxHeight) || maxHeight < 100 || maxHeight > 4000)
          return;
        var state = {
          frame: frame,
          container: frame.parentElement,
          origin: url.origin,
          maxHeight: maxHeight,
          size: null,
        };
        state.load = function () {
          request(state);
        };
        frame.addEventListener("load", state.load);
        if (window.ResizeObserver) {
          state.observer = new ResizeObserver(function () {
            resize(state);
          });
          state.observer.observe(state.container);
        }
        frames.set(frame, state);
        request(state);
      });
  }

  window.addEventListener("message", function (event) {
    var data = event.data;
    if (
      !data ||
      data.version !== 1 ||
      (data.type !== "sheet2web:embed:size" &&
        data.type !== "sheet2web:embed:ready")
    )
      return;
    frames.forEach(function (state) {
      if (
        event.source !== state.frame.contentWindow ||
        event.origin !== state.origin
      )
        return;
      if (data.type === "sheet2web:embed:ready") {
        request(state);
        return;
      }
      if (
        !Number.isFinite(data.width) ||
        !Number.isFinite(data.height) ||
        data.width < 1 ||
        data.height < 1 ||
        data.width > 10000000 ||
        data.height > 10000000
      )
        return;
      state.size = {
        width: Math.ceil(data.width),
        height: Math.ceil(data.height),
      };
      resize(state);
    });
  });
  window.addEventListener("resize", function () {
    frames.forEach(resize);
  });
  var changes = new MutationObserver(function (records) {
    if (
      scheduled ||
      !records.some(function (record) {
        return record.addedNodes.length || record.removedNodes.length;
      })
    )
      return;
    scheduled = true;
    requestAnimationFrame(scan);
  });
  changes.observe(document.documentElement, { childList: true, subtree: true });
  window[key] = { scan: scan };
  scan();
})();
