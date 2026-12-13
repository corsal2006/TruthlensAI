import { LearnCarousel } from '../components/landing/LearnCarousel';
import { UI_COPY } from '../i18n/uiCopy';
import { useAppStore } from '../store/useAppStore';

export function LearnPage() {
  const uiLanguage = useAppStore((s) => s.uiLanguage);
  const copy = UI_COPY[uiLanguage].learn;

  return (
    <div className="w-full max-w-5xl mx-auto px-3 sm:px-6 py-4 sm:py-8 min-w-0">
      <LearnCarousel title={copy.pageTitle} subtitle={copy.pageSubtitle} />
    </div>
  );
}
