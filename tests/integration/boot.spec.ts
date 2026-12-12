// Playwright: the single-file build opened from disk, played by tapping, as a
// phone player would. npm run smoke runs only the @boot test.
// Design source: production/prototype-scope.md ("Done means").
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const config = JSON.parse(readFileSync('data/config.json', 'utf8'));
const stops = JSON.parse(readFileSync('data/board_stops.json', 'utf8'));
const shiftTurns = (stop: string): number => stops.stops.find((st: { id: string }) => st.id === stop).actions.find((a: { id: string }) => a.id === 'shift').turns;
const build = (query = ''): string => `${pathToFileURL(resolve('dist-single/index.html')).href}?${query}`;

/** Opens the build at phone size and collects every page error and console error. */
async function open(page: Page, query = 'manual=1'): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(build(query));
  await expect.poll(() => page.evaluate(() => typeof window.game?.step)).toBe('function');
  return errors;
}

const turns = (page: Page): Promise<number> => page.evaluate(() => (window.game!.state as { turnsLeft: number }).turnsLeft);

test('boots to the goal choice with no errors @boot', async ({ page }) => {
  const errors = await open(page);
  expect(await page.evaluate(() => window.game!.scene)).toBe('setup');
  await expect(page.locator('#start-game')).toBeVisible();
  expect(errors).toEqual([]);
});

test('driving costs turns by distance and opens the stop, and a job pays per shift', async ({ page }) => {
  const errors = await open(page);
  await page.click('#start-game');
  expect(await turns(page)).toBe(config.turns_per_week.value);

  await page.click('[data-stop="employment"]');
  await expect(page.locator('#panel .sheet')).toBeVisible();
  // EconoNest to the Job Center is 5 spaces the short way round.
  expect(await turns(page)).toBe(config.turns_per_week.value - Math.ceil(5 / config.travel_slots_per_turn.value));
  // Drop Zone's entry job pays best, so it wants a few shifts of experience from somewhere else first.
  await page.evaluate(n => { (window.game!.state as { experience: number }).experience = n; }, stops.jobs.dropzone.rungs[0].needs!.shifts!);
  await page.click('[data-business="dropzone"]');
  await page.click('[data-action="apply:dropzone:0"]');
  await expect(page.locator('#hired')).toContainText('Package Picker');
  await page.click('#hired-done');
  await page.click('#panel .close');
  await page.click('[data-stop="drop_zone"]');
  await expect(page.locator('[data-testid="my-title"]')).toContainText('Package Picker');
  await expect(page.locator('[data-testid="ladder"]')).toHaveCount(0);
  const cash = (): Promise<number> => page.evaluate(() => (window.game!.state as { money: number }).money);
  const before = await cash();
  await page.click('[data-action="shift"]');
  // Hourly pay lands when you clock out, not per tap.
  expect(await cash()).toBe(before);
  await expect(page.locator('[data-testid="today-pay"]')).toBeVisible();
  // Drive to the Job Center (5 spaces), apply (1), drive next door to Drop Zone (1), one shift.
  expect(await turns(page)).toBe(config.turns_per_week.value - Math.ceil(5 / config.travel_slots_per_turn.value) - 1 - 1 - shiftTurns('drop_zone'));
  await expect(page.locator('[data-testid="result"]')).toBeVisible();
  await page.click('#panel .close');
  const wage = stops.jobs.dropzone.rungs[0].pay;
  expect(await cash()).toBe(before + Math.round(wage * config.work_hours_per_turn.value));
  expect(errors).toEqual([]);
});

test('a workplace shows no Work button or job ladder until you work there', async ({ page }) => {
  await open(page);
  await page.click('#start-game');
  await page.click('[data-stop="grease_bucket"]');
  await expect(page.locator('#panel .sheet')).toBeVisible();
  await expect(page.locator('[data-action="shift"]')).toHaveCount(0);
  await expect(page.locator('[data-action="promote"]')).toHaveCount(0);
  await expect(page.locator('[data-testid="ladder"]')).toHaveCount(0);
});

test('ending every week reaches the life review, and the same play repeats exactly', async ({ page }) => {
  test.setTimeout(120_000);
  async function run(): Promise<unknown> {
    let news = 0;
    await open(page);
    await page.click('#start-game');
    for (let w = 0; w < config.weeks_per_game.value; w++) {
      await page.click('#end-week');
      await page.click('#next-week');
      // The weekend card, then big news (1 to 3 times a game), before the week starts.
      if (await page.locator('#weekend-done').isVisible()) await page.click('#weekend-done');
      if (await page.locator('#rent-done').isVisible()) await page.click('#rent-done');
      if (await page.locator('#wardrobe-done').isVisible()) await page.click('#wardrobe-done');
      if (await page.locator('#bill-done').isVisible()) await page.click('#bill-done');
      if (await page.locator('#theft-done').isVisible()) await page.click('#theft-done');
      if (await page.locator('#rival-done').isVisible()) await page.click('#rival-done');
      if (await page.locator('#rent-due-done').isVisible()) await page.click('#rent-due-done');
      if (await page.locator('#news.on').isVisible()) { news += 1; await page.click('#news-done'); }
    }
    expect(news).toBeGreaterThanOrEqual(1);
    expect(await page.evaluate(() => window.game!.scene)).toBe('end');
    return page.evaluate(() => window.game!.state);
  }
  const first = await run();
  expect(await run()).toEqual(first);
});
