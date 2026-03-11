import { SPRITE_COLORS } from '../config';

/**
 * Renders a sprite image with colored circle fallback.
 * Returns an element (img or div).
 */
export function createSpritePreview(spriteId: number, size: number = 64): HTMLElement {
  const container = document.createElement('div');
  container.style.width = `${size}px`;
  container.style.height = `${size}px`;
  container.style.display = 'flex';
  container.style.alignItems = 'center';
  container.style.justifyContent = 'center';

  const img = document.createElement('img');
  img.src = `/api/sprites/${spriteId}.png`;
  img.alt = `Avatar ${spriteId}`;
  img.style.width = '100%';
  img.style.height = '100%';
  img.style.objectFit = 'contain';

  img.onerror = () => {
    // Fallback: colored circle with number
    container.removeChild(img);
    const fallback = document.createElement('div');
    const color = SPRITE_COLORS[spriteId % SPRITE_COLORS.length];
    fallback.style.cssText = `
      width: ${size}px;
      height: ${size}px;
      border-radius: 50%;
      background: ${color};
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-weight: 700;
      font-size: ${Math.round(size * 0.35)}px;
      text-shadow: 0 1px 3px rgba(0,0,0,0.2);
    `;
    fallback.textContent = String(spriteId + 1);
    container.appendChild(fallback);
  };

  container.appendChild(img);
  return container;
}
