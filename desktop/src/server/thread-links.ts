export async function visibleThreadParents<T extends { id: string; parentId: string | null }>(
  items: T[],
  findVisible: (ids: string[]) => Promise<{ id: string }[]>,
) {
  const onPage = new Set(items.map(({ id }) => id));
  const missing = new Set<string>();
  for (const { parentId } of items) {
    if (parentId && !onPage.has(parentId)) missing.add(parentId);
  }
  const visible = new Set(missing.size ? (await findVisible([...missing])).map(({ id }) => id) : []);
  return items.map((item) => {
    const parentId = item.parentId;
    if (!parentId || onPage.has(parentId)) return item;
    return { ...item, parentId: null, ...(visible.has(parentId) && { parentLinkId: parentId }) };
  });
}
