// Chapters about the tricks: playing a card, the Excuse, handfuls and the slam.
import { t } from '../../i18n/index.js';
import { section, p, list, note, table, cards, situation } from './blocks.js';

const ok = (id) => [id, 'legal'];
const no = (id) => [id, 'blocked'];

function thePlay() {
  return [
    section(t('rules.play.order.title'), p(t('rules.play.order.text')),
      list(t('rules.play.order.follow'), t('rules.play.order.trump'), t('rules.play.order.over'), t('rules.play.order.any'))),
    section(t('rules.play.follow.title'), situation({
      title: t('rules.play.follow.case'), trick: ['H9', 'H13'],
      hand: [no('T14'), ok('H14'), ok('H3'), no('S12'), no('C7')], caption: t('rules.play.follow.text'),
    })),
    section(t('rules.play.over.title'), situation({
      title: t('rules.play.over.case'), trick: ['H9', 'T8'],
      hand: [ok('T19'), ok('T12'), no('T5'), no('S13'), no('C4')], caption: t('rules.play.over.text'),
    })),
    section(t('rules.play.under.title'), situation({
      title: t('rules.play.under.case'), trick: ['H9', 'T15'],
      hand: [ok('EX'), ok('T12'), ok('T5'), no('S13'), no('C4')], caption: t('rules.play.under.text'),
    }), note(t('rules.play.under.partner'))),
    section(t('rules.play.win.title'), p(t('rules.play.win.text')),
      cards(['D7', 'D14', 'T3', 'D10'], t('rules.play.win.caption'))),
  ];
}

function theExcuse() {
  return [
    section(t('rules.excuse.play.title'), p(t('rules.excuse.play.text')),
      list(t('rules.excuse.play.never'), t('rules.excuse.play.lead')),
      cards(['EX', 'C8', 'C13', 'C2'], t('rules.excuse.play.caption'))),
    section(t('rules.excuse.keep.title'), p(t('rules.excuse.keep.text')),
      cards(['EX', 'S4'], t('rules.excuse.keep.caption'))),
    section(t('rules.excuse.lost.title'), p(t('rules.excuse.lost.text')),
      list(t('rules.excuse.lost.last'), t('rules.excuse.lost.none'), t('rules.excuse.lost.slam'))),
  ];
}

function theHandfuls() {
  const row = (players, a, b, c) => [players, a, b, c];
  return [
    section(t('rules.handful.what.title'), p(t('rules.handful.what.text')),
      list(t('rules.handful.what.when'), t('rules.handful.what.exact'), t('rules.handful.what.excuse')),
      cards(['T21', 'T18', 'T16', 'T14', 'T11', 'T9', 'T7', 'T6', 'T4', 'T2'], t('rules.handful.what.caption'), 'is-tight')),
    section(t('rules.handful.table.title'),
      table([t('rules.players'), t('rules.handful.simple'), t('rules.handful.double'), t('rules.handful.triple')], [
        row('3', '13', '15', '18'), row('4', '10', '13', '15'), row('5', '8', '10', '13'),
        row(t('rules.handful.bonus'), '20', '30', '40'),
      ], t('rules.handful.table.caption')),
      p(t('rules.handful.table.text'))),
  ];
}

function theSlam() {
  return [
    section(t('rules.slam.what.title'), p(t('rules.slam.what.text')),
      table([t('rules.slam.case'), t('rules.slam.value')], [
        [t('rules.slam.announced'), '+400'], [t('rules.slam.made'), '+200'],
        [t('rules.slam.failed'), '−200'], [t('rules.slam.defence'), '−200'],
      ]), note(t('rules.slam.defenceNote'))),
    section(t('rules.slam.excuse.title'), p(t('rules.slam.excuse.text')),
      cards(['T1', 'EX'], t('rules.slam.excuse.caption'))),
  ];
}

export const PLAY_CHAPTERS = [
  { id: 'play', title: () => t('rules.ch.play'), build: thePlay },
  { id: 'excuse', title: () => t('rules.ch.excuse'), build: theExcuse },
  { id: 'handful', title: () => t('rules.ch.handful'), build: theHandfuls },
  { id: 'slam', title: () => t('rules.ch.slam'), build: theSlam },
];
