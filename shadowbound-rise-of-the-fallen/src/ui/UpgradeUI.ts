import { GameState } from '../game/GameState';
import { UpgradeSystem } from '../progression/UpgradeSystem';
import { WeaponId } from '../types';

export class UpgradeUI {
  private state: GameState;
  private upgrades: UpgradeSystem;
  private feedbackMsg = 'Select an unlocked weapon to temper its blade with Gold and Corrupted Shards.';

  constructor(state: GameState, upgrades: UpgradeSystem) {
    this.state = state;
    this.upgrades = upgrades;
  }

  public render(): void {
    const container = document.getElementById('modal-body-content');
    if (!container) return;

    const s = this.state.stats;
    const rows = s.unlockedWeapons
      .map((wId: WeaponId) => {
        const p = this.upgrades.getUpgradePreview(wId);
        const isEquipped = s.equippedWeapon === wId;
        return `
          <div class="inv-card ${isEquipped ? 'equipped' : ''}">
            <div class="inv-card-header">
              <strong>${p.name} (Level ${p.currentLevel} / ${p.maxLevel})</strong>
              <span class="badge">${isEquipped ? 'Equipped' : 'Unlocked'}</span>
            </div>
            <div class="upgrade-stats-row">
              <div>Current Damage: <strong>${p.currentDamage}</strong></div>
              <div>${p.isMax ? 'MAX LEVEL REACHED' : `Next Level Damage: <strong class="success-text">${p.nextDamage} (+${p.nextDamage - p.currentDamage})</strong>`}</div>
            </div>
            ${
              p.isMax
                ? `<button class="btn-gold btn-sm" disabled>Max Upgrade Level (Lv.5)</button>`
                : `
                <div class="upgrade-cost-row">
                  <span>Cost: <strong class="gold-text">${p.goldCost} Gold</strong> + <strong class="shard-text">${p.shardCost} Corrupted Shards</strong></span>
                  <button class="btn-gold btn-sm" data-upgrade-weapon="${wId}">
                    Temper Blade to Lv.${p.currentLevel + 1}
                  </button>
                </div>
              `
            }
          </div>
        `;
      })
      .join('');

    container.innerHTML = `
      <div class="forge-header-bar">
        <div>Available Gold: <strong class="gold-text">${s.gold}</strong></div>
        <div>Corrupted Shards: <strong class="shard-text">${s.corruptedShards}</strong></div>
      </div>
      <div class="forge-feedback-banner">${this.feedbackMsg}</div>
      <div class="inv-cards-scroll">${rows}</div>
    `;

    container.querySelectorAll('[data-upgrade-weapon]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const wId = (btn as HTMLElement).getAttribute('data-upgrade-weapon') as WeaponId;
        const res = this.upgrades.upgradeWeapon(wId);
        this.feedbackMsg = res.message;
        this.render();
      });
    });
  }
}
