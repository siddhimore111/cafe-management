/**
 * Returns the explicit menu item image URI if uploaded or entered as a URL.
 * Returns null when no image was set so UI renders the branded Cafe Logo placeholder
 * instead of a dummy stock photograph.
 */
export const getMenuItemImage = (item: {
  image?: string | null;
  itemName?: string;
  categoryName?: string;
}): string | null => {
  if (item.image && typeof item.image === 'string') {
    const trimmed = item.image.trim();
    if (
      trimmed.length > 5 &&
      (trimmed.startsWith('http://') ||
        trimmed.startsWith('https://') ||
        trimmed.startsWith('data:image/') ||
        trimmed.startsWith('file://') ||
        trimmed.startsWith('content://') ||
        trimmed.startsWith('/'))
    ) {
      return trimmed;
    }
  }
  return null;
};
