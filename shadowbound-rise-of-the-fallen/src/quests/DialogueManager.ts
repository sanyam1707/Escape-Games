import { DialogueNode, DialogueChoice } from '../types';
import { DIALOGUE_NODES } from '../data/quests';
import { GameState } from '../game/GameState';
import { AudioManager } from '../audio/AudioManager';

export class DialogueManager {
  private state: GameState;
  private audio: AudioManager;
  private currentNode: DialogueNode | null = null;
  private currentLineIndex = 0;
  private onActionCallback?: (actionId: string) => void;
  private onDialogueUpdate?: () => void;

  constructor(state: GameState, audio: AudioManager) {
    this.state = state;
    this.audio = audio;
  }

  public setActionHandler(cb: (actionId: string) => void): void {
    this.onActionCallback = cb;
  }

  public setUpdateHandler(cb: () => void): void {
    this.onDialogueUpdate = cb;
  }

  public startDialogue(nodeId: string): void {
    const node = DIALOGUE_NODES[nodeId];
    if (!node) return;
    this.currentNode = node;
    this.currentLineIndex = 0;
    this.state.inDialogue = true;
    this.audio.playUIClick();
    if (this.onDialogueUpdate) this.onDialogueUpdate();
  }

  public getCurrentNode(): DialogueNode | null {
    return this.currentNode;
  }

  public getCurrentLine(): string {
    if (!this.currentNode) return '';
    return this.currentNode.lines[this.currentLineIndex] || '';
  }

  public isOnLastLine(): boolean {
    if (!this.currentNode) return true;
    return this.currentLineIndex >= this.currentNode.lines.length - 1;
  }

  public advanceLine(): void {
    if (!this.currentNode) return;
    this.audio.playUIClick();

    if (!this.isOnLastLine()) {
      this.currentLineIndex += 1;
      if (this.onDialogueUpdate) this.onDialogueUpdate();
      return;
    }

    // If node has choices, player must pick a choice
    if (this.currentNode.choices && this.currentNode.choices.length > 0) {
      return;
    }

    const action = this.currentNode.onCompleteAction;
    this.closeDialogue();
    if (action && this.onActionCallback) {
      this.onActionCallback(action);
    }
  }

  public selectChoice(choiceIndex: number): void {
    if (!this.currentNode || !this.currentNode.choices) return;
    const choice: DialogueChoice | undefined = this.currentNode.choices[choiceIndex];
    if (!choice) return;

    this.audio.playUIClick();
    if (choice.choiceFlag) {
      this.state.storyFlags[choice.choiceFlag] = true;
    }
    if (choice.actionId && this.onActionCallback) {
      this.onActionCallback(choice.actionId);
    }
    this.startDialogue(choice.nextNodeId);
  }

  public closeDialogue(): void {
    this.currentNode = null;
    this.currentLineIndex = 0;
    this.state.inDialogue = false;
    if (this.onDialogueUpdate) this.onDialogueUpdate();
  }
}
