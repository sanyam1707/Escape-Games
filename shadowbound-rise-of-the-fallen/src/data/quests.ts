import { QuestData, DialogueNode } from '../types';

export const INITIAL_QUESTS: QuestData[] = [
  {
    id: 'q1_ashes_of_eldoria',
    title: 'Ashes of Eldoria',
    description: 'Oakhaven Village lies in smoldering ruins. Speak with Survivor Aldric near the watchfire and repel the Corrupted Soldiers.',
    chapter: 1,
    isMainQuest: true,
    giver: 'Aldric, Village Survivor',
    status: 'active',
    objectives: [
      {
        id: 'obj_speak_aldric',
        description: 'Speak with Survivor Aldric by the village watchfire',
        type: 'interact',
        targetId: 'npc_aldric',
        currentCount: 0,
        requiredCount: 1,
        completed: false
      },
      {
        id: 'obj_defeat_patrol',
        description: 'Defeat the Corrupted Soldiers prowling the village ruins (0/3)',
        type: 'defeat',
        targetId: 'corrupted_soldier',
        currentCount: 0,
        requiredCount: 3,
        completed: false
      }
    ],
    rewards: {
      xp: 90,
      gold: 60,
      shards: 2,
      potions: 1
    }
  },
  {
    id: 'q2_forged_in_embers',
    title: 'Forged in Embers',
    description: 'Aldric revealed that Captain Varek holds the northern courtyard. Temper your blade at the Ancient Forge and attune your mark at the Guardian Shrine.',
    chapter: 1,
    isMainQuest: true,
    giver: 'Aldric, Village Survivor',
    prerequisiteQuestId: 'q1_ashes_of_eldoria',
    status: 'locked',
    objectives: [
      {
        id: 'obj_attune_shrine',
        description: 'Commune with the Ancient Guardian Shrine to awaken your Shadow Pulse ability',
        type: 'interact',
        targetId: 'shrine_chapter1',
        currentCount: 0,
        requiredCount: 1,
        completed: false
      },
      {
        id: 'obj_upgrade_weapon',
        description: 'Upgrade your weapon at the Village Blacksmith Forge',
        type: 'interact',
        targetId: 'upgrade_forge',
        currentCount: 0,
        requiredCount: 1,
        completed: false
      }
    ],
    rewards: {
      xp: 110,
      gold: 75,
      shards: 2
    }
  },
  {
    id: 'q3_the_corrupted_captain',
    title: 'The Corrupted Captain',
    description: 'Confront Captain Varek inside the ruined Chapel Sanctum, claim the Embersteel Sword, and recover the First Ancient Sword Fragment.',
    chapter: 1,
    isMainQuest: true,
    giver: 'Aldric, Village Survivor',
    prerequisiteQuestId: 'q2_forged_in_embers',
    status: 'locked',
    objectives: [
      {
        id: 'obj_defeat_captain',
        description: 'Defeat Varek, The Corrupted Captain in the Northern Sanctum Arena',
        type: 'boss',
        targetId: 'corrupted_captain',
        currentCount: 0,
        requiredCount: 1,
        completed: false
      },
      {
        id: 'obj_claim_relic',
        description: 'Examine the Whispering Forest Gate to advance your journey',
        type: 'interact',
        targetId: 'chapter1_exit_gate',
        currentCount: 0,
        requiredCount: 1,
        completed: false
      }
    ],
    rewards: {
      xp: 300,
      gold: 200,
      shards: 3,
      weaponId: 'embersteel_sword',
      itemId: 'ancient_sword_fragment'
    }
  },
  {
    id: 'sq1_hidden_armory',
    title: 'Relics of the Fallen Guard (Optional)',
    description: 'Search the ruined village outskirts and forest border to recover supply chests left behind by the Royal Guard.',
    chapter: 1,
    isMainQuest: false,
    giver: 'Village Notice Board',
    status: 'active',
    objectives: [
      {
        id: 'obj_open_chests',
        description: 'Open Royal Guard Loot Chests in Oakhaven (0/2)',
        type: 'collect',
        targetId: 'loot_chest',
        currentCount: 0,
        requiredCount: 2,
        completed: false
      }
    ],
    rewards: {
      xp: 85,
      gold: 80,
      shards: 2,
      armorId: 'ashwarden_plate'
    }
  },
  {
    id: 'sq2_packs_in_the_mist',
    title: 'Predators in the Ash (Optional)',
    description: 'Shadow Wolves drawn by the Eclipse miasma are stalking the eastern woods. Cull the pack to secure the road.',
    chapter: 1,
    isMainQuest: false,
    giver: 'Aldric, Village Survivor',
    status: 'active',
    objectives: [
      {
        id: 'obj_hunt_wolves',
        description: 'Slay Shadow Wolves in the Eastern Ruins (0/2)',
        type: 'defeat',
        targetId: 'shadow_wolf',
        currentCount: 0,
        requiredCount: 2,
        completed: false
      }
    ],
    rewards: {
      xp: 95,
      gold: 70,
      potions: 2
    }
  }
];

