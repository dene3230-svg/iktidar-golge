import React, { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Crown,
  Gavel,
  Handshake,
  Lock,
  Scale,
  ScrollText,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import type { EconomyStore } from '../game/economyStore';
import { type IdeologyBlocDef } from '../game/ideologyData';
import type { IdeologyStore } from '../game/ideologyStore';
import {
  LAW_CATEGORIES,
  type ConstitutionalArticleDef,
  type LawCategoryId,
  type LawDef,
} from '../game/lawData';
import type { LegislationStore } from '../game/legislationStore';
import { PartyLogoBadge } from './PartyLogoBadge';

interface ConstitutionLawsSectionProps {
  mode: 'constitution' | 'laws';
  economyStore: EconomyStore;
  legislationStore: LegislationStore;
  ideologyStore: IdeologyStore;
  onFeedback: (message: string, tone?: 'success' | 'warning') => void;
}

type LawScopeFilter = 'all' | 'general' | 'exclusive';

export const ConstitutionLawsSection: React.FC<ConstitutionLawsSectionProps> = React.memo(
  ({ mode, economyStore, legislationStore, ideologyStore, onFeedback }) => {
    const legSnap = useSyncExternalStore(
      legislationStore.subscribe,
      legislationStore.getSnapshot
    );
    const ideoSnap = useSyncExternalStore(ideologyStore.subscribe, ideologyStore.getSnapshot);
    const econSnap = useSyncExternalStore(economyStore.subscribe, economyStore.getSnapshot);

    // Constitutional amendment UI state
    const [expandedArticleId, setExpandedArticleId] = useState<string | null>(null);
    const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
    const [negotiatedPartyIds, setNegotiatedPartyIds] = useState<string[]>([]);

    // Laws filter & inline revise UI state
    const [lawScope, setLawScope] = useState<LawScopeFilter>('all');
    const [selectedCategory, setSelectedCategory] = useState<'all' | LawCategoryId>('all');
    const [revisingLawId, setRevisingLawId] = useState<string | null>(null);
    const [lawNegotiatedPartyIds, setLawNegotiatedPartyIds] = useState<string[]>([]);

    // Reset local drawers when player switches country
    useEffect(() => {
      setExpandedArticleId(null);
      setSelectedOptions({});
      setNegotiatedPartyIds([]);
      setLawScope('all');
      setSelectedCategory('all');
      setRevisingLawId(null);
      setLawNegotiatedPartyIds([]);
    }, [legSnap.countryId]);

    const availablePP = Math.floor(econSnap.politicalPower);

    const toggleNegotiationParty = (partyId: string, isLawPanel = false) => {
      const setter = isLawPanel ? setLawNegotiatedPartyIds : setNegotiatedPartyIds;
      setter((prev) =>
        prev.includes(partyId) ? prev.filter((id) => id !== partyId) : [...prev, partyId]
      );
    };

    const handleToggleAmendPanel = (article: ConstitutionalArticleDef) => {
      if (article.immutable) return;
      if (expandedArticleId === article.id) {
        setExpandedArticleId(null);
        setNegotiatedPartyIds([]);
        return;
      }
      const currentId = legSnap.articleSelections[article.id] ?? article.defaultOptionId;
      const firstAlternative = article.options.find((o) => o.id !== currentId);
      if (firstAlternative) {
        setSelectedOptions((prev) => ({
          ...prev,
          [article.id]:
            prev[article.id] && prev[article.id] !== currentId
              ? prev[article.id]
              : firstAlternative.id,
        }));
      }
      setNegotiatedPartyIds([]);
      setExpandedArticleId(article.id);
    };

    const handleSubmitAmendment = (article: ConstitutionalArticleDef) => {
      const targetOptionId = selectedOptions[article.id];
      if (!targetOptionId) return;
      const targetOpt = article.options.find((o) => o.id === targetOptionId);
      const res = legislationStore.amendConstitution(
        article.id,
        targetOptionId,
        negotiatedPartyIds
      );
      if (res.ok) {
        const modeLabel =
          res.passageMode === 'direct'
            ? `Doğrudan Meclis Kabulü (${res.totalVotes} Oy)`
            : `Halkoylaması ile Kabul (${res.totalVotes} Oy)`;
        onFeedback(
          `${article.articleNumber} değiştirildi: "${targetOpt?.name ?? ''}" — ${modeLabel}.`,
          'success'
        );
        setExpandedArticleId(null);
        setNegotiatedPartyIds([]);
      } else if (res.reason === 'insufficient-seats') {
        onFeedback(
          `Anayasa değişikliği için ${res.missingSeats} milletvekili oyu daha gerekiyor (en az ${legSnap.referendumThreshold} oy).`,
          'warning'
        );
      } else if (res.reason === 'insufficient-pp') {
        onFeedback(`Yetersiz Politik Puan: ${res.missingPP} PP daha gerekiyor.`, 'warning');
      }
    };

    const handleEnactLaw = (law: LawDef) => {
      const res = legislationStore.enactLaw(law.id, lawNegotiatedPartyIds);
      if (res.ok) {
        const bonusNote = res.instantTreasuryGranted
          ? ` (+$${res.instantTreasuryGranted}M anlık Hazine geliri eklendi!)`
          : '';
        onFeedback(
          `"${law.name}" Meclis’ten geçti (${res.totalVotes} Oy) ve yürürlüğe girdi.${bonusNote}`,
          'success'
        );
        setRevisingLawId(null);
        setLawNegotiatedPartyIds([]);
      } else if (res.reason === 'locked-by-ideology') {
        const reqBloc = ideoSnap.blocs.find((b) => b.id === res.requiredBlocId);
        onFeedback(
          `Bu özel yasa yalnızca "${reqBloc?.partyName ?? 'ilgili parti'}" iktidardayken çıkarılabilir.`,
          'warning'
        );
      } else if (res.reason === 'insufficient-seats') {
        onFeedback(
          `Yasa için ${res.missingSeats} oy daha gerekiyor (Basit çoğunluk: ${legSnap.simpleMajority}).`,
          'warning'
        );
      } else if (res.reason === 'insufficient-pp') {
        onFeedback(`"${law.name}" için ${res.missingPP} Politik Puan daha gerekiyor.`, 'warning');
      }
    };

    const handleRepealLaw = (law: LawDef) => {
      const res = legislationStore.repealLaw(law.id, lawNegotiatedPartyIds);
      if (res.ok) {
        onFeedback(
          `"${law.name}" Meclis oylamasıyla (${res.totalVotes} Oy) yürürlükten kaldırıldı.`,
          'success'
        );
        setRevisingLawId(null);
        setLawNegotiatedPartyIds([]);
      } else if (res.reason === 'insufficient-seats') {
        onFeedback(`Kaldırma oylaması için ${res.missingSeats} oy daha gerekiyor.`, 'warning');
      } else if (res.reason === 'insufficient-pp') {
        onFeedback(
          `Yasayı kaldırmak için ${res.missingPP} Politik Puan daha gerekiyor.`,
          'warning'
        );
      }
    };

    const lawVoteEval = useMemo(
      () => legislationStore.evaluateCoalitionVote(lawNegotiatedPartyIds),
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [legislationStore, legSnap, lawNegotiatedPartyIds]
    );

    const constVoteEval = useMemo(
      () => legislationStore.evaluateCoalitionVote(negotiatedPartyIds),
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [legislationStore, legSnap, negotiatedPartyIds]
    );

    // =========================================================================
    // MODE 1: CONSTITUTION ARTICLES & AMENDMENT MECHANICS
    // =========================================================================
    if (mode === 'constitution') {
      const { catalog } = legSnap;
      const rulingPct = Math.min(
        100,
        (legSnap.effectiveRulingSeats / Math.max(1, legSnap.totalSeats)) * 100
      );
      const refMarkPct = (legSnap.referendumThreshold / Math.max(1, legSnap.totalSeats)) * 100;
      const directMarkPct = (legSnap.directThreshold / Math.max(1, legSnap.totalSeats)) * 100;

      return (
        <section data-testid="constitution-articles-section" className="space-y-3">
          {/* Constitution Title & TBMM Quorum Summary Banner */}
          <div className="rounded-lg border border-amber-400/25 bg-gradient-to-br from-[#0c172c] to-[#070f1f] p-3">
            <div className="flex flex-wrap items-start justify-between gap-2.5">
              <div className="flex min-w-0 items-start gap-2.5">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-400/30 bg-amber-500/12 text-amber-300">
                  <Scale className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-[13px] font-bold tracking-wide text-slate-100">
                    {catalog.constitutionTitle}
                  </h3>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-400">
                    {catalog.constitutionSubtitle}
                  </p>
                </div>
              </div>

              {legSnap.amendmentsCount > 0 && (
                <span className="shrink-0 rounded border border-sky-400/35 bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold text-sky-200">
                  {legSnap.amendmentsCount} Anayasa Reformu Aktif
                </span>
              )}
            </div>

            {/* TBMM Constitutional Amendment Rules Strip */}
            <div className="mt-3 grid grid-cols-3 gap-2 rounded-md border border-slate-400/15 bg-slate-950/65 px-2.5 py-2 text-[10.5px]">
              <div>
                <div className="text-slate-400">Mevcut İktidar Oyu</div>
                <div className="font-mono-num mt-0.5 font-bold text-sky-300">
                  {legSnap.effectiveRulingSeats} / {legSnap.totalSeats}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Halkoylaması (3/5)</div>
                <div className="font-mono-num mt-0.5 font-bold text-amber-300">
                  {legSnap.referendumThreshold} Oy
                </div>
              </div>
              <div>
                <div className="text-slate-400">Doğrudan Kabul (2/3)</div>
                <div className="font-mono-num mt-0.5 font-bold text-emerald-300">
                  {legSnap.directThreshold} Oy
                </div>
              </div>
            </div>
          </div>

          {/* Constitutional Articles List */}
          <div className="space-y-2.5">
            {catalog.articles.map((article) => {
              const currentOptId =
                legSnap.articleSelections[article.id] ?? article.defaultOptionId;
              const currentOpt =
                article.options.find((o) => o.id === currentOptId) ?? article.options[0];
              const isAmended = currentOptId !== article.defaultOptionId;
              const isExpanded = expandedArticleId === article.id;

              const chosenOptId = selectedOptions[article.id];
              const chosenOpt = article.options.find((o) => o.id === chosenOptId) ?? null;

              const totalVotePct = Math.min(
                100,
                (constVoteEval.totalVotes / Math.max(1, legSnap.totalSeats)) * 100
              );
              const extraVotePct = Math.max(0, totalVotePct - rulingPct);
              const totalPpCost = (chosenOpt?.ppCost ?? 0) + constVoteEval.negotiationPpCost;
              const missingSeats = Math.max(
                0,
                legSnap.referendumThreshold - constVoteEval.totalVotes
              );
              const missingPP = Math.max(0, totalPpCost - availablePP);
              const canSubmit =
                Boolean(chosenOpt) &&
                chosenOpt?.id !== currentOptId &&
                constVoteEval.meetsReferendum &&
                missingPP === 0;

              return (
                <article
                  key={article.id}
                  data-article-id={article.id}
                  data-immutable={String(article.immutable)}
                  className={`rounded-lg border transition-colors ${
                    article.immutable
                      ? 'border-amber-400/25 bg-[#091224]/85'
                      : isExpanded
                        ? 'border-sky-400/45 bg-[#0a162c]/95'
                        : 'border-slate-400/18 bg-[#060d1b]/80'
                  }`}
                >
                  {/* Article Header & Active Provision */}
                  <div className="p-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wide ${
                              article.immutable
                                ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/35'
                                : 'bg-sky-500/18 text-sky-200 ring-1 ring-sky-400/30'
                            }`}
                          >
                            {article.articleNumber}
                          </span>
                          <h4 className="text-xs font-bold text-slate-100">{article.title}</h4>
                        </div>
                      </div>

                      {article.immutable ? (
                        <span
                          data-testid="immutable-badge"
                          className="inline-flex shrink-0 items-center gap-1 rounded border border-amber-400/35 bg-amber-500/12 px-2 py-0.5 text-[10px] font-semibold text-amber-200"
                        >
                          <Lock className="h-3 w-3" aria-hidden="true" />
                          Değiştirilemez (Md. 4)
                        </span>
                      ) : (
                        <div className="flex shrink-0 items-center gap-1.5">
                          {isAmended && (
                            <span className="rounded border border-emerald-400/35 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                              Değiştirildi
                            </span>
                          )}
                          <button
                            type="button"
                            data-open-amend={article.id}
                            aria-expanded={isExpanded}
                            onClick={() => handleToggleAmendPanel(article)}
                            className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                              isExpanded
                                ? 'border-sky-400/50 bg-sky-500/22 text-sky-100'
                                : 'border-slate-400/25 bg-slate-900/90 text-slate-200 hover:border-sky-400/45 hover:bg-sky-500/15 hover:text-sky-100'
                            }`}
                          >
                            <Gavel className="h-3 w-3" aria-hidden="true" />
                            <span>{isExpanded ? 'Kapat' : 'Değişiklik Teklif Et'}</span>
                            {isExpanded ? (
                              <ChevronUp className="h-3 w-3" aria-hidden="true" />
                            ) : (
                              <ChevronDown className="h-3 w-3" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Active Constitutional Provision */}
                    <div className="mt-2 rounded-md border border-slate-400/12 bg-slate-950/60 px-2.5 py-2">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                          <ShieldCheck
                            className={`h-3.5 w-3.5 shrink-0 ${
                              article.immutable ? 'text-amber-300' : 'text-emerald-400'
                            }`}
                            aria-hidden="true"
                          />
                          <span>{currentOpt.name}</span>
                        </div>
                        <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[9.5px] font-bold text-emerald-300">
                          Yürürlükte
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                        {currentOpt.summary}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {currentOpt.effects.map((eff, i) => (
                          <span
                            key={`${article.id}-curr-${i}`}
                            className={`font-mono-num inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                              eff.kind === 'positive'
                                ? 'border-emerald-400/30 bg-emerald-500/14 text-emerald-300'
                                : 'border-rose-400/30 bg-rose-500/14 text-rose-300'
                            }`}
                          >
                            {eff.label}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Expanded Inline Constitutional Amendment & TBMM Coalition Negotiation Drawer */}
                  {isExpanded && !article.immutable && (
                    <div
                      data-testid={`amend-panel-${article.id}`}
                      className="space-y-3 border-t border-sky-400/20 bg-[#071022]/95 p-3"
                    >
                      {/* Step 1: Select Alternative Provision */}
                      <div>
                        <div className="mb-1.5 text-[10.5px] font-semibold tracking-wide text-sky-300">
                          1. Anayasa Değişikliği Teklifi Seçin
                        </div>
                        <div className="space-y-1.5">
                          {article.options
                            .filter((opt) => opt.id !== currentOptId)
                            .map((opt) => {
                              const isPicked = chosenOptId === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  data-amend-option={opt.id}
                                  aria-pressed={isPicked}
                                  onClick={() =>
                                    setSelectedOptions((prev) => ({
                                      ...prev,
                                      [article.id]: opt.id,
                                    }))
                                  }
                                  className={`block w-full cursor-pointer rounded-md border px-2.5 py-2 text-left transition-colors ${
                                    isPicked
                                      ? 'border-sky-400/60 bg-sky-500/16'
                                      : 'border-slate-400/15 bg-slate-950/60 hover:border-slate-400/35'
                                  }`}
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <span className="text-xs font-bold text-slate-100">
                                      {opt.name}
                                    </span>
                                    <span className="font-mono-num shrink-0 rounded border border-purple-400/35 bg-purple-500/15 px-1.5 py-0.5 text-[10px] font-bold text-purple-200">
                                      {opt.ppCost} PP
                                    </span>
                                  </div>
                                  <p className="mt-1 text-[11px] leading-snug text-slate-400">
                                    {opt.summary}
                                  </p>
                                  <div className="mt-1.5 flex flex-wrap gap-1">
                                    {opt.effects.map((eff, idx) => (
                                      <span
                                        key={`${opt.id}-eff-${idx}`}
                                        className={`font-mono-num inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                                          eff.kind === 'positive'
                                            ? 'border-emerald-400/30 bg-emerald-500/14 text-emerald-300'
                                            : 'border-rose-400/30 bg-rose-500/14 text-rose-300'
                                        }`}
                                      >
                                        {eff.label}
                                      </span>
                                    ))}
                                  </div>
                                </button>
                              );
                            })}
                        </div>
                      </div>

                      {/* Step 2: TBMM Vote Threshold Meter & Coalition Negotiation */}
                      <div className="rounded-md border border-slate-400/18 bg-slate-950/75 p-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-[10.5px] font-semibold text-slate-200">
                            <Handshake className="h-3.5 w-3.5 text-purple-300" aria-hidden="true" />
                            <span>2. Meclis Çoğunluğu &amp; Muhalefetle Müzakere</span>
                          </div>
                          <span
                            data-testid="amendment-vote-status"
                            className={`font-mono-num rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              constVoteEval.meetsDirect
                                ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40'
                                : constVoteEval.meetsReferendum
                                  ? 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/40'
                                  : 'bg-rose-500/18 text-rose-300 ring-1 ring-rose-400/35'
                            }`}
                          >
                            {constVoteEval.totalVotes} / {legSnap.totalSeats} Oy ·{' '}
                            {constVoteEval.meetsDirect
                              ? 'Doğrudan Kabul (2/3)'
                              : constVoteEval.meetsReferendum
                                ? 'Halkoylaması (3/5)'
                                : `${missingSeats} Oy Eksik`}
                          </span>
                        </div>

                        {/* Visual Seat Threshold Bar */}
                        <div className="relative mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                          <div
                            className="absolute inset-y-0 left-0 bg-sky-500 transition-all"
                            style={{ width: `${rulingPct}%` }}
                          />
                          {extraVotePct > 0 && (
                            <div
                              className="absolute inset-y-0 bg-purple-400 transition-all"
                              style={{ left: `${rulingPct}%`, width: `${extraVotePct}%` }}
                            />
                          )}
                          <div
                            title={`Halkoylaması Eşiği: ${legSnap.referendumThreshold} Oy`}
                            className="absolute inset-y-0 w-0.5 bg-amber-300"
                            style={{ left: `${refMarkPct}%` }}
                          />
                          <div
                            title={`Doğrudan Kabul Eşiği: ${legSnap.directThreshold} Oy`}
                            className="absolute inset-y-0 w-0.5 bg-emerald-300"
                            style={{ left: `${directMarkPct}%` }}
                          />
                        </div>

                        <div className="mt-1 flex items-center justify-between text-[9.5px] text-slate-400">
                          <span>İktidar: {legSnap.effectiveRulingSeats}</span>
                          <span className="text-amber-300">
                            3/5 Eşik: {legSnap.referendumThreshold}
                          </span>
                          <span className="text-emerald-300">
                            2/3 Eşik: {legSnap.directThreshold}
                          </span>
                        </div>

                        {/* Negotiable Opposition Parties with Official Logos */}
                        {legSnap.negotiableParties.length > 0 && (
                          <div className="mt-2.5">
                            <div className="mb-1.5 text-[10px] text-slate-400">
                              Eksik oyları tamamlamak için muhalefet partileriyle Politik Puan
                              karşılığı uzlaşın:
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {legSnap.negotiableParties.map((offer) => {
                                const selected = negotiatedPartyIds.includes(offer.partyId);
                                return (
                                  <button
                                    key={offer.partyId}
                                    type="button"
                                    data-negotiate-party={offer.partyId}
                                    aria-pressed={selected}
                                    onClick={() => toggleNegotiationParty(offer.partyId, false)}
                                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 text-[10.5px] font-semibold transition-colors ${
                                      selected
                                        ? 'border-purple-400/60 bg-purple-500/22 text-purple-100'
                                        : 'border-slate-400/20 bg-slate-900/80 text-slate-300 hover:border-slate-400/45 hover:text-white'
                                    }`}
                                  >
                                    <PartyLogoBadge partyId={offer.partyId} size="xs" />
                                    <span>{offer.shortName}</span>
                                    <span className="font-mono-num text-emerald-300">
                                      +{offer.seats} Oy
                                    </span>
                                    <span className="font-mono-num text-purple-300">
                                      · {offer.ppCost} PP
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Step 3: Final Cost Breakdown & Submit Action */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                        <div className="font-mono-num text-[11px] text-slate-300">
                          Maliyet:{' '}
                          <span className="font-bold text-purple-300">{totalPpCost} PP</span>
                          {constVoteEval.negotiationPpCost > 0 && (
                            <span className="text-slate-400">
                              {' '}
                              ({chosenOpt?.ppCost ?? 0} + {constVoteEval.negotiationPpCost} Müzakere)
                            </span>
                          )}
                          <span className="text-slate-500"> · </span>
                          <span className="text-slate-400">Mevcut: {availablePP} PP</span>
                        </div>

                        <button
                          type="button"
                          data-submit-amendment={article.id}
                          disabled={!canSubmit}
                          onClick={() => handleSubmitAmendment(article)}
                          className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-bold transition-colors ${
                            canSubmit
                              ? constVoteEval.meetsDirect
                                ? 'cursor-pointer border-emerald-400/55 bg-emerald-500/25 text-emerald-100 hover:bg-emerald-500/35'
                                : 'cursor-pointer border-amber-400/55 bg-amber-500/25 text-amber-100 hover:bg-amber-500/35'
                              : 'cursor-not-allowed border-slate-600/40 bg-slate-900/70 text-slate-500'
                          }`}
                        >
                          <Gavel className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {!constVoteEval.meetsReferendum
                              ? `${missingSeats} Oy Eksik — Müzakere Et`
                              : missingPP > 0
                                ? `${missingPP} PP Eksik`
                                : constVoteEval.meetsDirect
                                  ? `Doğrudan Kabul Et (${totalPpCost} PP)`
                                  : `Halkoylamasıyla Kabul Et (${totalPpCost} PP)`}
                          </span>
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      );
    }

    // =========================================================================
    // MODE 2: A) GENERAL NATIONAL LAWS & B) PARTY/IDEOLOGY-EXCLUSIVE LAWS
    // =========================================================================
    const activeCatMeta =
      selectedCategory === 'all'
        ? null
        : LAW_CATEGORIES.find((c) => c.id === selectedCategory) ?? null;

    const visibleCategories =
      selectedCategory === 'all'
        ? LAW_CATEGORIES
        : LAW_CATEGORIES.filter((c) => c.id === selectedCategory);

    const needsCoalitionForLaws = legSnap.effectiveRulingSeats < legSnap.simpleMajority;

    // Order party-exclusive groups so the CURRENT RULING PARTY appears FIRST!
    const orderedBlocs: IdeologyBlocDef[] = useMemo(() => {
      return [...ideoSnap.blocs].sort((a, b) => {
        if (a.id === ideoSnap.rulingBlocId) return -1;
        if (b.id === ideoSnap.rulingBlocId) return 1;
        return 0;
      });
    }, [ideoSnap.blocs, ideoSnap.rulingBlocId]);

    const totalAllLaws =
      legSnap.catalog.laws.length + legSnap.catalog.exclusiveLaws.length;

    return (
      <section data-testid="laws-catalog-section" className="space-y-4">
        {/* Laws Header & TBMM Simple Majority Readout */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-400/18 bg-[#071123]/85 px-3 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sky-400/25 bg-sky-500/12 text-sky-300">
              <ScrollText className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-[13px] font-bold tracking-wide text-slate-100">
                Ulusal Yasalar &amp; Partiye Özel Yasa Teklifleri
              </h3>
              <p className="text-[11px] text-slate-400">
                Basit Çoğunluk:{' '}
                <span className="font-mono-num font-semibold text-slate-200">
                  {legSnap.simpleMajority} Oy
                </span>{' '}
                · İktidar:{' '}
                <span
                  className={`font-mono-num font-semibold ${
                    lawVoteEval.meetsSimpleMajority ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {lawVoteEval.totalVotes} Oy {lawVoteEval.meetsSimpleMajority ? '✓' : '✗'}
                </span>
              </p>
            </div>
          </div>

          <span className="font-mono-num shrink-0 rounded border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 text-[10.5px] font-bold text-emerald-300">
            {legSnap.activeLawsCount} / {totalAllLaws} Yürürlükte
          </span>
        </div>

        {/* Clear A / B Scope Switcher */}
        <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-slate-400/15 bg-slate-950/75 p-1">
          <button
            type="button"
            data-law-scope="all"
            onClick={() => setLawScope('all')}
            className={`cursor-pointer rounded-md px-2 py-1.5 text-[11px] font-semibold transition-colors ${
              lawScope === 'all'
                ? 'bg-sky-500/22 text-sky-100 ring-1 ring-sky-400/45'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Tümü ({totalAllLaws})
          </button>
          <button
            type="button"
            data-law-scope="general"
            onClick={() => setLawScope('general')}
            className={`cursor-pointer rounded-md px-2 py-1.5 text-[11px] font-semibold transition-colors ${
              lawScope === 'general'
                ? 'bg-sky-500/22 text-sky-100 ring-1 ring-sky-400/45'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            A) Genel Ulusal ({legSnap.catalog.laws.length})
          </button>
          <button
            type="button"
            data-law-scope="exclusive"
            onClick={() => setLawScope('exclusive')}
            className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] font-semibold transition-colors ${
              lawScope === 'exclusive'
                ? 'bg-amber-500/22 text-amber-100 ring-1 ring-amber-400/45'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            <PartyLogoBadge
              partyId={ideoSnap.rulingBloc.logoId}
              customName={ideoSnap.rulingBloc.partyName}
              customColor={ideoSnap.rulingBloc.color}
              size="xs"
            />
            <span className="truncate">
              B) Partiye Özel ({legSnap.catalog.exclusiveLaws.length})
            </span>
          </button>
        </div>

        {/* Optional Coalition Support Strip when ruling bloc falls below 301 seats */}
        {needsCoalitionForLaws && (
          <div className="rounded-lg border border-amber-400/30 bg-amber-500/10 p-2.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
              <span className="font-semibold text-amber-200">
                İktidar {legSnap.simpleMajority} çoğunluğunun altında (
                {legSnap.effectiveRulingSeats} Oy) — Yasa çıkarmak için destek seçin:
              </span>
              <span className="font-mono-num font-bold text-amber-100">
                {lawVoteEval.totalVotes} / {legSnap.simpleMajority} Oy
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {legSnap.negotiableParties.map((offer) => {
                const picked = lawNegotiatedPartyIds.includes(offer.partyId);
                return (
                  <button
                    key={offer.partyId}
                    type="button"
                    data-law-negotiate-party={offer.partyId}
                    onClick={() => toggleNegotiationParty(offer.partyId, true)}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                      picked
                        ? 'border-purple-400/60 bg-purple-500/25 text-purple-100'
                        : 'border-slate-400/20 bg-slate-950/75 text-slate-300 hover:border-slate-400/40'
                    }`}
                  >
                    <PartyLogoBadge partyId={offer.partyId} size="xs" />
                    <span>{offer.shortName}</span>
                    <span className="font-mono-num text-emerald-300">+{offer.seats}</span>
                    <span className="font-mono-num text-purple-300">· {offer.ppCost} PP</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* SECTION B: PARTY / IDEOLOGY-EXCLUSIVE LAWS (WITH REAL PARTY LOGOS) */}
        {/* ================================================================= */}
        {(lawScope === 'all' || lawScope === 'exclusive') && (
          <div data-testid="party-exclusive-laws-section" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/25 pb-1.5">
              <div className="flex items-center gap-2">
                <PartyLogoBadge
                  partyId={ideoSnap.rulingBloc.logoId}
                  secondaryPartyId={ideoSnap.rulingBloc.secondaryLogoId}
                  customName={ideoSnap.rulingBloc.partyName}
                  customColor={ideoSnap.rulingBloc.color}
                  size="sm"
                />
                <div>
                  <h4 className="font-display text-xs font-bold tracking-wide text-amber-200">
                    B) İktidardaki Partiye / İdeolojiye Özel Yasa Teklifleri
                  </h4>
                  <p className="text-[10.5px] text-slate-400">
                    Aktif iktidar ({ideoSnap.rulingBloc.partyName}) kendi 3 özel yasasını çıkarabilir;
                    önceki iktidarların yürürlükteki yasalarını kaldırabilir.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              {orderedBlocs.map((bloc) => {
                const isRulingBloc = bloc.id === ideoSnap.rulingBlocId;
                const blocLaws = legSnap.catalog.exclusiveLaws.filter(
                  (l) => l.exclusiveBlocId === bloc.id
                );
                if (blocLaws.length === 0) return null;

                return (
                  <div
                    key={bloc.id}
                    data-exclusive-bloc-group={bloc.id}
                    data-unlocked={String(isRulingBloc)}
                    className={`space-y-2 rounded-lg border p-2.5 ${
                      isRulingBloc
                        ? 'border-amber-400/35 bg-[#0a1529]/90'
                        : 'border-slate-500/20 bg-[#050b17]/75'
                    }`}
                  >
                    {/* Party Bloc Group Header with Official Logo */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                      <div className="flex min-w-0 items-center gap-2">
                        <PartyLogoBadge
                          partyId={bloc.logoId}
                          secondaryPartyId={bloc.secondaryLogoId}
                          customName={bloc.partyName}
                          customColor={bloc.color}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-slate-100">
                            {bloc.partyName} — Özel Yasaları
                          </div>
                          <div className="truncate text-[10px] text-slate-400">
                            {bloc.ideologyLabel}
                          </div>
                        </div>
                      </div>

                      {isRulingBloc ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                          <Crown className="h-3 w-3" aria-hidden="true" />
                          İktidarda · Erişilebilir
                        </span>
                      ) : (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded border border-slate-500/30 bg-slate-900/90 px-2 py-0.5 text-[10px] font-semibold text-slate-400">
                          <Lock className="h-3 w-3" aria-hidden="true" />
                          Kilitli ({bloc.shortName} İktidarı Gerekir)
                        </span>
                      )}
                    </div>

                    {/* 3 Exclusive Law Cards */}
                    <div className="space-y-2">
                      {blocLaws.map((law) => {
                        const isActive = Boolean(legSnap.activeLaws[law.id]);
                        const enactCost = law.ppCost + lawVoteEval.negotiationPpCost;
                        const repealCost = law.repealPpCost + lawVoteEval.negotiationPpCost;
                        const enactMissingPP = Math.max(0, enactCost - availablePP);
                        const repealMissingPP = Math.max(0, repealCost - availablePP);
                        const canEnact =
                          isRulingBloc && lawVoteEval.meetsSimpleMajority && enactMissingPP === 0;
                        const canRepeal =
                          lawVoteEval.meetsSimpleMajority && repealMissingPP === 0;

                        return (
                          <article
                            key={law.id}
                            data-law-id={law.id}
                            data-law-active={String(isActive)}
                            data-exclusive-bloc={bloc.id}
                            className={`rounded-md border p-2.5 transition-colors ${
                              isActive
                                ? 'border-emerald-400/35 bg-[#071824]/95'
                                : isRulingBloc
                                  ? 'border-slate-400/20 bg-[#060f20]/90'
                                  : 'border-slate-700/30 bg-slate-950/60 opacity-85'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <PartyLogoBadge
                                  partyId={bloc.logoId}
                                  customName={bloc.partyName}
                                  customColor={bloc.color}
                                  size="xs"
                                />
                                <span
                                  className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[9.5px] font-bold ${
                                    isActive
                                      ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/35'
                                      : isRulingBloc
                                        ? 'bg-amber-500/15 text-amber-200 ring-1 ring-amber-400/30'
                                        : 'bg-slate-800/90 text-slate-400 ring-1 ring-slate-600/35'
                                  }`}
                                >
                                  {isActive ? (
                                    <>
                                      <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" />
                                      Yürürlükte
                                    </>
                                  ) : isRulingBloc ? (
                                    'Özel Teklif'
                                  ) : (
                                    <>
                                      <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                                      Kilitli
                                    </>
                                  )}
                                </span>
                                <span className="text-[10px] text-slate-400">
                                  {law.statuteCode}
                                </span>
                              </div>
                            </div>

                            <h5 className="mt-1.5 text-xs font-bold text-slate-100">{law.name}</h5>
                            <p className="mt-0.5 text-[11px] leading-snug text-slate-400">
                              {law.description}
                            </p>

                            <div className="mt-2 flex flex-wrap gap-1">
                              {law.effects.map((eff, i) => (
                                <span
                                  key={`${law.id}-eff-${i}`}
                                  className={`font-mono-num inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                                    eff.kind === 'positive'
                                      ? 'border-emerald-400/30 bg-emerald-500/14 text-emerald-300'
                                      : 'border-rose-400/30 bg-rose-500/14 text-rose-300'
                                  }`}
                                >
                                  {eff.label}
                                </span>
                              ))}
                            </div>

                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-400/12 pt-2">
                              <div className="font-mono-num flex items-center gap-1.5 text-[10.5px]">
                                <span className="rounded border border-purple-400/30 bg-purple-500/14 px-1.5 py-0.5 font-bold text-purple-200">
                                  {isActive ? `Kaldır: ${repealCost} PP` : `${enactCost} PP`}
                                </span>
                                <span className="inline-flex items-center gap-1 rounded border border-sky-400/25 bg-sky-500/12 px-1.5 py-0.5 font-semibold text-sky-200">
                                  <Users className="h-3 w-3" aria-hidden="true" />
                                  {legSnap.simpleMajority} Oy
                                </span>
                              </div>

                              {isActive ? (
                                <button
                                  type="button"
                                  data-repeal-law={law.id}
                                  disabled={!canRepeal}
                                  onClick={() => handleRepealLaw(law)}
                                  className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                    canRepeal
                                      ? 'cursor-pointer border-rose-400/45 bg-rose-500/16 text-rose-200 hover:bg-rose-500/28'
                                      : 'cursor-not-allowed border-slate-600/40 bg-slate-900/70 text-slate-500'
                                  }`}
                                >
                                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                                  <span>
                                    {!lawVoteEval.meetsSimpleMajority
                                      ? 'Oy Yetersiz'
                                      : repealMissingPP > 0
                                        ? `${repealMissingPP} PP Eksik`
                                        : 'Yürürlükten Kaldır'}
                                  </span>
                                </button>
                              ) : isRulingBloc ? (
                                <button
                                  type="button"
                                  data-enact-law={law.id}
                                  disabled={!canEnact}
                                  onClick={() => handleEnactLaw(law)}
                                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                                    canEnact
                                      ? 'cursor-pointer border-emerald-400/50 bg-emerald-500/22 text-emerald-100 hover:bg-emerald-500/35'
                                      : 'cursor-not-allowed border-slate-600/40 bg-slate-900/70 text-slate-500'
                                  }`}
                                >
                                  <Gavel className="h-3 w-3" aria-hidden="true" />
                                  <span>
                                    {!lawVoteEval.meetsSimpleMajority
                                      ? 'Oy Yetersiz'
                                      : enactMissingPP > 0
                                        ? `${enactMissingPP} PP Eksik`
                                        : 'Meclise Sun & Yasalaştır'}
                                  </span>
                                </button>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-md border border-slate-700/50 bg-slate-900/80 px-2.5 py-1 text-[10.5px] font-semibold text-slate-500">
                                  <Lock className="h-3 w-3" aria-hidden="true" />
                                  {bloc.shortName} İktidarı Gerekir
                                </span>
                              )}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* SECTION A: GENERAL NATIONAL LAWS (ALL PARTIES CAN USE)            */}
        {/* ================================================================= */}
        {(lawScope === 'all' || lawScope === 'general') && (
          <div data-testid="general-national-laws-section" className="space-y-3">
            <div className="border-b border-sky-400/25 pb-1.5">
              <h4 className="font-display text-xs font-bold tracking-wide text-sky-200">
                A) Tüm Partilerin Kullanabileceği Genel Ulusal Yasalar
              </h4>
              <p className="text-[10.5px] text-slate-400">
                Göç/Sınır (6458), Askerlik (7179), Siber Güvenlik, Stratejik Madenler, Enerji ve
                temel ekonomi mevzuatı.
              </p>
            </div>

            {/* 5-Category Filter Bar */}
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                data-law-category="all"
                onClick={() => setSelectedCategory('all')}
                className={`cursor-pointer rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  selectedCategory === 'all'
                    ? 'border-sky-400/50 bg-sky-500/22 text-sky-100'
                    : 'border-slate-400/18 bg-slate-950/70 text-slate-400 hover:border-slate-400/35 hover:text-slate-100'
                }`}
              >
                Tümü ({legSnap.catalog.laws.length})
              </button>
              {LAW_CATEGORIES.map((cat) => {
                const catLaws = legSnap.catalog.laws.filter((l) => l.category === cat.id);
                const activeInCat = catLaws.filter((l) => legSnap.activeLaws[l.id]).length;
                const isSel = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    data-law-category={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      isSel
                        ? 'border-sky-400/50 bg-sky-500/22 text-sky-100'
                        : 'border-slate-400/18 bg-slate-950/70 text-slate-400 hover:border-slate-400/35 hover:text-slate-100'
                    }`}
                  >
                    <span>{cat.shortLabel}</span>
                    <span
                      className={`font-mono-num rounded px-1 text-[9.5px] ${
                        activeInCat > 0
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {activeInCat}
                    </span>
                  </button>
                );
              })}
            </div>

            {activeCatMeta && (
              <div className="rounded-md border border-slate-400/12 bg-slate-950/60 px-2.5 py-1.5 text-[11px] text-slate-300">
                <span className="font-semibold text-sky-300">{activeCatMeta.label}:</span>{' '}
                <span className="text-slate-400">{activeCatMeta.statuteRef}</span>
              </div>
            )}

            {/* Categorized General Law Cards */}
            <div className="space-y-4">
              {visibleCategories.map((cat) => {
                const catLaws = legSnap.catalog.laws.filter((l) => l.category === cat.id);
                if (catLaws.length === 0) return null;

                return (
                  <div key={cat.id} className="space-y-2">
                    {selectedCategory === 'all' && (
                      <div className="flex items-baseline justify-between gap-2 border-b border-slate-400/15 pb-1">
                        <h5 className="font-display text-xs font-bold tracking-wide text-slate-200">
                          {cat.label}
                        </h5>
                        <span className="truncate text-[10px] text-slate-400">{cat.statuteRef}</span>
                      </div>
                    )}

                    {catLaws.map((law) => {
                      const isActive = Boolean(legSnap.activeLaws[law.id]);
                      const siblings = law.exclusiveGroup
                        ? legSnap.catalog.laws.filter(
                            (s) => s.exclusiveGroup === law.exclusiveGroup && s.id !== law.id
                          )
                        : [];
                      const activeSibling = siblings.find((s) => legSnap.activeLaws[s.id]);
                      const isRevising = revisingLawId === law.id;

                      const enactCost = law.ppCost + lawVoteEval.negotiationPpCost;
                      const repealCost = law.repealPpCost + lawVoteEval.negotiationPpCost;
                      const enactMissingPP = Math.max(0, enactCost - availablePP);
                      const repealMissingPP = Math.max(0, repealCost - availablePP);
                      const canEnact = lawVoteEval.meetsSimpleMajority && enactMissingPP === 0;
                      const canRepeal = lawVoteEval.meetsSimpleMajority && repealMissingPP === 0;

                      return (
                        <article
                          key={law.id}
                          data-law-id={law.id}
                          data-law-active={String(isActive)}
                          className={`rounded-lg border p-3 transition-colors ${
                            isActive
                              ? 'border-emerald-400/30 bg-[#071521]/90'
                              : 'border-slate-400/15 bg-[#060d1b]/75'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                  isActive
                                    ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/35'
                                    : 'bg-slate-800/90 text-slate-400 ring-1 ring-slate-600/35'
                                }`}
                              >
                                {isActive && <CheckCircle2 className="h-3 w-3" aria-hidden="true" />}
                                {isActive ? 'Yürürlükte' : 'Tasarı / Pasif'}
                              </span>
                              <span className="text-[10.5px] font-medium text-slate-400">
                                {law.statuteCode}
                              </span>
                            </div>

                            {!isActive && activeSibling && (
                              <span className="rounded bg-sky-500/12 px-1.5 py-0.5 text-[9.5px] font-medium text-sky-300">
                                Mevcut düzenlemenin yerine geçer
                              </span>
                            )}
                          </div>

                          <h5 className="mt-1.5 text-xs font-bold text-slate-100">{law.name}</h5>
                          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                            {law.description}
                          </p>

                          <div className="mt-2 flex flex-wrap gap-1">
                            {law.effects.map((eff, i) => (
                              <span
                                key={`${law.id}-eff-${i}`}
                                data-effect-kind={eff.kind}
                                className={`font-mono-num inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                                  eff.kind === 'positive'
                                    ? 'border-emerald-400/30 bg-emerald-500/14 text-emerald-300'
                                    : 'border-rose-400/30 bg-rose-500/14 text-rose-300'
                                }`}
                              >
                                {eff.label}
                              </span>
                            ))}
                          </div>

                          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-400/12 pt-2">
                            <div className="font-mono-num flex items-center gap-2 text-[10.5px]">
                              <span className="rounded border border-purple-400/30 bg-purple-500/14 px-1.5 py-0.5 font-bold text-purple-200">
                                {isActive ? `Kaldır: ${repealCost} PP` : `${enactCost} PP`}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-semibold ${
                                  lawVoteEval.meetsSimpleMajority
                                    ? 'border-sky-400/25 bg-sky-500/12 text-sky-200'
                                    : 'border-rose-400/30 bg-rose-500/14 text-rose-300'
                                }`}
                              >
                                <Users className="h-3 w-3" aria-hidden="true" />
                                {legSnap.simpleMajority} Oy
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              {isActive ? (
                                <>
                                  {siblings.length > 0 && (
                                    <button
                                      type="button"
                                      data-revise-law={law.id}
                                      aria-expanded={isRevising}
                                      onClick={() =>
                                        setRevisingLawId((prev) =>
                                          prev === law.id ? null : law.id
                                        )
                                      }
                                      className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                        isRevising
                                          ? 'border-sky-400/55 bg-sky-500/25 text-sky-100'
                                          : 'border-sky-400/35 bg-sky-500/14 text-sky-200 hover:bg-sky-500/25'
                                      }`}
                                    >
                                      <ArrowLeftRight className="h-3 w-3" aria-hidden="true" />
                                      <span>Değiştir</span>
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    data-repeal-law={law.id}
                                    disabled={!canRepeal}
                                    onClick={() => handleRepealLaw(law)}
                                    className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                      canRepeal
                                        ? 'cursor-pointer border-rose-400/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/28'
                                        : 'cursor-not-allowed border-slate-600/40 bg-slate-900/70 text-slate-500'
                                    }`}
                                  >
                                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                                    <span>
                                      {!lawVoteEval.meetsSimpleMajority
                                        ? 'Oy Yetersiz'
                                        : repealMissingPP > 0
                                          ? `${repealMissingPP} PP Eksik`
                                          : 'Yürürlükten Kaldır'}
                                    </span>
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  data-enact-law={law.id}
                                  disabled={!canEnact}
                                  onClick={() => handleEnactLaw(law)}
                                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                                    canEnact
                                      ? 'cursor-pointer border-emerald-400/50 bg-emerald-500/22 text-emerald-100 hover:bg-emerald-500/35'
                                      : 'cursor-not-allowed border-slate-600/40 bg-slate-900/70 text-slate-500'
                                  }`}
                                >
                                  <Gavel className="h-3 w-3" aria-hidden="true" />
                                  <span>
                                    {!lawVoteEval.meetsSimpleMajority
                                      ? 'Oy Yetersiz'
                                      : enactMissingPP > 0
                                        ? `${enactMissingPP} PP Eksik`
                                        : 'Meclise Sun & Yasalaştır'}
                                  </span>
                                </button>
                              )}
                            </div>
                          </div>

                          {isActive && isRevising && siblings.length > 0 && (
                            <div className="mt-2.5 space-y-1.5 rounded-md border border-sky-400/25 bg-[#060f20]/95 p-2.5">
                              <div className="text-[10.5px] font-semibold text-sky-300">
                                Yerine Geçebilecek Alternatif Yasalar:
                              </div>
                              {siblings.map((alt) => {
                                const altCost = alt.ppCost + lawVoteEval.negotiationPpCost;
                                const altMissing = Math.max(0, altCost - availablePP);
                                const canSwitch =
                                  lawVoteEval.meetsSimpleMajority && altMissing === 0;
                                return (
                                  <div
                                    key={alt.id}
                                    className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-400/15 bg-slate-950/70 px-2.5 py-2"
                                  >
                                    <div className="min-w-0 flex-1">
                                      <div className="text-[11.5px] font-bold text-slate-100">
                                        {alt.name}
                                      </div>
                                      <div className="mt-1 flex flex-wrap gap-1">
                                        {alt.effects.map((eff, idx) => (
                                          <span
                                            key={`${alt.id}-rev-${idx}`}
                                            className={`font-mono-num rounded border px-1 py-0.5 text-[9.5px] font-semibold ${
                                              eff.kind === 'positive'
                                                ? 'border-emerald-400/30 bg-emerald-500/14 text-emerald-300'
                                                : 'border-rose-400/30 bg-rose-500/14 text-rose-300'
                                            }`}
                                          >
                                            {eff.label}
                                          </span>
                                        ))}
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      disabled={!canSwitch}
                                      onClick={() => handleEnactLaw(alt)}
                                      className={`shrink-0 rounded border px-2 py-1 text-[10.5px] font-bold transition-colors ${
                                        canSwitch
                                          ? 'cursor-pointer border-emerald-400/50 bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/32'
                                          : 'cursor-not-allowed border-slate-600/40 bg-slate-900/70 text-slate-500'
                                      }`}
                                    >
                                      {altMissing > 0
                                        ? `${altMissing} PP Eksik`
                                        : `Geç (${altCost} PP)`}
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    );
  }
);

ConstitutionLawsSection.displayName = 'ConstitutionLawsSection';
