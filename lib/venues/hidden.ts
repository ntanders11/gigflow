// A venue account marked `hidden` is invisible to everyone except its own
// owner and (optionally) one named person (`visible_to_user_id`). Used for the
// owner's test venue so it never looks like a real venue to other users.
export type HideableVenueProfile = {
  hidden?: boolean | null;
  user_id?: string | null;
  visible_to_user_id?: string | null;
};

export function canViewVenueProfile(
  profile: HideableVenueProfile,
  viewerId: string | null | undefined
): boolean {
  if (!profile.hidden) return true;
  if (!viewerId) return false;
  return viewerId === profile.user_id || viewerId === profile.visible_to_user_id;
}
