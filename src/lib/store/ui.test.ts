import { beforeEach, describe, expect, test } from 'bun:test';
import { makeTasting } from '../test/mocks.ts';
import {
  clearToast,
  closeBeer,
  closeForm,
  closeNotifications,
  closeScanner,
  endPour,
  notify,
  openBeer,
  openEdit,
  openForm,
  openFormWith,
  openNotifications,
  openScanner,
  celebratePour,
  ui,
} from './ui.svelte.ts';

beforeEach(() => {
  ui.search = '';
  ui.showForm = false;
  ui.showScanner = false;
  ui.showNotifications = false;
  ui.scanPrefill = null;
  ui.editingId = null;
  ui.celebrate = null;
  ui.selectedBeer = null;
  clearToast();
});

describe('tasting form', () => {
  test('openForm clears prefill, editing and the selected beer', () => {
    ui.scanPrefill = { name: 'stale', type: 'Lager', notes: '' };
    ui.editingId = 'old';
    ui.selectedBeer = makeTasting();
    openForm();
    expect(ui.showForm).toBe(true);
    expect(ui.scanPrefill).toBeNull();
    expect(ui.editingId).toBeNull();
    expect(ui.selectedBeer).toBeNull();
  });

  test('openFormWith prefills the form', () => {
    openFormWith({ name: 'Rothaus', type: 'Lager', notes: '' });
    expect(ui.showForm).toBe(true);
    expect(ui.scanPrefill).toEqual({ name: 'Rothaus', type: 'Lager', notes: '' });
    expect(ui.editingId).toBeNull();
  });

  test('openEdit copies the tasting into the form', () => {
    const tasting = makeTasting({
      id: 'edit-1',
      name: 'Edit me',
      type: 'IPA',
      score: 4.5,
      flavors: ['Hoppy', 'Bitter'],
      notes: 'nice',
      ean: '4006381333931',
      brewery: 'Brau',
      image: 'x.jpg',
      quantity: '500 ml',
      price: 3.2,
      abv: 6.1,
    });
    openEdit(tasting);
    expect(ui.showForm).toBe(true);
    expect(ui.editingId).toBe('edit-1');
    expect(ui.scanPrefill).toMatchObject({
      name: 'Edit me',
      type: 'IPA',
      score: 4.5,
      flavors: ['Hoppy', 'Bitter'],
      notes: 'nice',
      ean: '4006381333931',
      brewery: 'Brau',
      image: 'x.jpg',
      quantity: '500 ml',
      price: 3.2,
      abv: 6.1,
    });
  });

  test('closeForm hides the form and clears its state', () => {
    openFormWith({ name: 'X', type: 'Lager', notes: '' });
    closeForm();
    expect(ui.showForm).toBe(false);
    expect(ui.scanPrefill).toBeNull();
    expect(ui.editingId).toBeNull();
  });
});

describe('dialogs', () => {
  test('scanner opens and closes', () => {
    openScanner();
    expect(ui.showScanner).toBe(true);
    closeScanner();
    expect(ui.showScanner).toBe(false);
  });

  test('notification settings open and close', () => {
    openNotifications();
    expect(ui.showNotifications).toBe(true);
    closeNotifications();
    expect(ui.showNotifications).toBe(false);
  });

  test('beer drawer opens and closes', () => {
    const beer = makeTasting();
    openBeer(beer);
    expect(ui.selectedBeer).toBe(beer);
    closeBeer();
    expect(ui.selectedBeer).toBeNull();
  });

  test('pour celebration opens and ends', () => {
    const tasting = makeTasting();
    celebratePour(tasting);
    expect(ui.celebrate).toBe(tasting);
    endPour();
    expect(ui.celebrate).toBeNull();
  });
});

describe('toasts', () => {
  test('notify shows a message and clearToast removes it', () => {
    notify('Saved');
    expect(ui.toast).toBe('Saved');
    expect(ui.toastAction).toBeNull();
    clearToast();
    expect(ui.toast).toBe('');
  });

  test('notify can carry an action', () => {
    let ran = 0;
    notify('Deleted', { label: 'Undo', run: () => (ran += 1) });
    expect(ui.toastAction?.label).toBe('Undo');
    ui.toastAction?.run();
    expect(ran).toBe(1);
    clearToast();
    expect(ui.toastAction).toBeNull();
  });

  test('the latest toast replaces the previous one', () => {
    notify('First');
    notify('Second');
    expect(ui.toast).toBe('Second');
  });
});
