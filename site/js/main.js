/* Point d'entrée. Assemble les actions de chaque écran dans l'objet BB,
   appelé depuis les attributs onclick du HTML généré, installe les
   écouteurs globaux, puis charge les données et affiche l'application. */
import {load, S, save, setS} from './core/state.js';
import {blank, migrate} from './domain/model.js';
import {I} from './core/icons.js';
import {toast} from './ui/components.js';
import {loadXLSX} from './ui/files.js';
import {effectifActions} from './screens/effectif.js';
import {go, render} from './screens/layout.js';
import {matchFormActions} from './screens/match-form.js';
import {matchActions} from './screens/matchs.js';
import {onboardingActions} from './screens/onboarding.js';
import {planActions} from './screens/planification.js';
import {reglagesActions} from './screens/reglages.js';

const BB=Object.assign({go},
  onboardingActions, matchActions, matchFormActions, planActions,
  effectifActions, reglagesActions);
window.BB=BB;

/* Échap ferme la feuille ouverte la plus récente. */
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  const l=document.querySelectorAll('.ov');
  if(!l.length)return;
  e.preventDefault();
  l[l.length-1].remove();
});

/* Suppression d'une ligne de salle, dans les réglages comme au premier
   démarrage : au moins une salle reste exigée si des matchs se jouent à domicile. */
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('.s-del');
  if(!b)return;
  e.preventDefault();
  const box=document.querySelector('#s_salles');
  if(box&&box.querySelectorAll('.salle').length<=1&&S.matches.some(m=>m.lieu==='domicile')){
    toast('Gardez au moins une salle : des matchs se jouent à domicile');return;
  }
  const li=b.closest('.salle'), etaitDef=li.querySelector('.s-def input').checked;
  li.remove();
  if(etaitDef&&box){
    const r=box.querySelector('.s-def input');
    if(r)r.checked=true;
  }
});

/* Service worker : l'application reste utilisable au gymnase, sans réseau.
   Il prend la main dès son installation, mais la page tourne encore sur les
   modules déjà chargés : une app laissée ouverte sur l'écran d'accueil
   resterait sur l'ancienne version. On propose donc de recharger. */
function banniereMaj(){
  if(document.querySelector('.updbar'))return;
  const d=document.createElement('div');
  d.className='updbar';
  d.innerHTML='<span>Nouvelle version disponible</span>';
  const ok=document.createElement('button');
  ok.className='btn';ok.type='button';ok.textContent='Recharger';
  ok.onclick=()=>location.reload();
  const x=document.createElement('button');
  x.className='updx';x.type='button';
  x.setAttribute('aria-label','Plus tard');
  x.innerHTML=I('x',16);
  x.onclick=()=>d.remove();
  d.append(ok,x);
  document.body.appendChild(d);
}
if('serviceWorker' in navigator)addEventListener('load',()=>{
  /* controllerchange se déclenche aussi à la toute première visite, quand le
     service worker prend la main sans qu'aucune version n'ait été remplacée. */
  let avaitDeja=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(avaitDeja)banniereMaj(); else avaitDeja=true;
  });
  /* Résolu depuis le document : dans un module, un chemin relatif se lirait
     par rapport à /js/ et viserait un fichier qui n'existe pas. */
  navigator.serviceWorker.register(new URL('sw.js',document.baseURI)).catch(()=>{});
});

/* démarrage */
(async function(){
  setS(await load());
  if(!S)setS(blank());
  migrate();
  await save();
  render();
  loadXLSX().catch(()=>{});
})();
