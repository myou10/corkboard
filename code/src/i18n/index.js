// Song ngữ đơn giản: t('khoa') trả về chữ theo ngôn ngữ đang chọn.
import vi from './vi.json';
import en from './en.json';

const dicts = { vi, en };
const KEY = 'cb-lang';
let lang = localStorage.getItem(KEY) || (navigator.language.startsWith('vi') ? 'vi' : 'en');

export const getLang = () => lang;
export function setLang(next) {
  lang = dicts[next] ? next : 'vi';
  localStorage.setItem(KEY, lang);
  document.documentElement.lang = lang;
}
export const t = (key) => dicts[lang][key] ?? dicts.vi[key] ?? key;
