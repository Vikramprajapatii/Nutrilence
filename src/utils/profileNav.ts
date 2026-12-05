/**
 * Cross-page handoff for the "Back to Profile" navigation.
 *
 * An information page sets a pending flag right before routing to the Profile
 * (Settings) page; the Profile page reads it on mount and scrolls to its
 * navigation-links section. A module-level flag (never persisted) keeps this
 * purely transient UI intent.
 */

/** DOM id of the navigation-links section at the bottom of the Profile page. */
export const PROFILE_LINKS_SECTION_ID = 'profile-navigation-links';

let pendingProfileLinksScroll = false;

/** Request that the next Profile page visit scroll to the links section. */
export function requestProfileLinksScroll(): void {
  pendingProfileLinksScroll = true;
}

/** True while a scroll has been requested and not yet fulfilled. */
export function isProfileLinksScrollPending(): boolean {
  return pendingProfileLinksScroll;
}

/** Clear the pending request once the scroll has been performed. */
export function clearProfileLinksScroll(): void {
  pendingProfileLinksScroll = false;
}
