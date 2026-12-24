/** The three signs that stand in for a word during its very first frame. All are drawn around the origin. */
import type { Vec2 } from "../engine/geometry.ts";
import type { Stage } from "../engine/stage.ts";

type Paint = string | CanvasGradient;

const polar = (radius: number, angle: number): Vec2 => [Math.cos(angle) * radius, Math.sin(angle) * radius];

/** A star with four points and hollow sides. */
export function sparkle({ ctx }: Stage, radius: number, color: Paint): void {
  const hollow = 0.41;
  ctx.beginPath();
  for (let i = 0; i <= 4; i++) {
    const tip = polar(radius, (i * Math.PI) / 2);
    const before = polar(radius, ((i - 1) * Math.PI) / 2);
    if (i === 0) ctx.moveTo(...tip);
    else ctx.quadraticCurveTo(((before[0] + tip[0]) / 2) * hollow, ((before[1] + tip[1]) / 2) * hollow, ...tip);
  }
  ctx.fillStyle = color;
  ctx.fill();
}

/** Six arms, each with a pair of twigs. */
export function snowflake({ ctx }: Stage, radius: number, thickness: number, color: Paint): void {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3;
    const [x, y] = polar(radius * 0.58, angle);
    ctx.moveTo(0, 0);
    ctx.lineTo(...polar(radius, angle));
    for (const side of [-1, 1]) {
      const [dx, dy] = polar(radius * 0.43, angle + side * 0.78);
      ctx.moveTo(x, y);
      ctx.lineTo(x + dx, y + dy);
    }
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = thickness;
  ctx.stroke();
}

/** Six petals like drops of water around a small round heart. */
export function blossom({ ctx }: Stage, radius: number, color: Paint): void {
  const [heart, root, width] = [radius * 0.195, radius * 0.26, radius * 0.16];
  ctx.beginPath();
  ctx.arc(0, 0, heart, 0, Math.PI * 2);
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3;
    const [x, y] = polar(radius - width, angle);
    ctx.moveTo(...polar(root, angle));
    ctx.arc(x, y, width, angle - Math.PI / 2, angle + Math.PI / 2);
    ctx.closePath();
  }
  ctx.fillStyle = color;
  ctx.fill();
}
