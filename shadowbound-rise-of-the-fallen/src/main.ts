import { Game } from './game/Game';

function bootstrap(): void {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
  if (!canvas) {
    console.error('SHADOWBOUND: Missing #game-canvas element.');
    return;
  }
  const game = new Game(canvas);
  (window as any).__SHADOWBOUND__ = game;
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
