// The learning path: a map of Paris with twelve stops, and the lessons themselves.
// params.lesson opens a lesson directly.
import { navigate } from '../../app.js';
import { state, saveSettings } from '../../state.js';
import { askReplace } from '../menu/replace.js';
import { LESSONS, lessonById, LESSON_IDS } from './lessons/index.js';
import { runLesson } from './lesson.js';
import { showMap } from './map.js';
import { showFinish } from './finish.js';

let root = null;
let current = null;   // { stop } of the lesson or panel on screen
let place = 'map';

const doneLessons = () => (state.settings.lessonsDone || []).filter((id) => LESSON_IDS.includes(id));

function markDone(lesson) {
  const done = state.settings.lessonsDone || [];
  if (done.includes(lesson.id)) return Promise.resolve();
  return saveSettings({ lessonsDone: [...done, lesson.id] });
}

function replace(next) {
  current?.stop?.();
  current = null;
  place = next;
}

function openMap(focusId) {
  replace('map');
  current = showMap(root, { done: doneLessons(), focusId, onOpen: openLesson, onPlay: playForReal, onExit: () => navigate('menu') });
}

function openLesson(lesson) {
  replace('lesson');
  current = runLesson(root, lesson, {
    onExit: () => openMap(lesson.id),
    onDone: () => finish(lesson),
    onLaunch: async (config) => { await markDone(lesson); playForReal(config); },
  });
}

/** Opens the real table, unless the player prefers to keep the game already saved. */
async function playForReal(config) {
  const from = current;
  const answer = await askReplace();
  if (!answer || from !== current) return; // cancelled, or the screen has been left
  navigate('table', answer === 'resume' ? { resume: true } : { config: { ...config } });
}

function finish(lesson) {
  replace('finish');
  markDone(lesson);
  const next = LESSONS[LESSONS.indexOf(lesson) + 1];
  current = showFinish(root, lesson, { next, onNext: () => openLesson(next), onMap: () => openMap(next.id) });
}

export function mount(el, params = {}) {
  root = el;
  const lesson = lessonById(params.lesson);
  if (lesson) openLesson(lesson); else openMap();
}

export function unmount() {
  replace('map');
  root = null;
}

/** Escape leaves the lesson for the map, and the map for the menu. */
export function onEscape() {
  if (place === 'map') navigate('menu'); else openMap();
}
