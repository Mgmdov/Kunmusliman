/* Shared touch motion. No application state and no dependency on account or rewards. */
(function (window) {
  'use strict';
  function bindSheet(panel, grip, onClose) {
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    var y = 0, drag = null, frame = null, disposed = false;
    function put(n) { y = Math.max(0, n); panel.style.setProperty('--kun-sheet-y', y + 'px'); }
    function height() { return panel.getBoundingClientRect().height + 12; }
    function cancel() { if (frame !== null) window.cancelAnimationFrame(frame); frame = null; }
    function spring(target, velocity, closes) {
      cancel();
      if (disposed) return;
      if (reduced?.matches) { put(target); if (closes) onClose(); return; }
      var last = window.performance.now();
      function tick(now) {
        var dt = Math.min(.025, Math.max(.001, (now - last) / 1000));
        last = now;
        velocity += (320 * (target - y) - 34 * velocity) * dt;
        put(y + velocity * dt);
        if (Math.abs(y - target) < .75 && Math.abs(velocity) < 10) {
          put(target); frame = null;
          if (closes && !disposed) onClose();
        } else frame = window.requestAnimationFrame(tick);
      }
      frame = window.requestAnimationFrame(tick);
    }
    function dismiss(velocity) { drag = null; spring(height(), Number(velocity) || 0, true); }
    function down(e) {
      if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0) || e.target.closest?.('button,a,input')) return;
      cancel();
      drag = {id:e.pointerId, start:e.clientY, last:e.clientY, at:window.performance.now(), y:y, v:0};
      grip.setPointerCapture?.(e.pointerId);
    }
    function move(e) {
      if (e.pointerId !== drag?.id) return;
      var now = window.performance.now(), delta = e.clientY - drag.last;
      if (now > drag.at) {
        var velocity = 1000 * delta / (now - drag.at);
        drag.v = .45 * drag.v + .55 * Math.max(-2200, Math.min(2200, velocity));
      }
      drag.last = e.clientY; drag.at = now;
      put(drag.y + e.clientY - drag.start);
    }
    function end(e) {
      if (e.pointerId !== drag?.id) return;
      var v = window.performance.now() - drag.at > 110 ? 0 : drag.v;
      var delta = e.clientY - drag.start;
      drag = null;
      if (e.type === 'pointerup' && delta > 0 && (y > Math.min(125, height() * .30) || (delta > 22 && v > 780))) dismiss(v);
      else spring(0, v, false);
    }
    grip.addEventListener('pointerdown', down);
    grip.addEventListener('pointermove', move);
    grip.addEventListener('pointerup', end);
    grip.addEventListener('pointercancel', end);
    grip.addEventListener('lostpointercapture', end);
    return {
      open:function () { put(reduced?.matches ? 0 : height()); spring(0, 0, false); },
      dismiss:dismiss,
      dispose:function () { disposed = true; drag = null; cancel(); }
    };
  }
  window.kunFluid = {bindSheet:bindSheet};
})(window);
