import React, { useEffect, useState } from 'react';
import { Coffee } from 'lucide-react';

/**
 * Returns the explicit image URL / data URI only if uploaded or provided by the user.
 * Returns null otherwise so callers render the branded Cafe Logo instead of dummy images.
 */
export const getMenuItemImageUrl = (item: { image?: string | null }): string | null => {
  if (!item?.image || typeof item.image !== 'string') return null;
  const trimmed = item.image.trim();
  if (
    trimmed.length > 5 &&
    (/^https?:\/\/.+/i.test(trimmed) ||
      trimmed.startsWith('data:image/') ||
      trimmed.startsWith('/'))
  ) {
    return trimmed;
  }
  return null;
};

interface CafeMenuItemThumbProps {
  item: { image?: string | null; itemName: string };
  size: 'sm' | 'card';
  dimmed?: boolean;
}

/**
 * Renders the menu item's uploaded/URL photo, or a warm Cafe-branded logo emblem when absent.
 */
export const CafeMenuItemThumb: React.FC<CafeMenuItemThumbProps> = ({
  item,
  size,
  dimmed = false,
}) => {
  const imageUrl = getMenuItemImageUrl(item);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [imageUrl]);

  if (!imageUrl || failed) {
    const isCard = size === 'card';
    return (
      <div
        aria-label={`${item.itemName} cafe logo placeholder`}
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: isCard ? '5px' : '0px',
          background: isCard
            ? 'linear-gradient(135deg, #FAF0E4 0%, #F3E2CE 100%)'
            : '#FAF0E4',
          filter: dimmed ? 'grayscale(65%) opacity(0.65)' : 'none',
          userSelect: 'none',
        }}
      >
        <div
          style={{
            width: isCard ? '48px' : '28px',
            height: isCard ? '48px' : '28px',
            borderRadius: '50%',
            backgroundColor: '#F3E3D0',
            border: isCard ? '1.5px solid #E5CCB2' : '1px solid #E5CCB2',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Coffee size={isCard ? 24 : 15} color="#C18553" strokeWidth={2.2} />
        </div>
        {isCard && (
          <span
            style={{
              fontSize: '0.62rem',
              fontWeight: 800,
              letterSpacing: '0.16em',
              color: '#A57249',
              textTransform: 'uppercase',
            }}
          >
            CAFÉ
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={imageUrl}
      alt={item.itemName}
      loading="lazy"
      onError={() => setFailed(true)}
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        filter: dimmed ? 'grayscale(85%) opacity(0.65)' : 'none',
        transition: 'transform 0.2s ease',
      }}
    />
  );
};
