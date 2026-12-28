import { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, ChevronDown } from 'lucide-react';
import { BUYING_GUIDES } from '../data/mangas.js';
import { BuyingGuide } from '../types/manga';

interface GuidesSectionProps {
  onSelectGuide: (guide: BuyingGuide) => void;
}

export function GuidesSection({ onSelectGuide }: GuidesSectionProps) {
  const guides = BUYING_GUIDES as BuyingGuide[];
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleExpand = (ev: Event) => {
      const detail = (ev as CustomEvent<string>).detail;
      if (detail === 'guias') {
        setMobileOpen(true);
      }
    };
    window.addEventListener('tenkai:expand-section', handleExpand);
    return () => window.removeEventListener('tenkai:expand-section', handleExpand);
  }, []);

  return (
    <section
      id="guias"
      className="cv-auto relative mx-auto max-w-7xl border-t border-white/10 px-4 py-6 sm:px-6 md:py-16 lg:px-8 lg:py-20"
    >
      {/* Cabecera plegable en móvil */}
      <button
        type="button"
        aria-expanded={mobileOpen}
        aria-controls="guias-grid"
        onClick={() => setMobileOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3.5 text-left transition-colors hover:border-violet-400/35 hover:bg-white/[0.06] md:hidden"
      >
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-violet-400">
            Guías rápidas · {guides.length} artículos
          </p>
          <h2 className="font-display mt-0.5 text-xl font-extrabold uppercase tracking-tight text-white">
            Compra con criterio
          </h2>
        </div>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-violet-300">
          <ChevronDown
            className={`h-4 w-4 transition-transform duration-200 ${mobileOpen ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </span>
      </button>

      {/* Cabecera fija en tablet/escritorio */}
      <div className="mb-8 hidden max-w-2xl md:mb-10 md:block">
        <p className="text-xs font-semibold uppercase tracking-widest text-violet-400">
          Guías rápidas
        </p>
        <h2 className="font-display mt-1.5 text-4xl font-extrabold uppercase tracking-tight text-white">
          Compra con criterio
        </h2>
      </div>

      <div
        id="guias-grid"
        className={`${
          mobileOpen ? 'mt-3 grid' : 'hidden'
        } grid-cols-1 gap-4 md:mt-0 md:grid md:grid-cols-2 md:gap-5 lg:grid-cols-3 lg:gap-6`}
      >
        {guides.map((guide) => (
          <button
            key={guide.id}
            type="button"
            onClick={() => onSelectGuide(guide)}
            className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.035] p-5 text-left backdrop-blur-md transition-all duration-200 hover:-translate-y-1 hover:border-violet-400/40 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED] md:p-6"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-xs text-[#9CA3AF]">
                <span className="font-mono-nums font-semibold text-violet-300">
                  {guide.number}. {guide.category}
                </span>
                <span className="whitespace-nowrap">{guide.readTime}</span>
              </div>

              <h3 className="mt-3 text-base font-bold leading-snug text-white transition-colors group-hover:text-violet-200 md:text-lg">
                {guide.title}
              </h3>

              <p className="mt-2 text-xs leading-relaxed text-[#9CA3AF] md:mt-2.5 md:text-sm">
                {guide.excerpt}
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-xs font-semibold text-violet-300 transition-colors group-hover:text-white md:mt-6">
              <span className="flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5" />
                Leer guía
              </span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
