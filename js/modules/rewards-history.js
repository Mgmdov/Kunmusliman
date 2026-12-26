// ========== ИСТОРИЯ ВЫИГРЫШЕЙ (СУНДУК + КОЛЕСО) ==========
// Хранится в localStorage, последние 30 записей

const HISTORY_KEY = 'mt_rewards_history';
const HISTORY_MAX = 30;
const historyManaged=()=>window.kunWalletLegacyMutationAllowed?.()===false;
const historyOwner=()=>{const owner=window.fathOwner?.();return typeof owner==='string'&&owner?`${HISTORY_KEY}:owner:${encodeURIComponent(owner)}`:null;};
const historyEsc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

window.getRewardsHistory = function() {
  try {
    if(historyManaged()){const m=window.kunWalletManagedEconomy;return m?.active()&&Array.isArray(m.history?.())?m.history():[];}
    const key=historyOwner();if(!key)return [];
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch(e) { return []; }
};

window.addRewardToHistory = function(entry) {
  // entry: { source: 'chest'|'wheel', type, label, rarity?, time, chestType? }
  if(historyManaged())return false;const key=historyOwner();if(!key)return false;
  const history = window.getRewardsHistory();
  history.unshift({ ...entry, time: Date.now() });
  if (history.length > HISTORY_MAX) history.length = HISTORY_MAX;
  try { localStorage.setItem(key, JSON.stringify(history)); } catch(e) {}
};

window.formatRewardTime = function(timestamp) {
  const diff = Date.now() - timestamp;
  if (diff < 60000) return 'только что';
  if (diff < 3600000) return Math.floor(diff/60000) + ' мин назад';
  if (diff < 86400000) return Math.floor(diff/3600000) + ' ч назад';
  return Math.floor(diff/86400000) + ' дн назад';
};

window.renderRewardsHistoryHTML = function(filter) {
  // filter: 'all' | 'chest' | 'wheel'
  const history = window.getRewardsHistory();
  const filtered = filter && filter !== 'all'
    ? history.filter(h => h.source === filter)
    : history;

  const state=historyManaged()?window.kunWalletManagedEconomy?.historyState?.():null;
  const more=state?.nextCursor?'<button class="ios-button secondary" onclick="window.kunLoadManagedRewardHistory(true)">Ещё записи</button>':'';
  if(historyManaged()&&!state?.loaded)return '<div style="text-align:center;padding:24px;color:#888">История подтверждается сервером</div>';
  if (filtered.length === 0) {
    return '<div style="text-align:center;padding:24px 12px;color:#888;font-size:13px;">История пуста</div>'+more;
  }

  const rarityColor = {
    common: '#8a8a8e',
    rare: '#5a8acf',
    epic: '#a878d8',
    legendary: '#88dcff',
    mythic: '#c060ff'
  };

  return filtered.map(h => {
    const sourceIcon = h.source === 'chest' ? '📦' : '🎡';
    const color = rarityColor[h.rarity] || '#f4d03f';
    const timeStr = window.formatRewardTime(h.time);
    return `
      <div class="history-item">
        <div class="history-icon" style="color:${color};">${sourceIcon}</div>
        <div class="history-text">
          <div class="history-label" style="color:${color};">${historyEsc(h.label)}</div>
          <div class="history-meta">${historyEsc(h.source === 'chest' ? (h.chestType || 'Сундук') : 'Колесо Фатх')}</div>
        </div>
        <div class="history-time">${timeStr}</div>
      </div>
    `;
  }).join('')+more;
};

window.kunLoadManagedRewardHistory=async function(more=false){const m=window.kunWalletManagedEconomy;if(!historyManaged()||!m?.active())return false;const ok=await m.loadHistory?.(more);if(!m.active()||window.kunWalletManagedEconomy!==m)return false;const chest=document.getElementById('chestHistoryList'),wheel=document.getElementById('fathHistoryList');if(chest)chest.innerHTML=window.renderRewardsHistoryHTML(document.querySelector('.chest-history-tab.active')?.dataset?.filter||'all');if(wheel)wheel.innerHTML=window.renderRewardsHistoryHTML('wheel');return ok;};
console.log('📜 История выигрышей готова:', window.getRewardsHistory().length, 'записей');
