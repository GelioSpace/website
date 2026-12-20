import { useTranslations } from 'next-intl';

const sections = [
  { id: 'visit', title: 'Visit.title' },
  { id: 'first-time', title: 'FirstTime.title' },
  { id: 'directions', title: 'Home.where' },
  { id: 'clothes', title: 'Clothes.title' },
  { id: 'allowed', title: 'Allowed.title' },
  { id: 'inventory', title: 'Home.inventory' },
  { id: 'help', title: 'Help.title' },
] as const;

/** The page is long, so the parts people look for are one tap away. */
export function Contents() {
  const t = useTranslations();

  return (
    <nav aria-label={t('Home.contents')} className="px-5 pt-8 sm:px-10">
      <ul className="flex flex-wrap gap-x-8 gap-y-1 text-xl">
        {sections.map(({ id, title }) => (
          <li key={id}>
            <a href={`#${id}`} className="inline-block py-1.5 underline">
              {t(title)}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
