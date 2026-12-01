import { ItemData } from '../types';

export const ITEMS_DATA: Record<string, ItemData> = {
  crimson_elixir: {
    id: 'crimson_elixir',
    name: 'Crimson Elixir',
    description: 'Alchemical draught brewed by Eldorian apothecaries. Restores 55 Health immediately.',
    category: 'consumable',
    icon: '🧪',
    healAmount: 55
  },
  corrupted_shard: {
    id: 'corrupted_shard',
    name: 'Corrupted Ember Shard',
    description: 'Crystallized fragment of the Eclipse corruption. Used at Blacksmith Forges to temper and upgrade weapons.',
    category: 'material',
    icon: '💎'
  },
  eldorian_iron: {
    id: 'eldorian_iron',
    name: 'Eldorian Iron Ingot',
    description: 'Dense, carbon-rich steel salvaged from the ruined village smithy.',
    category: 'material',
    icon: '⚒️'
  },
  ancient_sword_fragment: {
    id: 'ancient_sword_fragment',
    name: 'First Relic Fragment of Dawn',
    description: 'A resonant shard of an ancient Guardian blade recovered from Captain Varek. Pulses in harmony with Kael’s arm mark.',
    category: 'relic',
    icon: '✨'
  },
  captain_orders: {
    id: 'captain_orders',
    name: 'Sealed Orders of the Eclipse King',
    description: 'Royal parchment stamped in black wax: "Scour Oakhaven and the Whispering Shrine. Bring every Guardian relic fragment to the Citadel."',
    category: 'key_item',
    icon: '📜'
  }
};
