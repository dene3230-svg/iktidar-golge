import React, { useMemo } from 'react';
import type { AgencyProfile } from '../game/intelligenceData';
import { getIntelligenceEmblem } from '../game/emblemRegistry';
import { OfficialEmblem } from './OfficialEmblem';

interface AgencyEmblemProps {
  profile: AgencyProfile;
  size?: number;
  className?: string;
}

/**
 * Renders the country's real official Intelligence Agency logo (cached in memory via `imageCache.ts`)
 * with an instant procedural institutional SVG crest fallback (MİT, CIA, SVR/FSB, MI6, MOSSAD, BND, DGSE, MSS, VAJA, PSIA, RAW, NIS, GIP, etc.).
 */
export const AgencyEmblem: React.FC<AgencyEmblemProps> = React.memo(
  ({ profile, size = 44, className = '' }) => {
    const spec = useMemo(() => {
      const base = getIntelligenceEmblem(profile.countryId);
      return {
        ...base,
        label: `${profile.agencyFull} (${profile.agencyShort})`,
        shortCode: profile.agencyShort,
        primaryColor: profile.primaryColor,
        accentColor: profile.accentColor,
      };
    }, [
      profile.countryId,
      profile.agencyFull,
      profile.agencyShort,
      profile.primaryColor,
      profile.accentColor,
    ]);

    return (
      <OfficialEmblem
        spec={spec}
        size={size}
        shape="circle"
        showShortCode
        className={className}
      />
    );
  }
);

AgencyEmblem.displayName = 'AgencyEmblem';
