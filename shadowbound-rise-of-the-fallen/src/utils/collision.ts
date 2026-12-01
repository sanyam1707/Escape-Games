import { ColliderBox } from '../types';
import { clamp } from './math';

export class CollisionWorld {
  private colliders: ColliderBox[] = [];
  private worldBounds = { minX: -85, maxX: 85, minZ: -115, maxZ: 70 };

  public clear(): void {
    this.colliders = [];
  }

  public setWorldBounds(minX: number, maxX: number, minZ: number, maxZ: number): void {
    this.worldBounds = { minX, maxX, minZ, maxZ };
  }

  public addBox(id: string, centerX: number, centerZ: number, width: number, depth: number, height = 4, tag = 'solid'): void {
    const hw = width * 0.5;
    const hd = depth * 0.5;
    this.colliders.push({
      id,
      minX: centerX - hw,
      maxX: centerX + hw,
      minZ: centerZ - hd,
      maxZ: centerZ + hd,
      height,
      tag
    });
  }

  public removeColliderById(id: string): void {
    this.colliders = this.colliders.filter((c) => c.id !== id);
  }

  public getColliders(): ColliderBox[] {
    return this.colliders;
  }

  public resolveCircleMovement(
    x: number,
    z: number,
    radius: number,
    ignoreTag?: string
  ): { x: number; z: number; collided: boolean } {
    let outX = clamp(x, this.worldBounds.minX + radius, this.worldBounds.maxX - radius);
    let outZ = clamp(z, this.worldBounds.minZ + radius, this.worldBounds.maxZ - radius);
    let collided = outX !== x || outZ !== z;

    for (let i = 0; i < this.colliders.length; i++) {
      const box = this.colliders[i];
      if (ignoreTag && box.tag === ignoreTag) continue;

      const closestX = clamp(outX, box.minX, box.maxX);
      const closestZ = clamp(outZ, box.minZ, box.maxZ);
      const dx = outX - closestX;
      const dz = outZ - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        collided = true;
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const overlap = radius - dist;
          outX += (dx / dist) * overlap;
          outZ += (dz / dist) * overlap;
        } else {
          const leftPen = Math.abs(outX - box.minX);
          const rightPen = Math.abs(box.maxX - outX);
          const topPen = Math.abs(outZ - box.minZ);
          const bottomPen = Math.abs(box.maxZ - outZ);
          const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
          if (minPen === leftPen) outX = box.minX - radius;
          else if (minPen === rightPen) outX = box.maxX + radius;
          else if (minPen === topPen) outZ = box.minZ - radius;
          else outZ = box.maxZ + radius;
        }
      }
    }

    return { x: outX, z: outZ, collided };
  }

  public raycastCameraSegment(
    originX: number,
    originY: number,
    originZ: number,
    targetX: number,
    targetY: number,
    targetZ: number
  ): number {
    let minT = 1.0;
    const dx = targetX - originX;
    const dy = targetY - originY;
    const dz = targetZ - originZ;

    for (let i = 0; i < this.colliders.length; i++) {
      const box = this.colliders[i];
      const boxH = box.height ?? 4;
      if (boxH < 2.2) continue;

      let tmin = 0;
      let tmax = 1;

      if (Math.abs(dx) < 1e-6) {
        if (originX < box.minX || originX > box.maxX) continue;
      } else {
        let tx1 = (box.minX - originX) / dx;
        let tx2 = (box.maxX - originX) / dx;
        if (tx1 > tx2) { const tmp = tx1; tx1 = tx2; tx2 = tmp; }
        tmin = Math.max(tmin, tx1);
        tmax = Math.min(tmax, tx2);
        if (tmin > tmax) continue;
      }

      if (Math.abs(dz) < 1e-6) {
        if (originZ < box.minZ || originZ > box.maxZ) continue;
      } else {
        let tz1 = (box.minZ - originZ) / dz;
        let tz2 = (box.maxZ - originZ) / dz;
        if (tz1 > tz2) { const tmp = tz1; tz1 = tz2; tz2 = tmp; }
        tmin = Math.max(tmin, tz1);
        tmax = Math.min(tmax, tz2);
        if (tmin > tmax) continue;
      }

      const hitY = originY + dy * tmin;
      if (hitY <= boxH && tmin > 0.08 && tmin < minT) {
        minT = Math.max(0.25, tmin - 0.08);
      }
    }
    return minT;
  }
}
