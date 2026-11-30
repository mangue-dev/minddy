import { ListDetailSkeleton } from "@/components/route-skeletons";

export default function LibraryLoading() {
  return <ListDetailSkeleton rows={5} rowClassName="h-10" cards={3} />;
}
