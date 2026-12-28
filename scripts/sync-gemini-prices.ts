import 'dotenv/config';
import { MANGA_CATALOG } from '../src/data/mangaCatalog';
import { resolveCanonicalCatalogSeriesId } from '../src/data/editorialBaselinePrices';
import {
  lookupGroundedMangaPrices,
  PriceServerRegionCode,
} from '../lib/mangaPricesServer';

function parseArgValue(flag: string): string | undefined {
  const prefix = `${flag}=`;
  const match = process.argv.find((arg) => arg.startsWith(prefix));
  return match ? match.slice(prefix.length).trim() : undefined;
}

function hasFlag(flag: string): boolean {
  return process.argv.includes(flag);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseRegions(raw: string | undefined): PriceServerRegionCode[] {
  const input = (raw || 'ES,LATAM').toUpperCase();
  const parts = input
    .split(',')
    .map((p) => p.trim())
    .filter((p): p is PriceServerRegionCode => p === 'ES' || p === 'MX' || p === 'LATAM');
  return parts.length > 0 ? Array.from(new Set(parts)) : ['ES', 'LATAM'];
}

function cleanMangaTitle(rawTitle: string): string {
  return rawTitle.replace(/\s*\([^)]*\)/g, '').trim();
}

async function main(): Promise<void> {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    console.error(
      '[sync:gemini] Falta GEMINI_API_KEY en el entorno. Configúrala antes de ejecutar la sincronización.'
    );
    process.exit(1);
  }

  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const supabaseServiceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!supabaseUrl || !supabaseServiceKey) {
    console.warn(
      '[sync:gemini] Aviso: SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY no están definidas. Se consultarán precios en Gemini pero solo se guardarán en caché local.'
    );
  }

  const regions = parseRegions(parseArgValue('--regions'));
  const rawVolume = Number(parseArgValue('--volume') ?? '1');
  const volume = Number.isFinite(rawVolume) && rawVolume >= 0 ? Math.floor(rawVolume) : 1;
  const rawLimit = Number(parseArgValue('--limit') ?? '15');
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.floor(rawLimit) : 15;
  const rawDelay = Number(parseArgValue('--delay') ?? '1800');
  const delayMs = Number.isFinite(rawDelay) && rawDelay >= 0 ? Math.floor(rawDelay) : 1800;
  const rawOffset = Number(parseArgValue('--offset') ?? '0');
  const offset = Number.isFinite(rawOffset) && rawOffset >= 0 ? Math.floor(rawOffset) : 0;
  const seriesFilter = parseArgValue('--series')?.toLowerCase();
  const forceRefresh = hasFlag('--force');

  let candidates = MANGA_CATALOG.map((item) => ({
    item,
    canonicalId: resolveCanonicalCatalogSeriesId(item.id),
    cleanTitle: cleanMangaTitle(item.title),
  }));

  if (seriesFilter) {
    candidates = candidates.filter(
      (entry) =>
        entry.canonicalId.toLowerCase() === seriesFilter ||
        `catalog-${entry.item.id}` === seriesFilter ||
        entry.cleanTitle.toLowerCase().includes(seriesFilter)
    );
  }

  const batch = candidates.slice(offset, offset + limit);

  if (batch.length === 0) {
    console.log('[sync:gemini] No hay series para procesar con los filtros indicados.');
    return;
  }

  console.log(
    `[sync:gemini] Iniciando sincronización: ${batch.length} mangas | regiones=${regions.join(',')} | tomo=${volume} | force=${forceRefresh}`
  );

  let totalLookups = 0;
  let totalOffers = 0;
  let totalAmazonOffers = 0;
  let persistedCount = 0;
  let errorCount = 0;

  for (const entry of batch) {
    for (const region of regions) {
      totalLookups += 1;
      const label = `${entry.cleanTitle} (${entry.canonicalId}) Tomo #${volume} [${region}]`;

      try {
        const result = await lookupGroundedMangaPrices({
          seriesId: entry.canonicalId,
          seriesTitle: entry.cleanTitle,
          volume,
          editorial: entry.item.editorial,
          region,
          forceRefresh,
        });

        const body = result.body;
        const offers = body.prices || [];
        const amazonOffer = offers.find((o) => o.store_id.startsWith('amazon'));

        if (!body.ok) {
          errorCount += 1;
          console.warn(`[sync:gemini] ✗ ${label}: ${body.error || 'Error desconocido'}`);
        } else {
          totalOffers += offers.length;
          if (amazonOffer) totalAmazonOffers += 1;
          if (body.persistedToSupabase) persistedCount += 1;

          const amazonInfo = amazonOffer
            ? `Amazon: ${amazonOffer.price} ${amazonOffer.currency}${amazonOffer.product_url ? ' (URL)' : ''}`
            : 'Amazon: sin precio';
          const statusLabel = body.cached
            ? 'caché/DB'
            : body.persistedToSupabase
              ? 'guardado en Supabase'
              : 'solo caché';

          console.log(
            `[sync:gemini] ✓ ${label}: ${offers.length} ofertas | ${amazonInfo} | ${statusLabel}`
          );
          if (body.warning) {
            console.warn(`[sync:gemini]   ↳ ${body.warning}`);
          }
        }
      } catch (err) {
        errorCount += 1;
        console.error(
          `[sync:gemini] ✗ ${label}:`,
          err instanceof Error ? err.message : String(err)
        );
      }

      if (delayMs > 0) {
        await sleep(delayMs);
      }
    }
  }

  console.log(
    `[sync:gemini] Finalizado: ${totalLookups} consultas | ${totalOffers} ofertas encontradas (${totalAmazonOffers} en Amazon) | ${persistedCount} lotes guardados en Supabase | ${errorCount} errores.`
  );
}

main().catch((err) => {
  console.error('[sync:gemini] Error fatal:', err);
  process.exit(1);
});
