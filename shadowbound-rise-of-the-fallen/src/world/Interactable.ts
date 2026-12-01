export interface InteractableEntity {
  id: string;
  type: 'npc' | 'forge' | 'shrine' | 'chest' | 'checkpoint' | 'gate' | 'lore';
  x: number;
  z: number;
  radius: number;
  getPrompt: () => string | null;
  onInteract: () => void;
}
