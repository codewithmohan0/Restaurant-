import { useState } from 'react';
import { Utensils } from 'lucide-react';
import { POSTER_FORMATS } from '../data/catalog';
import { PosterDesign } from '../types/platform';

interface PosterPreviewProps {
  design: Pick<
    PosterDesign,
    | 'format'
    | 'layoutStyle'
    | 'headline'
    | 'subheadline'
    | 'offerText'
    | 'ctaText'
    | 'footerText'
    | 'imageUrl'
    | 'primaryColor'
    | 'accentColor'
    | 'showLogo'
    | 'scrimOpacity'
  >;
  restaurantName: string;
  restaurantLogoUrl?: string;
  compact?: boolean;
  className?: string;
}

export function PosterPreview({
  design,
  restaurantName,
  restaurantLogoUrl,
  compact = false,
  className = '',
}: PosterPreviewProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const spec = POSTER_FORMATS.find((f) => f.id === design.format) || POSTER_FORMATS[0];
  const ratio = `${spec.width} / ${spec.height}`;

  const renderFallback = () => (
    <div
      className="absolute inset-0 flex items-center justify-center"
      style={{
        background: `linear-gradient(135deg, ${design.primaryColor || '#0F172A'}, ${design.accentColor || '#1E40AF'})`,
      }}
    >
      <Utensils className="w-10 h-10 text-white/30" />
    </div>
  );

  const photo = design.imageUrl && !imgFailed ? (
    <img
      src={design.imageUrl}
      alt={design.headline || restaurantName}
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className="absolute inset-0 w-full h-full object-cover"
    />
  ) : (
    renderFallback()
  );

  const logoElement = design.showLogo ? (
    <div className="flex items-center gap-2 min-w-0">
      {restaurantLogoUrl ? (
        <img
          src={restaurantLogoUrl}
          alt={restaurantName}
          referrerPolicy="no-referrer"
          className={`${compact ? 'w-5 h-5' : 'w-7 h-7'} rounded-md object-cover shrink-0 border border-white/25`}
        />
      ) : null}
      <span
        className={`font-display font-bold tracking-wider uppercase text-white/95 truncate ${
          compact ? 'text-[9px]' : 'text-[11px]'
        }`}
      >
        {restaurantName}
      </span>
    </div>
  ) : null;

  if (design.layoutStyle === 'editorial-split') {
    const isLandscape = spec.width >= spec.height;
    return (
      <div
        className={`relative overflow-hidden rounded-lg select-none shadow-sm ${
          isLandscape ? 'grid grid-cols-12' : 'flex flex-col'
        } ${className}`}
        style={{ aspectRatio: ratio, backgroundColor: design.primaryColor || '#0F172A' }}
      >
        <div className={`relative overflow-hidden ${isLandscape ? 'col-span-7 h-full' : 'h-[54%] w-full'}`}>
          {photo}
        </div>
        <div
          className={`flex flex-col justify-between ${
            isLandscape ? 'col-span-5 h-full' : 'h-[46%] w-full'
          } ${compact ? 'p-3' : 'p-5 sm:p-6'}`}
        >
          <div>
            {logoElement}
            {design.offerText ? (
              <p
                className={`font-mono font-semibold tabular-nums mt-2 ${
                  compact ? 'text-[10px]' : 'text-xs'
                }`}
                style={{ color: design.accentColor || '#D97706' }}
              >
                {design.offerText}
              </p>
            ) : null}
            <h3
              className={`font-display font-bold text-white leading-tight mt-1.5 text-balance ${
                compact ? 'text-xs' : 'text-lg sm:text-xl'
              }`}
            >
              {design.headline || 'Your Headline Here'}
            </h3>
            <p
              className={`text-white/80 leading-snug mt-1.5 line-clamp-3 ${
                compact ? 'text-[9px]' : 'text-xs sm:text-sm'
              }`}
            >
              {design.subheadline}
            </p>
          </div>
          <div className="space-y-1.5">
            {design.ctaText ? (
              <span
                className={`inline-block font-display font-semibold text-white rounded-md ${
                  compact ? 'px-2 py-1 text-[9px]' : 'px-3.5 py-1.5 text-xs'
                }`}
                style={{ backgroundColor: design.accentColor || '#D97706' }}
              >
                {design.ctaText}
              </span>
            ) : null}
            {design.footerText && !compact ? (
              <p className="text-[10px] text-white/60 truncate">{design.footerText}</p>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  const scrimAlpha = Math.max(0.3, Math.min(0.92, design.scrimOpacity ?? 0.72));

  if (design.layoutStyle === 'minimal-top') {
    return (
      <div
        className={`relative overflow-hidden rounded-lg select-none shadow-sm ${className}`}
        style={{ aspectRatio: ratio, backgroundColor: design.primaryColor || '#0F172A' }}
      >
        {photo}
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(to bottom, rgba(9,13,22,${scrimAlpha}), rgba(9,13,22,${scrimAlpha * 0.25}) 55%, rgba(9,13,22,${scrimAlpha * 0.78}))`,
          }}
        />
        <div className={`relative h-full flex flex-col justify-between ${compact ? 'p-3' : 'p-5 sm:p-6'}`}>
          <div>
            {logoElement}
            {design.offerText ? (
              <p
                className={`font-mono font-semibold tabular-nums mt-2 ${compact ? 'text-[10px]' : 'text-xs'}`}
                style={{ color: design.accentColor || '#D97706' }}
              >
                {design.offerText}
              </p>
            ) : null}
            <h3
              className={`font-display font-bold text-white leading-tight mt-1 text-balance ${
                compact ? 'text-sm' : 'text-xl sm:text-2xl'
              }`}
            >
              {design.headline || 'Your Headline Here'}
            </h3>
            <p className={`text-white/85 leading-snug mt-1 line-clamp-2 ${compact ? 'text-[9px]' : 'text-xs sm:text-sm'}`}>
              {design.subheadline}
            </p>
          </div>
          <div className="space-y-1.5">
            {design.ctaText ? (
              <span
                className={`inline-block font-display font-semibold text-white rounded-md ${
                  compact ? 'px-2 py-1 text-[9px]' : 'px-3.5 py-1.5 text-xs'
                }`}
                style={{ backgroundColor: design.accentColor || '#D97706' }}
              >
                {design.ctaText}
              </span>
            ) : null}
            {design.footerText && !compact ? (
              <p className="text-[10px] text-white/75 truncate">{design.footerText}</p>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  if (design.layoutStyle === 'framed-card') {
    return (
      <div
        className={`relative overflow-hidden rounded-lg select-none shadow-sm ${className}`}
        style={{ aspectRatio: ratio, backgroundColor: design.primaryColor || '#0F172A' }}
      >
        {photo}
        <div
          className="absolute inset-0"
          style={{ backgroundColor: `rgba(9,13,22,${scrimAlpha * 0.55})` }}
        />
        <div className={`absolute ${compact ? 'inset-2' : 'inset-3.5'} border border-white/35 rounded-md pointer-events-none`} />
        <div className={`relative h-full flex flex-col justify-end ${compact ? 'p-3' : 'p-5'}`}>
          <div className={`rounded-lg bg-[#0C111C]/88 backdrop-blur-sm ${compact ? 'p-2.5' : 'p-4'}`}>
            <div className="flex items-center justify-between gap-2">
              {logoElement}
              {design.offerText ? (
                <span
                  className={`font-mono font-semibold tabular-nums shrink-0 ${compact ? 'text-[9px]' : 'text-xs'}`}
                  style={{ color: design.accentColor || '#D97706' }}
                >
                  {design.offerText}
                </span>
              ) : null}
            </div>
            <h3
              className={`font-display font-bold text-white leading-tight mt-1.5 text-balance ${
                compact ? 'text-xs' : 'text-lg sm:text-xl'
              }`}
            >
              {design.headline || 'Your Headline Here'}
            </h3>
            <p className={`text-white/80 leading-snug mt-1 line-clamp-2 ${compact ? 'text-[9px]' : 'text-xs'}`}>
              {design.subheadline}
            </p>
            <div className="mt-2.5 flex items-center justify-between gap-2">
              {design.footerText && !compact ? (
                <p className="text-[10px] text-white/60 truncate">{design.footerText}</p>
              ) : (
                <span />
              )}
              {design.ctaText ? (
                <span
                  className={`inline-block font-display font-semibold text-white rounded-md shrink-0 ${
                    compact ? 'px-2 py-0.5 text-[9px]' : 'px-3 py-1.5 text-xs'
                  }`}
                  style={{ backgroundColor: design.accentColor || '#D97706' }}
                >
                  {design.ctaText}
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // full-bleed / bold-bottom default
  return (
    <div
      className={`relative overflow-hidden rounded-lg select-none shadow-sm ${className}`}
      style={{ aspectRatio: ratio, backgroundColor: design.primaryColor || '#0F172A' }}
    >
      {photo}
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(to bottom, rgba(9,13,22,0.18) 0%, rgba(9,13,22,${scrimAlpha * 0.6}) 55%, rgba(9,13,22,${Math.min(0.95, scrimAlpha + 0.14)}) 100%)`,
        }}
      />
      <div className={`relative h-full flex flex-col justify-between ${compact ? 'p-3' : 'p-5 sm:p-6'}`}>
        <div className="flex items-start justify-between gap-2">
          {logoElement}
          {design.offerText ? (
            <span
              className={`font-mono font-bold tabular-nums text-white rounded-md shrink-0 ${
                compact ? 'px-1.5 py-0.5 text-[9px]' : 'px-2.5 py-1 text-xs'
              }`}
              style={{ backgroundColor: design.accentColor || '#D97706' }}
            >
              {design.offerText}
            </span>
          ) : null}
        </div>
        <div>
          <h3
            className={`font-display font-bold text-white leading-tight text-balance ${
              compact ? 'text-sm' : 'text-xl sm:text-2xl'
            }`}
          >
            {design.headline || 'Your Headline Here'}
          </h3>
          <p className={`text-white/85 leading-snug mt-1 line-clamp-2 ${compact ? 'text-[9px]' : 'text-xs sm:text-sm'}`}>
            {design.subheadline}
          </p>
          <div className={`flex flex-wrap items-center justify-between gap-2 ${compact ? 'mt-2' : 'mt-3.5'}`}>
            {design.ctaText ? (
              <span
                className={`inline-block font-display font-semibold text-white rounded-md ${
                  compact ? 'px-2 py-0.5 text-[9px]' : 'px-3.5 py-1.5 text-xs'
                }`}
                style={{ backgroundColor: design.accentColor || '#D97706' }}
              >
                {design.ctaText}
              </span>
            ) : null}
            {design.footerText && !compact ? (
              <p className="text-[10px] text-white/75 truncate max-w-[60%]">{design.footerText}</p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
