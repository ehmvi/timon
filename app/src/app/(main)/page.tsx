import { HomeSurface } from '@/components/home/home-surface';

export const dynamic = 'force-dynamic';

/**
 * Home: the Basic Home in Basic mode, the Cockpit in Expert.
 *
 * The Cockpit is a board of widgets the user rearranges; its whole layout
 * (rail, order, height) lives client-side in `CockpitBoard`, which persists
 * it in the local database, per user and per view. The page is only a frame.
 */
export default function HomePage() {
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      <HomeSurface />
    </div>
  );
}
