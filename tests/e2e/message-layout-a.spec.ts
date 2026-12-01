import {test,expect,type Page} from '@playwright/test';
import {openPickups,openNotes} from './chat-tools';
async function chat(page:Page){await page.goto('/');await page.getByRole('button',{name:/^訊息中心/}).click();await page.locator('.chat-teacher').filter({hasText:'示範教師甲'}).click();}

test('A 版領件及備註按需開啟，不壓縮聊天，Escape 回到開啟按鈕且保留草稿',async({page},info)=>{
 await page.setViewportSize({width:1440,height:1000});await chat(page);await expect(page.locator('.conversation-tools')).toHaveCount(0);await expect(page.locator('.chat-heading')).not.toContainText('新增交接');await expect(page.getByRole('group',{name:'教師工作資訊'})).toContainText('新增交接');
 const initial=(await page.locator('.conversation-main').boundingBox())!.width;await page.getByLabel('回覆老師',{exact:true}).fill('尚未送出的草稿');await openPickups(page);await expect(page.getByRole('button',{name:'關閉輔助面板'})).toBeFocused();expect((await page.locator('.conversation-main').boundingBox())!.width).toBeCloseTo(initial,1);await page.screenshot({path:info.outputPath('layout-a-pickup-drawer.png'),fullPage:true});
 await page.keyboard.press('Escape');await expect(page.locator('.conversation-tools')).toHaveCount(0);await expect(page.getByRole('button',{name:/^待領取物品 \d+ 筆$/})).toBeFocused();await openNotes(page);expect((await page.locator('.conversation-main').boundingBox())!.width).toBeCloseTo(initial,1);await page.getByRole('button',{name:'關閉輔助面板'}).click();await expect(page.getByLabel('回覆老師',{exact:true})).toHaveValue('尚未送出的草稿');await page.screenshot({path:info.outputPath('layout-a-chat-desktop.png'),fullPage:true});
});
test('對話交接只列選定教師待辦，完成仍要求姓名並保留紀錄',async({page})=>{
 await chat(page);await expect(page.getByRole('button',{name:'待交接事項 0 筆'})).toBeVisible();await page.getByRole('button',{name:'從對話新增交接'}).click();await page.getByLabel('交接人',{exact:true}).fill('虛構值班甲');await page.getByLabel('交接內容',{exact:true}).fill('請下一班確認領件時間。');await page.getByRole('button',{name:'儲存交接',exact:true}).click();await expect(page.getByRole('dialog')).toHaveCount(0);
 await page.getByRole('button',{name:'待交接事項 1 筆'}).click();const pane=page.getByRole('region',{name:'交接事項面板'});await expect(pane).toContainText('請下一班確認領件時間。');await expect(pane).toContainText('虛構值班甲');await pane.getByRole('button',{name:'標記完成'}).click();await expect(page.getByRole('button',{name:'確認完成',exact:true})).toBeDisabled();await page.getByLabel('完成人姓名').fill('虛構完成乙');await page.getByRole('button',{name:'確認完成',exact:true}).click();await expect(pane).toContainText('目前沒有待交接事項');await expect(page.getByRole('button',{name:'待交接事項 0 筆'})).toBeVisible();
 const data=await page.evaluate(()=>JSON.parse(localStorage.getItem('office-line-demo-v1')!));const h=data.handovers.find((h:any)=>h.content==='請下一班確認領件時間。');expect(h.teacher_id).toBe('demo-1');expect(h.finisher_name).toBe('虛構完成乙');expect(data.handover_revisions.some((r:any)=>r.handover_id===h.id&&r.action==='handover_complete')).toBe(true);
 await page.getByRole('button',{name:'關閉輔助面板'}).click();await page.getByRole('button',{name:'全部對話',exact:true}).click();await page.locator('.chat-teacher').filter({hasText:'示範教師丙'}).click();await page.getByRole('button',{name:'待交接事項 0 筆'}).click();await expect(pane).not.toContainText('請下一班確認領件時間。');
});
test('手機 A 版顯示工具文字，抽屜可關閉，回覆框與送出按鈕可見',async({page},info)=>{
 await page.setViewportSize({width:390,height:844});await chat(page);await expect(page.locator('.conversation-action-bar')).toContainText('領件');await expect(page.locator('.conversation-action-bar')).toContainText('交接');await expect(page.locator('.conversation-action-bar')).toContainText('備註');await expect(page.getByRole('button',{name:'從對話新增交接'})).toBeVisible();await openPickups(page);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.getByRole('button',{name:'關閉輔助面板'}).click();const send=await page.getByRole('button',{name:'送出',exact:true}).boundingBox();expect(send!.y+send!.height).toBeLessThanOrEqual(844);await expect(page.getByLabel('回覆老師',{exact:true})).toBeVisible();await page.screenshot({path:info.outputPath('layout-a-chat-mobile.png'),animations:'disabled'});
});

test('工讀生可從教師名單開啟 LINE 對話，接班時可依教師姓名找到內部交接', async ({page}, info) => {
 await page.goto('/');
 await page.getByRole('button',{name:'切換為工讀生'}).click();
 await page.getByRole('button',{name:'教師名單',exact:true}).click();
 await expect(page.getByRole('button',{name:'開啟示範教師乙的對話'})).toHaveCount(0);
 await page.getByRole('button',{name:'開啟示範教師丙的對話'}).press('Enter');
 await expect(page.locator('.chat-heading')).toContainText('示範教師丙');
 await expect(page.getByText('LINE 回覆',{exact:true})).toBeVisible();

 await page.getByRole('button',{name:'待回覆',exact:true}).and(page.locator('.chat-tabs button')).click();
 await page.getByLabel('搜尋教師對話').fill('示範教師丙');
 await page.getByRole('button',{name:'改查全部對話',exact:true}).click();
 await expect(page.locator('.chat-teacher')).toHaveCount(1);
 await expect(page.locator('.chat-teacher')).toHaveAttribute('aria-current','true');

 const sentBefore = await page.getByText('日後請先查閱申請資料。',{exact:true}).count();
 await page.getByRole('button',{name:'從對話新增交接'}).click();
 await page.getByLabel('交接人',{exact:true}).fill('示範值班人員');
 await page.getByLabel('交接內容',{exact:true}).fill('日後請先查閱申請資料。');
 await page.getByRole('button',{name:'儲存交接',exact:true}).click();
 await expect(page.getByRole('dialog')).toHaveCount(0);
 await expect(page.getByText('日後請先查閱申請資料。',{exact:true})).toHaveCount(sentBefore);
 await page.getByRole('button',{name:'待交接事項 1 筆'}).click();
 await expect(page.getByRole('region',{name:'交接事項面板'})).toContainText('辦公室內部');
 await page.screenshot({path:info.outputPath('staff-conversation-handover.png'),animations:'disabled'});

 await page.getByRole('button',{name:'值班工作台',exact:true}).click();
 const handovers = page.getByRole('region',{name:/^交接事項/});
 const search = handovers.getByLabel('搜尋待交接事項');
 await search.fill('示範教師乙');
 await expect(handovers).toContainText('找不到符合條件的交接事項');
 await handovers.getByRole('button',{name:'清除交接搜尋'}).click();
 await expect(search).toHaveValue('');
 await search.fill('示範教師丙');
 await expect(handovers.locator('.handover-row')).toContainText('日後請先查閱申請資料。');
 await page.screenshot({path:info.outputPath('staff-duty-worktable.png'),animations:'disabled'});
});
