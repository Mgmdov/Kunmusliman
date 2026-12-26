/* Readback validator for committed server-issued NR receipts. */
(function(root,factory){const v=factory();if(typeof module==='object'&&module.exports)module.exports=v;else root.kunNrFirestoreClaim=v})(typeof window!=='undefined'?window:globalThis,function(){'use strict';
const validReceipt=r=>r?.series==='second'&&Number.isInteger(r.serial)&&r.serial>=1&&r.serial<=10&&r.claimedAt!=null&&typeof r.unpacked==='boolean'&&typeof r.engraving==='string';
return Object.freeze({validReceipt});
});
