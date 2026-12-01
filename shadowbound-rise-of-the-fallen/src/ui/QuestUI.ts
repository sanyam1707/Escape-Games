import { GameState } from '../game/GameState';
import { QuestManager } from '../quests/QuestManager';
import { SkillTreeSystem } from '../progression/SkillTree';
import { CHAPTERS_DATA } from '../data/chapters';

export class QuestUI {
  private state: GameState;
  private questManager: QuestManager;
  private skillTree: SkillTreeSystem;
  private skillFeedback = 'Spend Skill Points earned from leveling up to permanently enhance Kael’s Combat, Survival, and Conduit Magic.';

  constructor(state: GameState, questManager: QuestManager, skillTree: SkillTreeSystem) {
    this.state = state;
    this.questManager = questManager;
    this.skillTree = skillTree;
  }

  public renderQuests(): void {
    const container = document.getElementById('modal-body-content');
    if (!container) return;

    const quests = this.questManager.getAllQuests();
    const html = quests
      .map((q) => {
        if (q.status === 'locked') {
          return `
            <div class="inv-card locked">
              <div class="inv-card-header">
                <strong>🔒 ${q.title}</strong>
                <span class="badge">${q.isMainQuest ? 'Main Story' : 'Side Quest'}</span>
              </div>
              <p class="inv-desc">Complete prerequisite story objectives in Oakhaven to unlock.</p>
            </div>
          `;
        }
        return `
          <div class="inv-card ${q.status === 'completed' ? 'equipped' : ''}">
            <div class="inv-card-header">
              <strong>${q.status === 'completed' ? '✓ ' : '◆ '}${q.title}</strong>
              <span class="badge">${q.status === 'completed' ? 'Completed' : q.isMainQuest ? 'Main Quest' : 'Optional Quest'}</span>
            </div>
            <p class="inv-desc">${q.description}</p>
            <div class="quest-obj-list">
              ${q.objectives
                .map(
                  (o) =>
                    `<div class="hud-obj-item ${o.completed ? 'done' : ''}">
                      ${o.completed ? '✓' : '○'} ${o.description}
                    </div>`
                )
                .join('')}
            </div>
            <div class="inv-meta">
              Rewards: +${q.rewards.xp} XP, +${q.rewards.gold} Gold
              ${q.rewards.weaponId ? ', Embersteel Sword' : ''}
              ${q.rewards.armorId ? ', Ashwarden Plate' : ''}
            </div>
          </div>
        `;
      })
      .join('');

    container.innerHTML = `<div class="inv-cards-scroll">${html}</div>`;
  }

  public renderSkillTree(): void {
    const container = document.getElementById('modal-body-content');
    if (!container) return;

    const nodes = this.skillTree.getNodes();
    const sp = this.state.stats.skillPoints;

    const renderBranch = (branch: 'combat' | 'survival' | 'magic', title: string) => {
      const branchNodes = nodes.filter((n) => n.branch === branch);
      return `
        <div class="skill-branch-col">
          <h4>${title}</h4>
          ${branchNodes
            .map(
              (n) => `
              <div class="inv-card ${n.currentRank > 0 ? 'equipped' : ''}">
                <div class="inv-card-header">
                  <strong>${n.name}</strong>
                  <span class="badge">Rank ${n.currentRank}/${n.maxRanks}</span>
                </div>
                <p class="inv-desc">${n.description}</p>
                ${
                  n.currentRank >= n.maxRanks
                    ? `<button class="btn-gold btn-sm" disabled>Mastered</button>`
                    : `<button class="btn-gold btn-sm" data-learn-skill="${n.id}" ${sp < n.cost ? 'disabled' : ''}>
                        Unlock Rank (${n.cost} SP)
                      </button>`
                }
              </div>
            `
            )
            .join('')}
        </div>
      `;
    };

    container.innerHTML = `
      <div class="forge-header-bar">
        <div>Available Skill Points: <strong class="gold-text">${sp} SP</strong></div>
        <div>Character Level: <strong>Level ${this.state.stats.level}</strong></div>
      </div>
      <div class="forge-feedback-banner">${this.skillFeedback}</div>
      <div class="skill-tree-grid">
        ${renderBranch('combat', '⚔️ Combat Mastery')}
        ${renderBranch('survival', '🛡️ Royal Guard Survival')}
        ${renderBranch('magic', '✨ Conduit Arcane Magic')}
      </div>
    `;

    container.querySelectorAll('[data-learn-skill]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sId = (btn as HTMLElement).getAttribute('data-learn-skill')!;
        const res = this.skillTree.unlockSkill(sId);
        this.skillFeedback = res.message;
        this.renderSkillTree();
      });
    });
  }

  public renderWorldMap(playerPos: { x: number; z: number }): void {
    const container = document.getElementById('modal-body-content');
    if (!container) return;

    // Normalize player coordinates to tactical map percentages
    const mapX = Math.max(8, Math.min(92, ((playerPos.x + 55) / 110) * 100));
    const mapY = Math.max(8, Math.min(92, ((playerPos.z + 90) / 145) * 100));

    const chaptersHtml = CHAPTERS_DATA.map(
      (c) => `
      <div class="inv-card ${c.id === 1 ? 'equipped' : 'locked'}">
        <div class="inv-card-header">
          <strong>${c.title}</strong>
          <span class="badge">${c.unlockedInBuild ? 'Active Chapter' : 'Campaign Stage ' + c.id}</span>
        </div>
        <div class="inv-meta">${c.subtitle} — Boss: ${c.bossName}</div>
        <p class="inv-desc">${c.settingDescription}</p>
      </div>
    `
    ).join('');

    container.innerHTML = `
      <div class="panel-grid-2">
        <div class="panel-col">
          <h3>Tactical Map — Chapter 1: Oakhaven Ruins</h3>
          <div class="tactical-map-box">
            <div class="map-poi" style="left:50%; top:10%;">⛩️ Whispering Forest Gate (North)</div>
            <div class="map-poi" style="left:50%; top:24%; color:#f87171;">💀 Northern Sanctum (Captain Varek)</div>
            <div class="map-poi" style="left:28%; top:68%; color:#38bdf8;">✨ Ancient Guardian Shrine (West)</div>
            <div class="map-poi" style="left:65%; top:71%; color:#fb923c;">⚒️ Blacksmith Forge (East)</div>
            <div class="map-poi" style="left:48%; top:77%; color:#facc15;">🔥 Watchfire & Survivor Aldric</div>
            <div class="map-poi" style="left:75%; top:60%;">🐺 Eastern Woods Pack</div>
            <div class="map-player-dot" style="left:${mapX}%; top:${mapY}%;" title="Kael's Current Location">
              ▲ KAEL
            </div>
          </div>
        </div>
        <div class="panel-col">
          <h3>Eldoria Campaign Atlas (4 Stages)</h3>
          <div class="inv-cards-scroll">${chaptersHtml}</div>
        </div>
      </div>
    `;
  }
}
