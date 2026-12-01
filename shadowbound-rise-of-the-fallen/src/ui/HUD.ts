import { GameState } from '../game/GameState';
import { WeaponSystem } from '../progression/WeaponSystem';
import { InventorySystem } from '../progression/InventorySystem';
import { PlayerStats } from '../player/PlayerStats';
import { QuestManager } from '../quests/QuestManager';
import { Enemy } from '../enemies/Enemy';

export class HUD {
  private state: GameState;
  private weapons: WeaponSystem;
  private inventory: InventorySystem;
  private playerStats: PlayerStats;
  private questManager: QuestManager;
  private toastTimeout: any = null;

  constructor(
    state: GameState,
    weapons: WeaponSystem,
    inventory: InventorySystem,
    playerStats: PlayerStats,
    questManager: QuestManager
  ) {
    this.state = state;
    this.weapons = weapons;
    this.inventory = inventory;
    this.playerStats = playerStats;
    this.questManager = questManager;
  }

  public showToast(title: string, subtitle: string): void {
    const box = document.getElementById('hud-toast');
    const titleEl = document.getElementById('hud-toast-title');
    const subEl = document.getElementById('hud-toast-sub');
    if (!box || !titleEl || !subEl) return;

    titleEl.textContent = title;
    subEl.textContent = subtitle;
    box.classList.add('visible');

    if (this.toastTimeout) clearTimeout(this.toastTimeout);
    this.toastTimeout = setTimeout(() => {
      box.classList.remove('visible');
    }, 3600);
  }

  public update(
    interactionPrompt: string | null,
    boss: Enemy | null,
    isPointerLocked: boolean
  ): void {
    const hudRoot = document.getElementById('hud-layer');
    if (!hudRoot) return;

    if (!this.state.isGameStarted || this.state.activeMenu === 'main_menu') {
      hudRoot.style.display = 'none';
      return;
    }
    hudRoot.style.display = 'block';

    const s = this.state.stats;
    const eqWeapon = this.weapons.getEquippedWeapon();

    // Bars
    const hpPct = Math.max(0, Math.min(100, (s.health / s.maxHealth) * 100));
    const stPct = Math.max(0, Math.min(100, (s.stamina / s.maxStamina) * 100));
    const xpPct = Math.max(0, Math.min(100, (s.xp / s.xpToNext) * 100));

    this.setStyleWidth('hud-hp-fill', `${hpPct}%`);
    this.setText('hud-hp-text', `${Math.ceil(s.health)} / ${s.maxHealth}`);

    this.setStyleWidth('hud-st-fill', `${stPct}%`);
    this.setText('hud-st-text', `${Math.floor(s.stamina)} / ${s.maxStamina}`);

    this.setStyleWidth('hud-xp-fill', `${xpPct}%`);
    this.setText('hud-xp-text', `LVL ${s.level} (${s.xp}/${s.xpToNext} XP)`);
    this.setText('hud-level-badge', `${s.level}`);

    // Resources & Equipment
    this.setText('hud-weapon-name', `${eqWeapon.name} +${eqWeapon.upgradeLevel}`);
    this.setText('hud-weapon-dmg', `${eqWeapon.baseDamage} DMG`);
    this.setText('hud-gold-val', `${s.gold}`);
    this.setText('hud-shard-val', `${s.corruptedShards}`);
    this.setText(
      'hud-skill-pts',
      s.skillPoints > 0 ? `${s.skillPoints} Skill Pt Available [K]` : 'Skills [K]'
    );

    // Potion & Ability Cooldowns
    const potCd = this.inventory.getPotionCooldown();
    this.setText(
      'hud-potion-val',
      potCd > 0 ? `${s.potions} (${potCd.toFixed(1)}s)` : `${s.potions} / ${s.maxPotions} [F]`
    );

    const abCd = this.playerStats.abilityCooldownTimer;
    this.setText(
      'hud-ability-val',
      abCd > 0 ? `Cooldown ${abCd.toFixed(1)}s` : 'Ready [Q]'
    );

    this.setText(
      'hud-rmb-mode',
      this.state.settings.rightClickMode === 'heavy' ? 'RMB: Heavy Cleave' : 'RMB: Guard Block'
    );

    // Tracked Quest
    const tracked = this.questManager.getTrackedMainQuest();
    if (tracked) {
      this.setText('hud-quest-title', tracked.title);
      const objContainer = document.getElementById('hud-quest-objectives');
      if (objContainer) {
        objContainer.innerHTML = tracked.objectives
          .map(
            (o) =>
              `<div class="hud-obj-item ${o.completed ? 'done' : ''}">
                <span>${o.completed ? '✓' : '◆'}</span> ${o.description}
              </div>`
          )
          .join('');
      }
    } else {
      this.setText('hud-quest-title', 'Chapter 1 Objectives Complete');
    }

    // Interaction prompt
    const promptEl = document.getElementById('hud-interact-prompt');
    if (promptEl) {
      if (interactionPrompt && !this.state.inDialogue && !this.state.activeMenu) {
        promptEl.textContent = interactionPrompt;
        promptEl.style.display = 'block';
      } else {
        promptEl.style.display = 'none';
      }
    }

    // Boss Health Bar
    const bossBar = document.getElementById('hud-boss-bar');
    if (bossBar) {
      if (
        boss &&
        boss.aiState !== 'dead' &&
        !this.state.bossDefeated &&
        (this.state.bossEncounterActive || boss.health < boss.maxHealth)
      ) {
        bossBar.style.display = 'block';
        const bossPct = Math.max(0, Math.min(100, (boss.health / boss.maxHealth) * 100));
        this.setStyleWidth('hud-boss-fill', `${bossPct}%`);
        this.setText(
          'hud-boss-name',
          boss.isPhaseTwo
            ? `${boss.archetype.name} — PHASE II: EMBERLORD`
            : boss.archetype.name
        );
        this.setText('hud-boss-hp', `${Math.ceil(boss.health)} / ${boss.maxHealth}`);
      } else {
        bossBar.style.display = 'none';
      }
    }

    // Pointer-lock hint banner
    const lockHint = document.getElementById('hud-pointer-hint');
    if (lockHint) {
      if (!this.state.activeMenu && !this.state.inDialogue && !isPointerLocked) {
        lockHint.style.display = 'block';
      } else {
        lockHint.style.display = 'none';
      }
    }
  }

  private setText(id: string, text: string): void {
    const el = document.getElementById(id);
    if (el && el.textContent !== text) el.textContent = text;
  }

  private setStyleWidth(id: string, width: string): void {
    const el = document.getElementById(id);
    if (el && el.style.width !== width) el.style.width = width;
  }
}
