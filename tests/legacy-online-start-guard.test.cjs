'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

function between(start, end) {
  const a = html.indexOf(start);
  assert.notEqual(a, -1, 'missing start anchor: ' + start);
  const b = html.indexOf(end, a + start.length);
  assert.notEqual(b, -1, 'missing end anchor: ' + end);
  return html.slice(a, b);
}

test('role deal is restricted to the elected leader and a complete ready room', () => {
  const deal = between(
    'async function executeOnlineStartDeal(room, isForceRecovery = false)',
    'window.executeOnlineStartDeal = executeOnlineStartDeal;'
  );
  assert.match(deal, /window\.isOnlineSpectator\s*\|\|\s*!isCurrentDynamicLeader\(activeStartRoom\)/);
  assert.match(deal, /if \(window\._startDealInFlight\) return/);
  assert.match(deal, /startPlayers\.length !== 8/);
  assert.match(deal, /startPlayers\.filter\(p => p && p\.readyToStart\)\.length !== 8/);
});

test('a failed role-deal commit blocks automatic re-deals until explicit retry', () => {
  const deal = between(
    'async function executeOnlineStartDeal(room, isForceRecovery = false)',
    'window.executeOnlineStartDeal = executeOnlineStartDeal;'
  );
  assert.match(deal, /window\._startDealFailedRoomKey = startRoomKey/);
  assert.match(deal, /window\._startDealFailedRoomKey === startRoomKey/);
  assert.match(deal, /window\._startDealInFlight = false/);
  assert.match(deal, /window\._startDealFailedRoomKey = null/);
});

test('watchdog and emergency recovery are leader-only and failure-aware', () => {
  const update = between('function handleOnlineRoomUpdate(room)', 'function getDynamicLeaderPlayer');
  assert.match(update, /if \(isLeader && allReadyElapsed >= 6000/);
  assert.match(update, /if \(amLeader && !window\._isDealingRoles && !window\._startDealInFlight/);
  assert.match(update, /window\._startDealFailedRoomKey !== String\(ONLINE_ROOM_DOC \|\| ''\)/);
  assert.match(update, /if \(isLeader && allReadyElapsed >= 8000\)/);
});

test('a new lobby lifecycle clears the previous room failure latch', () => {
  const update = between('function handleOnlineRoomUpdate(room)', 'function getDynamicLeaderPlayer');
  assert.match(update, /if \(enteredWaitingNow \|\| observedNewGame\)\s*\{\s*window\._startDealFailedRoomKey = null;/);
});
