import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, ChevronDown, ChevronUp, Flame, Tag, TrendingDown } from 'lucide-react';
import { CatalogMangaItem, MANGA_CATALOG } from '../data/mangaCatalog';
import { fetchCatalogBookCover, getCachedCatalogBookCover } from '../services/coverService';
import {
  FeaturedPriceDrop,
  fetchFeaturedPriceDrops,
  formatCurrencyPrice,
  getSeriesTitleSlug,
  getVerifiedPriceDropsSnapshot,
} from '../services/priceService';
import { RegionCode } from '../types/manga';
import { ImageWithFallback } from './ImageWithFallback';

type DealSortTab = 'featured' | 'discount' | 'price';

interface DealsSpotlightSectionProps {
  region: RegionCode;
  liveCatalogCovers: Record<number, string>;
  onSelectCatalogManga: (item: CatalogMangaItem, volumeNumber?: number) => void;
}

interface MatchedDeal {
  item: CatalogMangaItem;
  deal: FeaturedPriceDrop;
}

function buildCatalogLookup(): {
  byId: Map<number, CatalogMangaItem>;
  bySlug: Map<string, CatalogMangaItem>;
} {
  const byId = new Map<number, CatalogMangaItem>();
  const bySlug = new Map<string, CatalogMangaItem>();
  for (const item of MANGA_CATALOG) {
    byId.set(item.id, item);
    bySlug.set(getSeriesTitleSlug(item.title), item);
  }
  return { byId, bySlug };
}

const CATALOG_LOOKUP = buildCatalogLookup();

function matchDealToCatalog(deal: FeaturedPriceDrop): CatalogMangaItem | null {
  const sid = (deal.record.series_id || '').toLowerCase().trim();
  const slug = (deal.record.manga_slug || '').toLowerCase().trim();

  if (sid.startsWith('catalog-')) {
    const id = parseInt(sid.replace('catalog-', ''), 10);
    if (Number.isFinite(id) && CATALOG_LOOKUP.byId.has(id)) {
      return CATALOG_LOOKUP.byId.get(id) || null;
    }
  }

  return (
    CATALOG_LOOKUP.bySlug.get(sid) ||
    CATALOG_LOOKUP.bySlug.get(slug) ||
    (deal.record.series_title
      ? CATALOG_LOOKUP.bySlug.get(getSeriesTitleSlug(deal.record.series_title))
      : null) ||
    null
  );
}

