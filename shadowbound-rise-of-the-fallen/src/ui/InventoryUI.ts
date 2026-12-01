import { GameState } from '../game/GameState';
import { WeaponSystem } from '../progression/WeaponSystem';
import { InventorySystem } from '../progression/InventorySystem';
import { WEAPONS_DATA, ARMORS_DATA } from '../data/weapons';
import { ITEMS_DATA } from '../data/items';
import { WeaponId, ArmorId } from '../types';

export class InventoryUI {
  private state: GameState;
  private weapons: WeaponSystem;
  private inventory: InventorySystem;
  private onStatusMessage: (msg: string) => void;

  constructor(
    state: GameState,
    weapons: WeaponSystem,
    inventory: InventorySystem,
    onStatusMessage: (msg: string) => void
  ) {
    this.state = state;
    this.weapons = weapons;
    this.inventory = inventory;
    this.onStatusMessage = onStatusMessage;
  }

  public render(): void {
    const container = document.getElementById('modal-body-content');
    if (!container) return;

    const s = this.state.stats;
    const eqW = this.weapons.getEquippedWeapon();
    const eqA = this.weapons.getEquippedArmor();
    const lightCalculation = this.weapons.computeTotalAttackDamage(false, false);

    const weaponsHtml = (Object.keys(WEAPONS_DATA) as WeaponId[])
      .map((wId) => {
        const w = this.weapons.getWeaponWithStats(wId);
        const unlocked = s.unlockedWeapons.includes(wId);
        const isEquipped = s.equippedWeapon === wId;
        return `
          <div class="inv-card ${isEquipped ? 'equipped' : ''} ${!unlocked ? 'locked' : ''}">
            <div class="inv-card-header">
              <strong>${w.name} ${unlocked ? `+${w.upgradeLevel}` : '🔒'}</strong>
              <span class="badge">${w.baseDamage} Base DMG</span>
            </div>
            <p class="inv-desc">${w.description}</p>
            <div class="inv-meta">Effect: ${w.specialEffect} | Crit: +${Math.round(w.critChanceModifier * 100)}%</div>
            ${
              unlocked
                ? isEquipped
                  ? `<button class="btn-gold btn-sm" disabled>Equipped</button>`
                  : `<button class="btn-gold btn-sm" data-equip-weapon="${w.id}">Equip Weapon</button>`
                : `<div class="unlock-hint">Unlock: ${w.unlockCondition}</div>`
            }
          </div>
        `;
      })
      .join('');

    const armorsHtml = (Object.keys(ARMORS_DATA) as ArmorId[])
      .map((aId) => {
        const a = ARMORS_DATA[aId];
        const unlocked = s.unlockedArmors.includes(aId);
        const isEquipped = s.equippedArmor === aId;
        return `
          <div class="inv-card ${isEquipped ? 'equipped' : ''} ${!unlocked ? 'locked' : ''}">
            <div class="inv-card-header">
              <strong>${a.name} ${!unlocked ? '🔒' : ''}</strong>
              <span class="badge">+${a.defenseBonus} DEF</span>
            </div>
            <p class="inv-desc">${a.description}</p>
            ${
              unlocked
                ? isEquipped
                  ? `<button class="btn-gold btn-sm" disabled>Equipped</button>`
                  : `<button class="btn-gold btn-sm" data-equip-armor="${a.id}">Equip Armor</button>`
                : `<div class="unlock-hint">Found in Chapter 1 Royal Guard Chest</div>`
            }
          </div>
        `;
      })
      .join('');

    const itemsHtml = Object.keys(ITEMS_DATA)
      .map((itemId) => {
        const item = ITEMS_DATA[itemId];
        const qty = this.state.inventoryItems[itemId] || 0;
        if (qty <= 0 && item.category !== 'consumable') return '';
        return `
          <div class="inv-item-row">
            <div>
              <span class="item-icon">${item.icon}</span>
              <strong>${item.name}</strong> (x${qty})
              <div class="inv-desc">${item.description}</div>
            </div>
            ${
              itemId === 'crimson_elixir'
                ? `<button class="btn-gold btn-sm" id="btn-inv-drink-potion">Drink [F]</button>`
                : ''
            }
          </div>
        `;
      })
      .join('');

    container.innerHTML = `
      <div class="panel-grid-2">
        <div class="panel-col">
          <h3>Kael — Character Statistics</h3>
          <div class="stat-grid">
            <div><span>Level:</span> <strong>${s.level} (${s.xp}/${s.xpToNext} XP)</strong></div>
            <div><span>Health:</span> <strong>${Math.ceil(s.health)} / ${s.maxHealth}</strong></div>
            <div><span>Stamina:</span> <strong>${Math.floor(s.stamina)} / ${s.maxStamina}</strong></div>
            <div><span>Attack Power:</span> <strong>${lightCalculation.damage}</strong></div>
            <div><span>Total Defense:</span> <strong>${this.weapons.computeTotalDefense()}</strong></div>
            <div><span>Crit Chance:</span> <strong>${Math.round((s.critChance + eqW.critChanceModifier + (s.skills.combat_lethal_precision || 0) * 0.06) * 100)}%</strong></div>
            <div><span>Equipped Blade:</span> <strong>${eqW.name} +${eqW.upgradeLevel}</strong></div>
            <div><span>Equipped Armor:</span> <strong>${eqA.name}</strong></div>
            <div><span>Gold Coins:</span> <strong class="gold-text">${s.gold}</strong></div>
            <div><span>Corrupted Shards:</span> <strong class="shard-text">${s.corruptedShards}</strong></div>
          </div>

          <h3 style="margin-top:16px;">Supplies, Relics & Key Items</h3>
          <div class="inv-items-list">${itemsHtml}</div>
        </div>

        <div class="panel-col">
          <h3>Weapons Arsenal</h3>
          <div class="inv-cards-scroll">${weaponsHtml}</div>
          <h3 style="margin-top:14px;">Armor & Pauldrons</h3>
          <div class="inv-cards-scroll">${armorsHtml}</div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-equip-weapon]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const wId = (btn as HTMLElement).getAttribute('data-equip-weapon') as WeaponId;
        if (this.weapons.equipWeapon(wId)) {
          this.onStatusMessage(`Equipped ${WEAPONS_DATA[wId].name}!`);
          this.render();
        }
      });
    });

    container.querySelectorAll('[data-equip-armor]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const aId = (btn as HTMLElement).getAttribute('data-equip-armor') as ArmorId;
        if (this.weapons.equipArmor(aId)) {
          this.onStatusMessage(`Equipped ${ARMORS_DATA[aId].name}!`);
          this.render();
        }
      });
    });

    const drinkBtn = document.getElementById('btn-inv-drink-potion');
    if (drinkBtn) {
      drinkBtn.addEventListener('click', () => {
        const res = this.inventory.useHealingPotion();
        this.onStatusMessage(res.message);
        this.render();
      });
    }
  }
}