export const DIALOGUE_NODES: Record<string, DialogueNode> = {
  aldric_intro: {
    id: 'aldric_intro',
    speaker: 'Aldric, Village Survivor',
    title: 'Former Watchman of Oakhaven',
    lines: [
      'Stay back—! Wait... that cloak. You’re Kael of the Royal Guard! By the Guardians, someone survived the Citadel’s fall.',
      'Look at your arm—that glowing blue brand. When the Eclipse King cracked open the vault beneath the throne, a wave of black fire swept through Oakhaven. Our own garrison turned into hollow, ravenous fiends.',
      'Captain Varek led the raid here himself. They weren’t just pillaging, Kael. They tore the village chapel apart searching for an Ancient Guardian Sword Fragment.'
    ],
    choices: [
      {
        text: '1. "I’ll cut down Varek and reclaim the relic. Where is he entrenched?"',
        nextNodeId: 'aldric_tactical',
        choiceFlag: 'choice_vanguard'
      },
      {
        text: '2. "Are you wounded? Take what rations you need—I’ll secure the perimeter first."',
        nextNodeId: 'aldric_compassion',
        actionId: 'grant_survivor_blessing',
        choiceFlag: 'choice_merciful'
      },
      {
        text: '3. "Tell me more about this mark on my arm and the Eclipse King’s power."',
        nextNodeId: 'aldric_lore',
        choiceFlag: 'choice_scholar'
      }
    ]
  },
  aldric_tactical: {
    id: 'aldric_tactical',
    speaker: 'Aldric, Village Survivor',
    title: 'Former Watchman of Oakhaven',
    lines: [
      'Varek holds the Northern Sanctum beyond the stone bridge. His armor is fused with corrupted ember-iron—a rusted blade won’t pierce it easily.',
      'Clear the corrupted soldiers patrolling the square, attune your mark at the Guardian Shrine to the west, and use the Blacksmith Forge to temper your steel with Corrupted Shards.'
    ],
    onCompleteAction: 'complete_aldric_intro'
  },
  aldric_compassion: {
    id: 'aldric_compassion',
    speaker: 'Aldric, Village Survivor',
    title: 'Former Watchman of Oakhaven',
    lines: [
      'Eldoria’s honor still lives in you, Kael. Here—take this extra Crimson Elixir and these Corrupted Shards I pried from a fallen scout.',
      'Before you face Captain Varek in the Northern Sanctum, visit the Western Guardian Shrine and temper your sword at the Blacksmith Forge.'
    ],
    onCompleteAction: 'complete_aldric_intro'
  },
  aldric_lore: {
    id: 'aldric_lore',
    speaker: 'Aldric, Village Survivor',
    title: 'Former Watchman of Oakhaven',
    lines: [
      'The old texts call it the Mark of the Conduit. Instead of succumbing to the Eclipse corruption, your blood absorbs its fragments and turns them into pure arcane force.',
      'Touch the Guardian Shrine to the west to focus that energy into a Shadow Pulse, and use the Blacksmith Forge to bind Corrupted Shards into your blade before challenging Captain Varek.'
    ],
    onCompleteAction: 'complete_aldric_intro'
  },
  aldric_followup: {
    id: 'aldric_followup',
    speaker: 'Aldric, Village Survivor',
    title: 'Former Watchman of Oakhaven',
    lines: [
      'The Blacksmith Forge is just across the square, and the Guardian Shrine glows blue on the western ridge.',
      'When your blade is tempered, cross the northern archway to face Captain Varek.'
    ]
  },
  aldric_post_boss: {
    id: 'aldric_post_boss',
    speaker: 'Aldric, Village Survivor',
    title: 'Former Watchman of Oakhaven',
    lines: [
      'You actually felled Captain Varek! The red miasma over Oakhaven is already lifting.',
      'And that relic fragment in your hand... it points toward the Whispering Forest to the north. Go, Kael—before the Eclipse King’s hunters claim the remaining shards!'
    ]
  },
  shrine_dialogue: {
    id: 'shrine_dialogue',
    speaker: 'Ancient Guardian Shrine',
    title: 'Sanctum of the First Watch',
    lines: [
      'As Kael places his marked hand upon the weathered runestone, a surge of azure light courses through the inscriptions.',
      'The voice of an ancient Guardian echoes in his mind: "Bearer of the Conduit Mark... channel the fallen embers. Press [Q] in battle to unleash Shadow Pulse and shatter the corrupted host."'
    ],
    onCompleteAction: 'unlock_shadow_pulse'
  },
  boss_intro_varek: {
    id: 'boss_intro_varek',
    speaker: 'Varek, The Corrupted Captain',
    title: 'Commander of the Ash Vanguard',
    lines: [
      '"Kael?! You should have burned with the rest of the Royal Guard in the Citadel!"',
      '"The Eclipse King showed me the truth beneath the world. Hand over that Conduit Mark on your arm, or I will carve it from your ashes with Embersteel!"'
    ],
    onCompleteAction: 'start_boss_fight'
  },
  boss_defeat_varek: {
    id: 'boss_defeat_varek',
    speaker: 'Relic Discovery',
    title: 'Victory in the Northern Sanctum',
    lines: [
      'As Captain Varek collapses into embers, his greatsword—the Embersteel Sword—clatters onto the flagstones, cleansed of its dark tether.',
      'Within his shattered breastplate lies the First Relic Fragment of the Ancient Sword, alongside sealed orders from the Eclipse King: his forces are marching into the Whispering Forest to unearth the remaining fragments.'
    ],
    onCompleteAction: 'complete_boss_victory'
  }
};
