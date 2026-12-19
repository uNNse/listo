import { createContext, useContext } from 'react'
import { dictionaries, type T } from './i18n'
import type { Lang } from './types'

export const I18n = createContext<{ t: T; lang: Lang }>({ t: dictionaries.en, lang: 'en' })
export const useI18n = () => useContext(I18n)
