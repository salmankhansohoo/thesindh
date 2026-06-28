import PublicListingCard from '@/components/Public/PublicListingCard';
import type { ListItemBase } from '@/components/Public/PublicContentList';

export default function GeographyListItem({
  item,
  columns,
}: {
  item: ListItemBase;
  columns: 3 | 4 | 5 | 6;
}) {
  return (
    <PublicListingCard
      href={route('public.collection.show', { collection: 'geography', identifier: item.slug })}
      item={item}
      columns={columns}
      accent="geography"
    />
  );
}

