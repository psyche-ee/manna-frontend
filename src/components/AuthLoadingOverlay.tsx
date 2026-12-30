import { BrandLogo } from './BrandLogo';

export function AuthLoadingOverlay({
  label,
  description,
}: {
  label: string;
  description?: string;
}) {
  return (
    <div
      className="absolute inset-0 z-20 flex items-center justify-center overflow-hidden rounded-[inherit] bg-card/90 px-6 backdrop-blur-[3px]"
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-col items-center text-center">
        <div className="relative grid size-20 place-items-center">
          <span className="absolute inset-0 animate-ping rounded-full border border-primary/20 [animation-duration:1.8s]" />
          <span className="absolute inset-1.5 animate-spin rounded-full border-2 border-primary/15 border-t-primary [animation-duration:900ms]" />
          <BrandLogo className="size-10 rounded-lg object-contain" alt="" />
        </div>
        <p className="mt-4 text-sm font-semibold text-foreground">{label}</p>
        {description && (
          <p className="mt-1 max-w-[24rem] text-xs leading-5 text-muted-foreground">{description}</p>
        )}
        <span className="mt-4 flex items-center gap-1.5" aria-hidden="true">
          {[0, 1, 2].map((index) => (
            <span
              key={index}
              className="size-1.5 animate-bounce rounded-full bg-primary/70"
              style={{ animationDelay: `${index * 140}ms` }}
            />
          ))}
        </span>
      </div>
    </div>
  );
}
