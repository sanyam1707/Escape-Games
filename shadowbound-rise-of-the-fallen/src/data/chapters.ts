export interface ChapterConfig {
  id: number;
  title: string;
  subtitle: string;
  settingDescription: string;
  bossName: string;
  unlockedInBuild: boolean;
}

export const CHAPTERS_DATA: ChapterConfig[] = [
  {
    id: 1,
    title: 'Chapter 1: Ashes of Eldoria',
    subtitle: 'Oakhaven Ruins & The Northern Sanctum',
    settingDescription: 'A smoldering border village at the edge of the dark forest where corrupted soldiers hunt for ancient Guardian relics.',
    bossName: 'Varek, The Corrupted Captain',
    unlockedInBuild: true
  },
  {
    id: 2,
    title: 'Chapter 2: The Whispering Forest',
    subtitle: 'Mire of the Forgotten Shrines',
    settingDescription: 'A dense, fog-choked woodland prowled by corrupted wolves, elite hunters, and the monstrous Forest Warden.',
    bossName: 'The Forest Warden',
    unlockedInBuild: false
  },
  {
    id: 3,
    title: 'Chapter 3: The Fallen Fortress',
    subtitle: 'Bastion of Iron & Shadow',
    settingDescription: 'A ruined medieval stronghold of locked courtyards, catacombs, and the Eclipse King’s Dread Knight commander.',
    bossName: 'The Dread Knight',
    unlockedInBuild: false
  },
  {
    id: 4,
    title: 'Chapter 4: The Eclipse Citadel',
    subtitle: 'Throne of the Forbidden Sun',
    settingDescription: 'The corrupted royal castle where Kael confronts the Eclipse King in a multi-phase battle for Eldoria’s fate.',
    bossName: 'The Eclipse King',
    unlockedInBuild: false
  }
];
