import { Enemy } from './Enemy';
import { GameState } from '../game/GameState';
import { DialogueManager } from '../quests/DialogueManager';
import { Environment } from '../scene/Environment';
import { Lighting } from '../scene/Lighting';
import { AudioManager } from '../audio/AudioManager';
import { distance2D } from '../utils/math';

export class BossController {
  public boss: Enemy | null = null;
  private state: GameState;
  private dialogue: DialogueManager;
  private environment: Environment;
  private lighting: Lighting;
  private audio: AudioManager;
  private introTriggered = false;
  private phaseTwoAnnounced = false;
  private onToast: (title: string, subtitle: string) => void;

  constructor(
    state: GameState,
    dialogue: DialogueManager,
    environment: Environment,
    lighting: Lighting,
    audio: AudioManager,
    onToast: (title: string, subtitle: string) => void
  ) {
    this.state = state;
    this.dialogue = dialogue;
    this.environment = environment;
    this.lighting = lighting;
    this.audio = audio;
    this.onToast = onToast;
  }

  public setBossEntity(boss: Enemy | null): void {
    this.boss = boss;
    this.introTriggered = this.state.bossDefeated;
    this.phaseTwoAnnounced = false;
  }

  public update(playerPos: { x: number; y: number; z: number }): void {
    if (!this.boss || this.state.bossDefeated || this.boss.aiState === 'dead') {
      return;
    }

    const distToBoss = distance2D(
      playerPos.x,
      playerPos.z,
      this.boss.group.position.x,
      this.boss.group.position.z
    );

    // Trigger Boss Introduction when player steps into the Northern Sanctum Arena (z < -39)
    if (!this.introTriggered && playerPos.z < -39 && distToBoss < 24) {
      this.introTriggered = true;
      this.audio.playBossIntro();
      this.environment.setBossArenaLocked(true);
      this.dialogue.startDialogue('boss_intro_varek');
    }

    // Phase 2 transition feedback at 50% HP
    if (this.boss.isPhaseTwo && !this.phaseTwoAnnounced) {
      this.phaseTwoAnnounced = true;
      this.lighting.setBossPhaseTwoAtmosphere(true);
      this.audio.playBossIntro();
      this.onToast(
        'PHASE II: EMBERLORD AWAKENING',
        'Captain Varek channels the Forbidden Sun — Watch out for Ember Nova shockwaves!'
      );
    }
  }

  public handleBossDefeat(): void {
    if (this.state.bossDefeated) return;
    this.state.bossDefeated = true;
    this.state.bossEncounterActive = false;
    this.environment.setBossArenaLocked(false);
    this.lighting.setVictoryAtmosphere();
    this.dialogue.startDialogue('boss_defeat_varek');
  }
}
