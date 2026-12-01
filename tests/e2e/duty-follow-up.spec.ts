import {test, expect, type Page} from '@playwright/test';

async function seedRecords(page: Page, records: {pickup_items?: object[]; notifications: object[]}) {
 await page.addInitScript(records => {
  localStorage.setItem('office-line-demo-v1', JSON.stringify({
   teachers: [
    {id:'demo-1',name:'示範教師甲',department:'測試單位',active:true,bound_at:new Date().toISOString()},
    {id:'demo-2',name:'示範教師乙',department:'測試單位',active:true,bound_at:null},
   ],
   staff: [{id:'demo-admin',display_name:'示範管理員',role:'admin',active:true}],
   messages: [], templates: [], audit_logs: [],
   ...records,
  }));
 }, records);
}

test('待領物品用台灣日期標示等候天數，並可切換排序', async ({page}) => {
 await page.clock.setFixedTime(new Date('2026-12-01T16:05:00Z'));
 await seedRecords(page, {notifications: [],pickup_items: [
   {id:'recent',kind:'custom',pickup_name:'今日教材',created_at:'2026-12-01T16:00:00Z'},
   {id:'old',kind:'custom',pickup_name:'先前教材',created_at:'2026-11-24T16:01:00Z'},
  ].map(item => ({...item,teacher_id:'demo-1',status:'待領取',content:item.pickup_name,version:1}))});
 await page.goto('/');
 const oldest = page.locator('.pickup-row').first();
 await expect(oldest).toContainText('先前教材');
 await expect(oldest).toContainText('逾期 · 已等 7 天');
 await expect(page.locator('.pickup-row').last()).toContainText('今日登記');
 await page.getByRole('button',{name:'全部領件'}).click();
 const dialog = page.getByRole('dialog');
 await expect(dialog.locator('article').first()).toContainText('先前教材');
 await dialog.getByLabel('待領取排序').selectOption('recent');
 await expect(dialog.locator('article').first()).toContainText('今日教材');
 await dialog.locator('article').first().getByRole('button',{name:'重新通知'}).click();
 await expect(page.getByLabel('通知內容',{exact:true})).toHaveValue('今日教材');
});

test('從首頁檢查通知，結果不明可核對原紀錄，未綁定可查教師', async ({page}) => {
 const created_at = new Date().toISOString();
 await seedRecords(page, {notifications: [
   {id:'notice-uncertain',teacher_id:'demo-1',content:'待核對原通知',send_status:'uncertain'},
   {id:'notice-unbound',teacher_id:'demo-2',content:'未送出的聯絡',send_status:'failed',error_code:'binding_changed'},
  ].map(n => ({...n,kind:'contact',status:'待回覆',sender_id:'demo-admin',created_at,version:1}))});
 await page.goto('/');
 await page.getByRole('button',{name:'2 筆發送需檢查'}).click();
 await expect(page.getByLabel('發送結果',{exact:true})).toHaveValue('attention');
 const uncertain = page.getByRole('row').filter({hasText:'待核對原通知'});
 await uncertain.getByRole('button',{name:'核對這筆通知'}).click();
 const detail = page.getByRole('dialog');
 await expect(detail).toContainText('這筆訊息可能已送出');
 await expect(detail).toContainText('待核對原通知');
 await detail.getByRole('button',{name:'關閉'}).click();
 const unbound = page.getByRole('row').filter({hasText:'未送出的聯絡'});
 await expect(unbound).toContainText('這位教師尚未綁定');
 await unbound.getByRole('button',{name:'前往教師名單'}).click();
 await expect(page.getByLabel('搜尋教師',{exact:true})).toHaveValue('示範教師乙');
});
