import { OptionalTerms } from '../app/terms.tsx';
import { GrammarPage } from './GrammarPage.tsx';

/** The /grammar route (lazy: React Flow and ELK load only here). Public, no sign-in needed. */
export function GrammarRoute() {
  return (
    <OptionalTerms>
      <GrammarPage />
    </OptionalTerms>
  );
}
