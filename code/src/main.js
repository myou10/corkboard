// Khởi động app và chuyển giữa các màn hình.
import '@fontsource/quicksand/500.css';
import '@fontsource/quicksand/600.css';
import '@fontsource/quicksand/700.css';
import '@fontsource/patrick-hand/400.css';
import './styles/base.css';
import './styles/start.css';
import './styles/editor.css';
import { setLang, getLang } from './i18n/index.js';
import { renderStart } from './screens/start.js';
import { renderEditor } from './screens/editor.js';

setLang(getLang());

const root = document.getElementById('app');
const screens = { start: renderStart, editor: renderEditor };
let cleanup = null;

function go(name) {
  if (cleanup) cleanup();
  cleanup = null;
  root.onclick = null;
  cleanup = screens[name](root, { go }) || null;
}

go('start');
