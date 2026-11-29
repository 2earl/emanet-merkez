/** Words for an agent's tax class and a payment's document (emanet-core src/tax.ts). */

export const TAX_CLASS: Record<string, [en: string, tr: string]> = {
  non_taxpayer: ['Not registered for tax', 'Vergi mükellefi değil'],
  esnaf_exempt: ['Esnaf muafiyeti', 'Esnaf muafiyeti'],
  commercial: ['Sole trader, commercial', 'Şahıs işletmesi, ticari kazanç'],
  professional: ['Profession (e-SMM)', 'Serbest meslek (e-SMM)'],
  company: ['Company', 'Şirket'],
};

export const DOCUMENT_KIND: Record<string, [en: string, tr: string]> = {
  gider_pusulasi: ['Gider pusulası (we issue)', 'Gider pusulası (biz düzenleriz)'],
  e_smm: ['The agent’s e-SMM', 'Görevlinin e-SMM’si'],
  e_fatura: ['The agent’s e-Fatura', 'Görevlinin e-Faturası'],
};
