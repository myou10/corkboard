import { t, setLang, getLang } from './i18n/index.js';
import { createBoardStage } from './board/stage.js';

setLang(getLang());

const app = document.getElementById('app');
app.innerHTML = `
  <header class="boot">
    <h1>corkboard ✿</h1>
    <p>${t('app.tagline')}</p>
    <p><small>${t('boot.ok')}</small></p>
  </header>
  <div class="boot-stage" id="stage"></div>
`;
createBoardStage(document.getElementById('stage'), 'phone');