function DealCard({
  entry,
  batchCoverUrl,
  onSelect,
  priority,
}: {
  entry: MatchedDeal;
  batchCoverUrl?: string;
  onSelect: (item: CatalogMangaItem, volumeNumber?: number) => void;
  priority: boolean;
}) {
  const { item, deal } = entry;
  const cached = batchCoverUrl || getCachedCatalogBookCover(item.id) || null;
  const [coverUrl, setCoverUrl] = useState<string | null>(cached);
  const [loadingCover, setLoadingCover] = useState<boolean>(!cached);

  useEffect(() => {
    if (batchCoverUrl) {
      setCoverUrl(batchCoverUrl);
      setLoadingCover(false);
      return;
    }
    const localCached = getCachedCatalogBookCover(item.id);
    if (localCached) {
      setCoverUrl(localCached);
      setLoadingCover(false);
      return;
    }

    const controller = new AbortController();
    setLoadingCover(true);
    fetchCatalogBookCover(item, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted && res) {
          setCoverUrl(res);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadingCover(false);
        }
      });

    return () => controller.abort();
  }, [batchCoverUrl, item]);

  const targetVolume = deal.record.volume && deal.record.volume > 0 ? deal.record.volume : 1;
  const cleanTitle = item.title.replace(/\([^)]*\)/g, '').trim();

  return (
    <button
      type="button"
      onClick={() => onSelect(item, targetVolume)}
      className="group flex h-full w-[68vw] max-w-[235px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#121122]/85 p-2.5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-400/45 hover:bg-[#17152D] hover:shadow-[0_14px_32px_rgba(16,185,129,0.14)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED] md:w-auto md:max-w-none md:shrink"
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl border border-white/10 bg-[#0B0B14]">
        <ImageWithFallback
          src={coverUrl || undefined}
          fallbackUrls={[getCachedCatalogBookCover(item.id)].filter(
            (u): u is string => Boolean(u && u !== coverUrl)
          )}
          alt={`Portada de ${item.title}`}
          title={cleanTitle}
          subtitle={item.category}
          volumeNumber={targetVolume}
          externalLoading={loadingCover}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          minWidth={100}
          minHeight={100}
        />

        <span className="font-mono-nums absolute left-2 top-2 z-20 inline-flex items-center gap-1 rounded-md border border-emerald-400/60 bg-emerald-600/95 px-1.5 py-0.5 text-[11px] font-extrabold text-white shadow-[0_4px_12px_rgba(16,185,129,0.4)] backdrop-blur-sm">
          <TrendingDown className="h-3 w-3 shrink-0 text-emerald-100" aria-hidden="true" />
          -{deal.discountPct}%
        </span>

        <span className="absolute bottom-2 right-2 z-20 rounded-md border border-white/15 bg-[#0B0B14]/85 px-1.5 py-0.5 text-[10px] font-semibold text-gray-200 backdrop-blur-sm">
          Tomo #{targetVolume}
        </span>
      </div>

      <div className="mt-2.5 flex flex-1 flex-col justify-between gap-2 px-0.5">
        <div>
          <h3 className="line-clamp-1 text-sm font-bold leading-snug text-white transition-colors group-hover:text-violet-200">
            {cleanTitle}
          </h3>
          <p className="mt-0.5 truncate text-[11px] text-[#9CA3AF]">
            {deal.record.store_name}
            {!deal.matchesPreferredRegion ? ` · ${deal.record.currency}` : ''}
          </p>
        </div>

        <div className="flex items-end justify-between gap-2 border-t border-white/[0.08] pt-2">
          <div className="min-w-0">
            {deal.record.previous_price !== null && (
              <span className="font-mono-nums block text-[10.5px] leading-none text-[#9CA3AF] line-through">
                {formatCurrencyPrice(deal.record.previous_price, deal.record.currency)}
              </span>
            )}
            <span className="font-mono-nums mt-0.5 block text-base font-extrabold leading-tight text-emerald-300">
              {formatCurrencyPrice(deal.record.price, deal.record.currency)}
            </span>
          </div>

          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-violet-300 transition-colors group-hover:border-violet-400/50 group-hover:bg-[#7C3AED] group-hover:text-white">
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </div>
      </div>
    </button>
  );
}

const DEFAULT_VISIBLE = 4;
const EXPANDED_VISIBLE = 8;

export function DealsSpotlightSection({
  region,
  liveCatalogCovers,
  onSelectCatalogManga,
}: DealsSpotlightSectionProps) {
  const [sortTab, setSortTab] = useState<DealSortTab>('featured');
  const [expanded, setExpanded] = useState(false);

  const initialSnapshot = useMemo(() => getVerifiedPriceDropsSnapshot(region), [region]);
  const [dealState, setDealState] = useState(initialSnapshot);

  useEffect(() => {
    setDealState(getVerifiedPriceDropsSnapshot(region));
    const controller = new AbortController();

    fetchFeaturedPriceDrops(region, controller.signal)
      .then((fresh) => {
        if (!controller.signal.aborted && fresh.deals.length > 0) {
          setDealState(fresh);
        }
      })
      .catch(() => undefined);

    return () => controller.abort();
  }, [region]);

  const matchedDeals = useMemo(() => {
    const seenCatalogIds = new Set<number>();
    const list: MatchedDeal[] = [];

    for (const deal of dealState.deals) {
      const item = matchDealToCatalog(deal);
      if (!item || seenCatalogIds.has(item.id)) continue;
      seenCatalogIds.add(item.id);
      list.push({ item, deal });
    }

    if (sortTab === 'discount') {
      list.sort((a, b) => b.deal.discountPct - a.deal.discountPct || a.deal.record.price - b.deal.record.price);
    } else if (sortTab === 'price') {
      list.sort((a, b) => a.deal.record.price - b.deal.record.price || b.deal.discountPct - a.deal.discountPct);
    }

    return list;
  }, [dealState.deals, sortTab]);

  if (matchedDeals.length === 0) return null;

  const visibleDeals = expanded
    ? matchedDeals.slice(0, EXPANDED_VISIBLE)
    : matchedDeals.slice(0, DEFAULT_VISIBLE);
  const canExpand = matchedDeals.length > DEFAULT_VISIBLE;

  return (
    <section
      id="ofertas-destacadas"
      aria-labelledby="ofertas-destacadas-heading"
      className="cv-auto mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12"
    >
      <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-emerald-300">
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Bajadas verificadas</span>
          </div>
          <h2
            id="ofertas-destacadas-heading"
            className="font-display mt-1 text-2xl font-extrabold uppercase tracking-tight text-white sm:text-3xl"
          >
            Bajadas de precio hoy
          </h2>
          <p className="mt-1 text-xs text-[#9CA3AF] sm:text-sm">
            {dealState.hasRegionMatches
              ? 'Un tomo con descuento real por serie, directo para comparar.'
              : 'Mostrando bajadas reales verificadas en USD con stock disponible.'}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Ordenar ofertas verificadas"
          className="inline-flex w-full items-center gap-1 rounded-xl border border-white/10 bg-[#121122] p-1 sm:w-auto"
        >
          {(
            [
              { id: 'featured', label: 'Destacadas', icon: Flame },
              { id: 'discount', label: 'Mayor %', icon: TrendingDown },
              { id: 'price', label: 'Menor precio', icon: Tag },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = sortTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSortTab(id)}
                className={`inline-flex min-h-[34px] flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED] sm:flex-none sm:px-3 sm:text-xs ${
                  active
                    ? 'bg-[#7C3AED] text-white shadow-sm'
                    : 'text-[#9CA3AF] hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Móvil: carrusel horizontal suave con snap; Escritorio: grid limpio de 4 columnas */}
      <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-2 md:gap-4 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-4">
        {visibleDeals.map((entry, idx) => (
          <DealCard
            key={`${entry.item.id}-${entry.deal.record.id}`}
            entry={entry}
            batchCoverUrl={liveCatalogCovers[entry.item.id]}
            onSelect={onSelectCatalogManga}
            priority={idx < 4}
          />
        ))}
      </div>

      {canExpand && (
        <div className="mt-5 flex justify-center">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-gray-200 transition-colors hover:border-violet-400/50 hover:bg-[#7C3AED]/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED]"
          >
            {expanded ? (
              <>
                <span>Ver menos ofertas</span>
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              </>
            ) : (
              <>
                <span>
                  Ver más ofertas ({Math.min(matchedDeals.length, EXPANDED_VISIBLE) - DEFAULT_VISIBLE})
                </span>
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      )}
    </section>
  );
}
