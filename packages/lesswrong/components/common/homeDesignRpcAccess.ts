export function canUseHomeDesignRpc(
  viewerId: string | null | undefined,
  designOwnerId: string | null | undefined,
): boolean {
  return Boolean(viewerId && designOwnerId && viewerId === designOwnerId);
}
