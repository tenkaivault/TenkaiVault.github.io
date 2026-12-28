import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ChevronDown, Cloud, Globe2, Sparkles } from 'lucide-react';

const STEPS = [
  {
    number: '01',
    icon: Globe2,
    title: 'Precios en tu moneda',
    description:
      'Elige entre USD ($) o España (ES) para ver tiendas oficiales con envío claro.',
  },
  {
    number: '02',
    icon: Sparkles,
    title: 'Cualquier tomo al instante',
    description:
      'Consulta sinopsis, editoriales y ofertas en tiempo real para el tomo exacto que buscas.',
  },
  {
    number: '03',
    icon: Cloud,
    title: 'Tu bóveda sincronizada',
    description:
      'Guarda tus colecciones favoritas en Mi Vault y accede desde cualquier dispositivo.',
  },
];

export function HowItWorksSection() {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleExpand = (ev: Event) => {
      const detail = (ev as CustomEvent<string>).detail;
      if (detail === 'como-funciona') {
        setMobileOpen(true);
      }
    };
    window.addEventListener('tenkai:expand-section', handleExpand);
    return () => window.removeEventListener('tenkai:expand-section', handleExpand);
  }, []);

  return (
    <section
      id="como-funciona"
      className="cv-auto relative mx-auto max-w-7xl px-4 py-6 sm:px-6 md:py-16 lg:px-8"
    >
      {/* Cabecera plegable en móvil */}
      <button
        type="button"
        aria-expanded={mobileOpen}
        aria-controls="como-funciona-grid"
        onClick={() => setMobileOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3.5 text-left transition-colors hover:border-violet-400/35 hover:bg-white/[0.06] md:hidden"
      >
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-violet-400">
            Cómo funciona
          </p>
          <h2 className="font-display mt-0.5 text-xl font-extrabold uppercase tracking-tight text-white">
            En 3 simples pasos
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
          Cómo funciona
        </p>
        <h2 className="font-display mt-1.5 text-4xl font-extrabold uppercase tracking-tight text-white">
          En 3 simples pasos
        </h2>
      </div>

      <div
        id="como-funciona-grid"
        className={`${
          mobileOpen ? 'mt-3 grid' : 'hidden'
        } grid-cols-1 gap-3.5 md:mt-0 md:grid md:grid-cols-3 md:gap-5 lg:gap-6`}
      >
        {STEPS.map((step, idx) => {
          const Icon = step.icon;
          return (
            <motion.div
              key={step.number}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-50px' }}
              transition={{ duration: 0.45, delay: idx * 0.1, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -6 }}
              className="group relative flex flex-col justify-between rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-md transition-colors hover:border-violet-400/45 hover:bg-white/[0.08] md:p-6"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-400/30 bg-[#7C3AED]/20 text-violet-300 transition-transform duration-200 group-hover:scale-110 md:h-11 md:w-11">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono-nums text-xs font-bold text-violet-300/80">
                    {step.number}
                  </span>
                </div>

                <h3 className="mt-4 text-base font-bold leading-snug text-white md:mt-5 md:text-lg">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#9CA3AF] md:mt-2 md:text-sm">
                  {step.description}
                </p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
