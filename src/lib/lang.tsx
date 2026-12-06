import { createContext, useContext } from 'react';
import { CONTENT, type Content, type Lang } from './content';

const LangContext = createContext<Lang>('en');

export const LangProvider = LangContext.Provider;

/** Current language and its content. */
export function useLang(): { lang: Lang; c: Content } {
  const lang = useContext(LangContext);
  return { lang, c: CONTENT[lang] };
}
