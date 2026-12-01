# SHADOWBOUND: Rise of the Fallen (Chapter 1: Ashes of Eldoria)

A complete, playable story-driven 3D third-person Action RPG built with **Three.js** and **TypeScript**.

## Architecture & Directory Structure

```
src/
  main.ts
  style.css
  types/index.ts
  vendor/three.ts
  game/
    Game.ts
    GameLoop.ts
    GameConfig.ts
    GameState.ts
  scene/
    SceneManager.ts
    Lighting.ts
    Environment.ts
  player/
    Player.ts
    PlayerController.ts
    PlayerCombat.ts
    PlayerStats.ts
    CameraController.ts
  enemies/
    Enemy.ts
    EnemyAI.ts
    EnemySpawner.ts
    BossController.ts
  combat/
    CombatSystem.ts
    HitDetection.ts
    DamageSystem.ts
    StatusEffects.ts
  progression/
    ExperienceSystem.ts
    SkillTree.ts
    WeaponSystem.ts
    UpgradeSystem.ts
    InventorySystem.ts
  quests/
    QuestManager.ts
    DialogueManager.ts
    StoryProgression.ts
  world/
    Interactable.ts
    LootChest.ts
    Checkpoint.ts
    LevelManager.ts
  data/
    weapons.ts
    enemies.ts
    quests.ts
    chapters.ts
    items.ts
  save/
    SaveManager.ts
  ui/
    HUD.ts
    MenuManager.ts
    InventoryUI.ts
    UpgradeUI.ts
    QuestUI.ts
  audio/
    AudioManager.ts
  utils/
    collision.ts
    math.ts
```

## Controls
- **W / A / S / D**: Camera-relative character movement
- **Mouse**: Third-person camera orbit (Yaw & Pitch) + Scroll Wheel zoom
- **Left Mouse Button (LMB)**: Light attack 3-hit combo
- **Right Mouse Button (RMB)**: Heavy cleave attack or Guard block (toggleable in Settings)
- **Spacebar**: Dodge roll with invulnerability frames (i-frames)
- **Shift**: Sprint
- **Q**: Unleash *Shadow Pulse* AoE magical ability
- **F**: Drink *Crimson Elixir* healing potion
- **E**: Interact with NPCs, Blacksmith Forge, Guardian Shrine, Chests, and Waystones
- **I / J / K / M / ESC**: Open Inventory, Quests, Skill Tree, World Map, or Pause/Settings
